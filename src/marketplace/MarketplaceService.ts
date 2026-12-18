import type { EventBus } from '@/core/EventBus';
import type { GameStore } from '@/core/GameStore';
import type {
  MarketNegotiationState,
  Vehicle,
  VehicleCategory,
} from '@/core/Types';
import type { EconomyService } from '@/economy/EconomyService';
import {
  calcMarketValue,
  calcOverallCondition,
} from '@/economy/ValuationService';
import type { InventoryService } from '@/inventory/InventoryService';
import type { ProgressionService } from '@/systems/ProgressionService';
import { formatIDR } from '@/utils/format';
import { generateMarketVehicle } from '@/vehicles/VehicleFactory';

export type MarketFilter = 'all' | VehicleCategory;
export type MarketSort = 'price_asc' | 'price_desc' | 'cond_desc' | 'year_desc';

export const MARKET_REFRESH_FEE = 500_000;

export const MARKET_SELLERS = [
  { name: 'Koh Hendra', style: 'Pedagang Lama', flex: 0.84 },
  { name: 'Bang Roni', style: 'Cepat Laku', flex: 0.8 },
  { name: 'Pak Taufik', style: 'Teliti & Rapi', flex: 0.87 },
  { name: 'Bu Dewi', style: 'Pemilik Tangan I', flex: 0.82 },
  { name: 'Om Yanto', style: 'Kolektor Pasar', flex: 0.86 },
] as const;

export function pickDeterministicMarketSeller(vehicleId: string) {
  let hash = 0;
  for (let i = 0; i < vehicleId.length; i++) {
    hash = (hash * 31 + vehicleId.charCodeAt(i)) >>> 0;
  }
  return MARKET_SELLERS[hash % MARKET_SELLERS.length]!;
}

export type MarketOfferResult =
  | { status: 'bought'; vehicle: Vehicle; finalPrice: number }
  | { status: 'countered'; newAskingPrice: number; patienceLeft: number; reply: string }
  | { status: 'locked'; finalPrice: number; reply: string }
  | { status: 'invalid' };

/**
 * Handles marketplace listing generation, filtering, sorting, and vehicle purchases.
 */
export class MarketplaceService {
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

  generateListings(): Vehicle[] {
    const state = this.store.getState();
    const unlocked = this.progression.getUnlockedCategories();
    const listings: Vehicle[] = [];

    const effectiveLevel = this.progression.getEffectiveCatalogLevel();
    if (unlocked.includes('car')) {
      listings.push(
        generateMarketVehicle(state.reputation, effectiveLevel, 'car'),
        generateMarketVehicle(state.reputation, effectiveLevel, 'car'),
      );
    }
    if (unlocked.includes('moto')) {
      listings.push(
        generateMarketVehicle(state.reputation, effectiveLevel, 'moto'),
        generateMarketVehicle(state.reputation, effectiveLevel, 'moto'),
      );
    }
    if (unlocked.includes('bus')) {
      listings.push(
        generateMarketVehicle(state.reputation, effectiveLevel, 'bus'),
        generateMarketVehicle(state.reputation, effectiveLevel, 'bus'),
      );
    }
    if (unlocked.includes('truck')) {
      listings.push(
        generateMarketVehicle(state.reputation, effectiveLevel, 'truck'),
        generateMarketVehicle(state.reputation, effectiveLevel, 'truck'),
      );
    }

    let i = 0;
    while (listings.length < 8) {
      const cat = unlocked[i % unlocked.length] ?? 'car';
      listings.push(
        generateMarketVehicle(state.reputation, state.businessLevel, cat),
      );
      i += 1;
    }

    return listings;
  }

  ensureListingsPopulated(): void {
    if (this.store.getState().marketListings.length === 0) {
      const next = this.generateListings();
      this.store.update((draft) => {
        draft.marketListings = next;
      }, 'market:populate');
    }
  }

