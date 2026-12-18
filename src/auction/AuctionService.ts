import type { EventBus } from '@/core/EventBus';
import type { GameStore } from '@/core/GameStore';
import type { AuctionLot, Vehicle } from '@/core/Types';
import { VEHICLE_TEMPLATES } from '@/data/vehicles.config';
import type { EconomyService } from '@/economy/EconomyService';
import { calcMarketValue } from '@/economy/ValuationService';
import type { InventoryService } from '@/inventory/InventoryService';
import type { ProgressionService } from '@/systems/ProgressionService';
import { formatIDR, randPick, uid } from '@/utils/format';
import { generateMarketVehicle } from '@/vehicles/VehicleFactory';

const SEIZURE_CASES = [
  {
    caseTitle: 'Lelang Aset Sitaan Kasus Proyek Infrastruktur',
    formerOwnerTitle: 'Eks Pejabat Dinas',
  },
  {
    caseTitle: 'Lelang Negara Sitaan Kasus Pengadaan Barang',
    formerOwnerTitle: 'Eks Kepala Bagian',
  },
  {
    caseTitle: 'Lelang Eksekusi Aset Pejabat Bermasalah',
    formerOwnerTitle: 'Eks Pejabat Daerah',
  },
  {
    caseTitle: 'Lelang Aset Sitaan Korupsi Perizinan',
    formerOwnerTitle: 'Eks Pejabat Wilayah',
  },
] as const;

const RIVAL_BIDDERS = [
  'Kolektor Hendra',
  'Dealer Jaya Abadi',
  'Bos Agus',
  'Showroom Mega',
] as const;

export const PLAYER_BIDDER_NAME = 'Anda';

export type BidResult =
  | { status: 'leading'; currentBid: number }
  | { status: 'invalid'; reason: string };

export type AuctionOutcome =
  | { status: 'won'; finalBid: number; vehicle: Vehicle }
  | { status: 'lost'; winningBid: number; winner: string };

/**
 * Manages seized-asset auctions (lelang aset sitaan pejabat) with NPC competition,
 * strict balance & garage validation, and final vehicle settlement.
 */
export class AuctionService {
  private readonly store: GameStore;
  private readonly economy: EconomyService;
  private readonly inventory: InventoryService;
  private readonly progression: ProgressionService;
  private readonly bus: EventBus;

  constructor(
    store: GameStore,
    economy: EconomyService,
    inventory: InventoryService,
    progression: ProgressionService,
    bus: EventBus,
  ) {
    this.store = store;
    this.economy = economy;
    this.inventory = inventory;
    this.progression = progression;
    this.bus = bus;
  }

  generateSeizedLots(): AuctionLot[] {
    const state = this.store.getState();
    const unlocked = this.progression.getUnlockedCategories();
    const lots: AuctionLot[] = [];

    for (let i = 0; i < 2; i++) {
      const cat = unlocked[i % unlocked.length] ?? 'car';
      const effectiveLevel = this.progression.getEffectiveCatalogLevel();
      const vehicle = generateMarketVehicle(
        state.reputation,
        effectiveLevel,
        cat,
      );

      // Seized official vehicles tend to be higher-tier models (SUV, Sedan, Sport, Heavy Truck)
      const highTier = VEHICLE_TEMPLATES.filter(
        (t) =>
          t.category === cat &&
          t.unlockLevel <= effectiveLevel &&
          (t.type === 'suv' ||
            t.type === 'sedan' ||
            t.type === 'sports_car' ||
            t.type === 'sport_moto' ||
            t.type === 'tour_bus' ||
            t.type === 'sleeper_bus' ||
            t.type === 'dump_truck' ||
            t.type === 'heavy_truck'),
      );
      if (highTier.length > 0) {
        const pickedTpl = randPick(highTier);
        vehicle.type = pickedTpl.type;
        vehicle.label = pickedTpl.label;
        vehicle.brand = pickedTpl.brand;
        vehicle.name = randPick(pickedTpl.models);
        vehicle.baseValue = pickedTpl.baseValue;
      }

      const fairVal = calcMarketValue(vehicle);
      const startingPrice = Math.max(
        4_000_000,
        Math.round((fairVal * 0.58) / 500_000) * 500_000,
      );
      const npcMaxBid = Math.max(
        startingPrice + 2_000_000,
        Math.round((fairVal * (0.86 + Math.random() * 0.14)) / 500_000) *
          500_000,
      );
      const seizure = randPick(SEIZURE_CASES);

      lots.push({
        id: uid('auc'),
        vehicle,
        caseTitle: seizure.caseTitle,
        formerOwnerTitle: seizure.formerOwnerTitle,
        startingPrice,
        currentBid: startingPrice,
        highestBidder: 'Harga Awal',
        npcMaxBid,
        npcRivalName: randPick(RIVAL_BIDDERS),
        sold: false,
      });
    }

    return lots;
  }

