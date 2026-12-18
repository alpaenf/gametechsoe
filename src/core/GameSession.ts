import { EventBus } from './EventBus';
import {
  createBaseState,
  GameStore,
  type NewGameConfig,
} from './GameStore';
import type { GameState } from './Types';
import { AuctionService } from '@/auction/AuctionService';
import { EconomyService } from '@/economy/EconomyService';
import { LedgerService } from '@/economy/LedgerService';
import { InventoryService } from '@/inventory/InventoryService';
import { JunkyardService } from '@/marketplace/JunkyardService';
import { MarketplaceService } from '@/marketplace/MarketplaceService';
import { NeighborhoodService } from '@/neighborhood/NeighborhoodService';
import { NegotiationService } from '@/showroom/NegotiationService';
import { ShowroomService } from '@/showroom/ShowroomService';
import { SocialCodService } from '@/social/SocialCodService';
import { ProgressionService } from '@/systems/ProgressionService';
import { rollDailyMarketEvent } from '@/systems/DailyNewsService';
import { StaffAdvisorService } from '@/systems/StaffAdvisorService';
import { StaffService } from '@/systems/StaffService';
import { InspectionService } from '@/vehicles/InspectionService';
import { SparepartService } from '@/workshop/SparepartService';
import { WorkshopService } from '@/workshop/WorkshopService';

/**
 * Facade wiring together all pure TypeScript domain services around GameStore and EventBus.
 */
export class GameSession {
  readonly bus: EventBus;
  readonly store: GameStore;
  readonly ledger: LedgerService;
  readonly economy: EconomyService;
  readonly progression: ProgressionService;
  readonly inventory: InventoryService;
  readonly inspection: InspectionService;
  readonly marketplace: MarketplaceService;
  readonly neighborhood: NeighborhoodService;
  readonly auction: AuctionService;
  readonly junkyard: JunkyardService;
  readonly spareparts: SparepartService;
  readonly staff: StaffService;
  readonly staffAdvisor: StaffAdvisorService;
  readonly workshop: WorkshopService;
  readonly showroom: ShowroomService;
  readonly negotiation: NegotiationService;
  readonly socialCod: SocialCodService;

  constructor(initialState?: GameState) {
    this.bus = new EventBus();
    this.store = new GameStore(this.bus, initialState);
    this.ledger = new LedgerService(this.store);
    this.economy = new EconomyService(this.store, this.bus, this.ledger);
    this.progression = new ProgressionService(this.store, this.economy, this.bus);
    this.inventory = new InventoryService(this.store, this.progression, this.bus);
    this.inspection = new InspectionService(this.store, this.economy, this.bus);
    this.marketplace = new MarketplaceService(
      this.store,
      this.economy,
      this.inventory,
      this.progression,
      this.bus,
    );
    this.neighborhood = new NeighborhoodService(
      this.store,
      this.economy,
      this.inventory,
      this.progression,
      this.bus,
    );
    this.auction = new AuctionService(
      this.store,
      this.economy,
      this.inventory,
      this.progression,
      this.bus,
    );
    this.junkyard = new JunkyardService(
      this.store,
      this.economy,
      this.inventory,
      this.bus,
    );
    this.staff = new StaffService(this.store, this.economy, this.bus);
    this.spareparts = new SparepartService(
      this.store,
      this.economy,
      this.staff,
      this.bus,
    );
    this.workshop = new WorkshopService(
      this.store,
      this.economy,
      this.spareparts,
      this.staff,
      this.bus,
    );
    this.showroom = new ShowroomService(this.store, this.staff, this.bus);
    this.staffAdvisor = new StaffAdvisorService(
      this.store,
      this.economy,
      this.inventory,
      this.workshop,
      this.spareparts,
      this.showroom,
      this.staff,
    );
    this.negotiation = new NegotiationService(
      this.store,
      this.economy,
      this.progression,
      this.bus,
    );
    this.socialCod = new SocialCodService(
      this.store,
      this.economy,
      this.inventory,
      this.bus,
    );

    this.marketplace.ensureListingsPopulated();
    this.neighborhood.ensureListingsPopulated();
    this.auction.ensureLotsPopulated();
    this.socialCod.ensureListingsPopulated();
    this.junkyard.ensureLotsPopulated();
    this.bus.emit('state:initialized', { state: this.store.getState() });
  }