  getFilteredListings(filter: MarketFilter, sort: MarketSort): Vehicle[] {
    let items = [...this.store.getState().marketListings];
    if (filter !== 'all') {
      items = items.filter((v) => v.category === filter);
    }

    if (sort === 'price_asc') {
      items.sort((a, b) => a.askingPrice - b.askingPrice);
    } else if (sort === 'price_desc') {
      items.sort((a, b) => b.askingPrice - a.askingPrice);
    } else if (sort === 'cond_desc') {
      items.sort(
        (a, b) =>
          calcOverallCondition(b.cond, b.category) -
          calcOverallCondition(a.cond, a.category),
      );
    } else if (sort === 'year_desc') {
      items.sort((a, b) => b.year - a.year);
    }

    return items;
  }

  buyVehicle(vehicleId: string): Vehicle | null {
    const state = this.store.getState();
    const listingIdx = state.marketListings.findIndex((v) => v.id === vehicleId);
    if (listingIdx === -1) return null;

    if (!this.inventory.hasGarageSpace()) {
      this.bus.emit('toast:show', {
        message: `Garasi penuh (maks ${this.inventory.getGarageCap()} unit). Jual kendaraan atau perluas garasi!`,
        level: 'error',
      });
      return null;
    }

    const candidate = state.marketListings[listingIdx];
    if (!candidate) return null;

    const paid = this.economy.spend(
      candidate.askingPrice,
      `Beli ${candidate.name} (${candidate.label})`,
      'purchase',
      candidate.id,
    );
    if (!paid) return null;

    let purchased: Vehicle | null = null;
    this.store.update((draft) => {
      const idx = draft.marketListings.findIndex((v) => v.id === vehicleId);
      if (idx === -1) return;
      const [item] = draft.marketListings.splice(idx, 1);
      if (!item) return;

      item.location = 'workshop';
      item.purchasePrice = item.askingPrice;
      item.invested = item.askingPrice;
      item.askingPrice = calcMarketValue(item);
      delete item.marketNegotiation;
      draft.vehicles.push(item);
      purchased = item;
    }, 'market:buy');

    if (purchased) {
      this.bus.emit('vehicle:selected', { vehicleId: (purchased as Vehicle).id });
      this.bus.emit('toast:show', {
        message: `Berhasil membeli ${(purchased as Vehicle).name} seharga ${formatIDR((purchased as Vehicle).purchasePrice)}!`,
        level: 'success',
      });
    }

    return purchased;
  }

  getOrInitNegotiation(vehicleId: string): MarketNegotiationState | null {
    const listing = this.store
      .getState()
      .marketListings.find((v) => v.id === vehicleId);
    if (!listing) return null;
    if (listing.marketNegotiation) return listing.marketNegotiation;

    const rep = this.store.getState().reputation;
    const seller = pickDeterministicMarketSeller(vehicleId);
    const repBonus = Math.min(0.05, Math.max(0, (rep - 1) * 0.012));
    const flexRatio = Math.max(0.76, seller.flex - repBonus);
    const minAcceptable = Math.max(
      2_500_000,
      Math.round((listing.askingPrice * flexRatio) / 500_000) * 500_000,
    );

    const created: MarketNegotiationState = {
      sellerName: seller.name,
      sellerStyle: seller.style,
      initialAskingPrice: listing.askingPrice,
      minAcceptable,
      patience: 3,
      lastReply: `Unit ${listing.name} siap cek! Saya buka di ${formatIDR(listing.askingPrice)}, silakan ajukan tawaran wajar.`,
    };

    this.store.update((draft) => {
      const target = draft.marketListings.find((v) => v.id === vehicleId);
      if (target && !target.marketNegotiation) {
        target.marketNegotiation = created;
      }
    }, 'market:init_nego');

    return this.store
      .getState()
      .marketListings.find((v) => v.id === vehicleId)?.marketNegotiation ?? created;
  }