  ensureLotsPopulated(): void {
    if (this.store.getState().auctionLots.length === 0) {
      const next = this.generateSeizedLots();
      this.store.update((draft) => {
        draft.auctionLots = next;
      }, 'auction:populate');
    }
  }

  placePlayerBid(lotId: string, increment: number): BidResult {
    const state = this.store.getState();
    const lot = state.auctionLots.find((a) => a.id === lotId);
    if (!lot || lot.sold) {
      return { status: 'invalid', reason: 'Lot lelang sudah selesai.' };
    }

    if (!this.inventory.hasGarageSpace()) {
      const reason = `Garasi penuh (maks ${this.inventory.getGarageCap()} unit).`;
      this.bus.emit('toast:show', { message: reason, level: 'error' });
      return { status: 'invalid', reason };
    }

    const nextBid =
      lot.highestBidder === 'Harga Awal'
        ? lot.startingPrice
        : lot.currentBid + Math.max(500_000, increment);

    if (!this.economy.canAfford(nextBid)) {
      const reason = `Saldo tidak cukup untuk bid ${formatIDR(nextBid)}.`;
      this.bus.emit('toast:show', { message: reason, level: 'error' });
      return { status: 'invalid', reason };
    }

    this.store.update((draft) => {
      const target = draft.auctionLots.find((a) => a.id === lotId);
      if (!target) return;
      target.currentBid = nextBid;
      target.highestBidder = PLAYER_BIDDER_NAME;
    }, 'auction:player_bid');

    return { status: 'leading', currentBid: nextBid };
  }

  tryNpcCounterBid(lotId: string): boolean {
    const lot = this.store.getState().auctionLots.find((a) => a.id === lotId);
    if (!lot || lot.sold) return false;
    if (lot.highestBidder === lot.npcRivalName) return false;

    const step = lot.currentBid >= 100_000_000 ? 2_500_000 : 1_000_000;
    const candidate =
      lot.highestBidder === 'Harga Awal'
        ? lot.startingPrice + step
        : lot.currentBid + step;

    if (candidate > lot.npcMaxBid) return false;

    this.store.update((draft) => {
      const target = draft.auctionLots.find((a) => a.id === lotId);
      if (!target) return;
      target.currentBid = candidate;
      target.highestBidder = target.npcRivalName;
    }, 'auction:npc_bid');

    return true;
  }

  finalizeAuction(lotId: string): AuctionOutcome | null {
    const lot = this.store.getState().auctionLots.find((a) => a.id === lotId);
    if (!lot || lot.sold) return null;

    if (lot.highestBidder !== PLAYER_BIDDER_NAME) {
      this.store.update((draft) => {
        const target = draft.auctionLots.find((a) => a.id === lotId);
        if (target) target.sold = true;
      }, 'auction:lost');

      this.bus.emit('toast:show', {
        message: `Lelang ${lot.vehicle.name} dimenangkan ${lot.highestBidder} (${formatIDR(lot.currentBid)}).`,
        level: 'info',
      });
      return {
        status: 'lost',
        winningBid: lot.currentBid,
        winner: lot.highestBidder,
      };
    }

    if (!this.inventory.hasGarageSpace()) {
      this.bus.emit('toast:show', {
        message: 'Garasi penuh saat lelang berakhir! Transaksi dibatalkan.',
        level: 'error',
      });
      return {
        status: 'lost',
        winningBid: lot.currentBid,
        winner: 'Batal (Garasi Penuh)',
      };
    }

    if (
      !this.economy.spend(
        lot.currentBid,
        `Menang Lelang Sitaan: ${lot.vehicle.name}`,
        'purchase',
        lot.vehicle.id,
      )
    ) {
      return {
        status: 'lost',
        winningBid: lot.currentBid,
        winner: 'Batal (Saldo Kurang)',
      };
    }

    let wonVehicle: Vehicle | null = null;
    this.store.update((draft) => {
      const target = draft.auctionLots.find((a) => a.id === lotId);
      if (!target) return;
      target.sold = true;

      const v = target.vehicle;
      v.location = 'workshop';
      v.purchasePrice = target.currentBid;
      v.invested = target.currentBid;
      v.askingPrice = calcMarketValue(v);
      draft.missionProgress.auctionsWon += 1;
      draft.vehicles.push(v);
      wonVehicle = v;
    }, 'auction:won');

    if (!wonVehicle) return null;

    this.bus.emit('vehicle:selected', {
      vehicleId: (wonVehicle as Vehicle).id,
    });
    this.bus.emit('toast:show', {
      message: `Selamat! Anda memenangkan lelang sitaan ${lot.vehicle.name} seharga ${formatIDR(lot.currentBid)}!`,
      level: 'success',
    });

    return {
      status: 'won',
      finalBid: lot.currentBid,
      vehicle: wonVehicle,
    };
  }
}