  startNewGame(configOrName?: string | NewGameConfig): void {
    const fresh = createBaseState(configOrName);
    this.store.replaceState(fresh, 'session:new_game');
    this.marketplace.ensureListingsPopulated();
    this.neighborhood.ensureListingsPopulated();
    this.auction.ensureLotsPopulated();
    this.socialCod.ensureListingsPopulated();
    this.junkyard.ensureLotsPopulated();
  }

  getDailyOperatingRent(): number {
    const s = this.store.getState();
    if (s.gameMode === 'free') return 0;
    if (s.difficulty === 'easy') {
      return s.businessLevel >= 3 ? 300_000 : 0;
    }
    return s.businessLevel * 500_000;
  }

  setShowroomName(name: string): void {
    const clean = name.trim().slice(0, 28);
    if (!clean) return;
    this.store.update((draft) => {
      draft.showroomName = clean;
    }, 'session:rename_showroom');
  }

  advanceDay(): {
    day: number;
    newOffersCount: number;
    previousDaySummary: {
      day: number;
      revenue: number;
      expenses: number;
      profit: number;
    };
  } {
    this.staff.processWorkDay();

    // Deduct daily showroom/workshop rent & Hard mode unpaid loan interest cleanly
    const curState = this.store.getState();
    const dailyRent = this.getDailyOperatingRent();
    if (dailyRent > 0) {
      this.economy.spend(dailyRent, `Sewa & Utilitas Harian (Lv.${curState.businessLevel})`, 'expense');
    }
    if (curState.gameMode === 'mission' && curState.difficulty === 'hard' && curState.loanDebt > 0) {
      const interest = Math.max(50_000, Math.round((curState.loanDebt * 0.05) / 50_000) * 50_000);
      this.store.update((draft) => {
        draft.loanDebt += interest;
      }, 'economy:loan_interest');
    }

    const prevState = this.store.getState();
    const prevStat = prevState.dailyStats.find((d) => d.day === prevState.day) ?? {
      day: prevState.day,
      revenue: 0,
      expenses: 0,
      profit: 0,
    };

    let nextDay = 1;
    let nextListings = [] as ReturnType<MarketplaceService['generateListings']>;
    const nextEvent = rollDailyMarketEvent();

    this.store.update((draft) => {
      draft.day += 1;
      nextDay = draft.day;
      draft.dailyEvent = nextEvent;
      draft.dailyStats.push({
        day: draft.day,
        revenue: 0,
        expenses: 0,
        profit: 0,
        balance: draft.balance,
      });
    }, 'session:next_day');

    nextListings = this.marketplace.generateListings();
    const nextNeighborhood = this.neighborhood.generateListings();
    const nextAuctions = this.auction.generateSeizedLots();
    const nextSocial = this.socialCod.generateListings();
    const nextJunk = this.junkyard.generateLots();
    this.store.update((draft) => {
      draft.marketListings = nextListings;
      draft.neighborhoodListings = nextNeighborhood;
      draft.auctionLots = nextAuctions;
      draft.socialListings = nextSocial;
      draft.junkyardListings = nextJunk;
    }, 'session:market_refresh');

    let newOffersCount = 0;
    const listedShowroom = this.inventory
      .getShowroomVehicles()
      .filter((v) => v.listed);

    for (const v of listedShowroom) {
      const generated = v.listedOnline
        ? this.showroom.generateOnlineOfferForVehicle(v)
        : this.showroom.generateOfferForVehicle(v, false);
      if (generated) {
        newOffersCount += 1;
      }
    }

    this.bus.emit('toast:show', {
      message: `Hari ${nextDay}: ${nextEvent.headline}`,
      level: 'info',
    });

    return {
      day: nextDay,
      newOffersCount,
      previousDaySummary: {
        day: prevStat.day,
        revenue: prevStat.revenue,
        expenses: prevStat.expenses,
        profit: prevStat.profit,
      },
    };
  }
}