  submitBuyOffer(vehicleId: string, rawOfferPrice: number): MarketOfferResult {
    if (!Number.isFinite(rawOfferPrice) || rawOfferPrice <= 0) {
      this.bus.emit('toast:show', {
        message: 'Masukkan nominal tawaran yang valid (> Rp0).',
        level: 'error',
      });
      return { status: 'invalid' };
    }

    const neg = this.getOrInitNegotiation(vehicleId);
    const listing = this.store
      .getState()
      .marketListings.find((v) => v.id === vehicleId);
    if (!listing || !neg) return { status: 'invalid' };

    const offer = Math.max(
      500_000,
      Math.round(rawOfferPrice / 500_000) * 500_000,
    );

    if (!this.economy.canAfford(offer)) {
      this.bus.emit('toast:show', {
        message: `Saldo tidak mencukupi untuk menawar ${formatIDR(offer)}.`,
        level: 'error',
      });
      return { status: 'invalid' };
    }

    if (!this.inventory.hasGarageSpace()) {
      this.bus.emit('toast:show', {
        message: `Garasi penuh (maks ${this.inventory.getGarageCap()} unit)!`,
        level: 'error',
      });
      return { status: 'invalid' };
    }

    if (neg.patience <= 0) {
      const reply = `Harga sudah pas di ${formatIDR(listing.askingPrice)}. Tidak bisa nego lagi, silakan beli langsung jika cocok.`;
      return { status: 'locked', finalPrice: listing.askingPrice, reply };
    }

    if (offer >= neg.minAcceptable) {
      const agreed = Math.min(offer, listing.askingPrice);
      if (
        !this.economy.spend(
          agreed,
          `Beli Nego ${listing.name} dari ${neg.sellerName}`,
          'purchase',
          listing.id,
        )
      ) {
        return { status: 'invalid' };
      }

      let bought: Vehicle | null = null;
      this.store.update((draft) => {
        const idx = draft.marketListings.findIndex((v) => v.id === vehicleId);
        if (idx === -1) return;
        const [item] = draft.marketListings.splice(idx, 1);
        if (!item) return;

        item.location = 'workshop';
        item.purchasePrice = agreed;
        item.invested = agreed;
        item.askingPrice = calcMarketValue(item);
        delete item.marketNegotiation;
        draft.vehicles.push(item);
        bought = item;
      }, 'market:buy_negotiated');

      if (bought) {
        this.bus.emit('vehicle:selected', { vehicleId: (bought as Vehicle).id });
        this.bus.emit('toast:show', {
          message: `Deal dengan ${neg.sellerName}! ${(bought as Vehicle).name} dibeli ${formatIDR(agreed)}.`,
          level: 'success',
        });
        return { status: 'bought', vehicle: bought, finalPrice: agreed };
      }
      return { status: 'invalid' };
    }

    const nextPatience = neg.patience - 1;
    const midpoint = Math.round((listing.askingPrice + Math.max(offer, neg.minAcceptable)) / 2 / 500_000) * 500_000;
    const counterPrice = Math.max(neg.minAcceptable + (nextPatience <= 0 ? 500_000 : 0), Math.min(listing.askingPrice - 500_000, midpoint));
    const finalCounter = Math.max(neg.minAcceptable, Math.min(listing.askingPrice, counterPrice));

    const reply =
      nextPatience <= 0
        ? `Waduh masih terlalu rendah. Ini harga nett terakhir saya ${formatIDR(finalCounter)}, sudah tidak bisa ditawar lagi.`
        : `Tawaran ${formatIDR(offer)} belum masuk bos. Saya turunkan jadi ${formatIDR(finalCounter)}, bagaimana?`;

    this.store.update((draft) => {
      const target = draft.marketListings.find((v) => v.id === vehicleId);
      if (!target || !target.marketNegotiation) return;
      target.askingPrice = finalCounter;
      target.marketNegotiation.patience = nextPatience;
      target.marketNegotiation.lastReply = reply;
    }, 'market:counter');

    return nextPatience <= 0
      ? { status: 'locked', finalPrice: finalCounter, reply }
      : {
          status: 'countered',
          newAskingPrice: finalCounter,
          patienceLeft: nextPatience,
          reply,
        };
  }

  refreshListingsPaid(): boolean {
    if (
      !this.economy.spend(
        MARKET_REFRESH_FEE,
        'Biaya Broker: Refresh Marketplace',
        'expense',
      )
    ) {
      return false;
    }

    const next = this.generateListings();
    this.store.update((draft) => {
      draft.marketListings = next;
    }, 'market:refresh_paid');

    this.bus.emit('toast:show', {
      message: 'Daftar kendaraan bekas baru telah tiba di Marketplace!',
      level: 'success',
    });
    return true;
  }
}
