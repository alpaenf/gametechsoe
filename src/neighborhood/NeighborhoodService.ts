import type { EventBus } from '@/core/EventBus';
import type { GameStore } from '@/core/GameStore';
import type { NeighborhoodListing, Vehicle } from '@/core/Types';
import type { EconomyService } from '@/economy/EconomyService';
import { calcMarketValue } from '@/economy/ValuationService';
import type { InventoryService } from '@/inventory/InventoryService';
import type { ProgressionService } from '@/systems/ProgressionService';
import { formatIDR, randPick, uid } from '@/utils/format';
import { generateMarketVehicle } from '@/vehicles/VehicleFactory';

const RESIDENTIAL_OWNERS = [
  { name: 'Pak Hartono', personality: 'Santai & Terbuka', flex: 0.78, patience: 3 },
  { name: 'Ibu Ratna', personality: 'Teliti & Hati-Hati', flex: 0.85, patience: 3 },
  { name: 'Mas Dimas', personality: 'Butuh Dana Cepat', flex: 0.72, patience: 4 },
  { name: 'Pak Suryo', personality: 'Kolektor Rumahan', flex: 0.88, patience: 2 },
  { name: 'Mbak Nadia', personality: 'Ramah & Komunikatif', flex: 0.8, patience: 3 },
] as const;

export type NeighborhoodOfferResult =
  | { status: 'bought'; vehicle: Vehicle; finalPrice: number }
  | { status: 'countered'; newAskingPrice: number; patienceLeft: number }
  | { status: 'rejected' }
  | { status: 'invalid' };

/**
 * Manages residential neighborhood vehicle listings and direct owner-to-buyer bargaining.
 */
export class NeighborhoodService {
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

  generateListings(): NeighborhoodListing[] {
    const state = this.store.getState();
    const unlocked = this.progression.getUnlockedCategories();
    const out: NeighborhoodListing[] = [];

    for (let houseIndex = 0; houseIndex < 3; houseIndex++) {
      const cat = unlocked[houseIndex % unlocked.length] ?? 'car';
      const vehicle = generateMarketVehicle(
        state.reputation,
        this.progression.getEffectiveCatalogLevel(),
        cat,
      );
      const fair = calcMarketValue(vehicle);
      const owner = randPick(RESIDENTIAL_OWNERS);
      const askingPrice = Math.max(
        4_000_000,
        Math.round((fair * (0.94 + Math.random() * 0.14)) / 500_000) * 500_000,
      );
      const minAcceptable = Math.max(
        3_500_000,
        Math.round((askingPrice * owner.flex) / 500_000) * 500_000,
      );

      out.push({
        id: uid('nbr'),
        vehicle,
        ownerName: owner.name,
        ownerPersonality: owner.personality,
        askingPrice,
        minAcceptable,
        patience: owner.patience,
        houseIndex,
        note: `Ini ${vehicle.name} milik pribadi saya. Saya buka di ${formatIDR(askingPrice)}, silakan tawar wajar.`,
      });
    }

    return out;
  }

  ensureListingsPopulated(): void {
    if (this.store.getState().neighborhoodListings.length === 0) {
      const next = this.generateListings();
      this.store.update((draft) => {
        draft.neighborhoodListings = next;
      }, 'neighborhood:populate');
    }
  }

  acceptAskingPrice(listingId: string): NeighborhoodOfferResult {
    const listing = this.store
      .getState()
      .neighborhoodListings.find((n) => n.id === listingId);
    if (!listing) return { status: 'invalid' };
    return this.completePurchase(listing.id, listing.askingPrice);
  }

  submitBuyOffer(
    listingId: string,
    rawOfferPrice: number,
  ): NeighborhoodOfferResult {
    if (!Number.isFinite(rawOfferPrice) || rawOfferPrice <= 0) {
      this.bus.emit('toast:show', {
        message: 'Masukkan nominal tawaran yang valid (> Rp0).',
        level: 'error',
      });
      return { status: 'invalid' };
    }

    const listing = this.store
      .getState()
      .neighborhoodListings.find((n) => n.id === listingId);
    if (!listing) return { status: 'invalid' };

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

    if (offer >= listing.minAcceptable) {
      return this.completePurchase(listing.id, Math.min(offer, listing.askingPrice));
    }

    const nextPatience = listing.patience - 1;
    if (nextPatience <= 0) {
      this.store.update((draft) => {
        draft.neighborhoodListings = draft.neighborhoodListings.filter(
          (n) => n.id !== listing.id,
        );
      }, 'neighborhood:rejected');

      this.bus.emit('toast:show', {
        message: `${listing.ownerName} membatalkan penjualan karena tawaran terlalu rendah.`,
        level: 'error',
      });
      return { status: 'rejected' };
    }

    const steppedDown = Math.max(
      listing.minAcceptable,
      Math.round(((listing.askingPrice + listing.minAcceptable) / 2) / 500_000) *
        500_000,
    );

    this.store.update((draft) => {
      const target = draft.neighborhoodListings.find((n) => n.id === listing.id);
      if (!target) return;
      target.patience = nextPatience;
      target.askingPrice = Math.min(target.askingPrice, steppedDown);
      target.note = `Waduh masih terlalu rendah. Paling mentok saya lepas di ${formatIDR(target.askingPrice)}.`;
    }, 'neighborhood:countered');

    return {
      status: 'countered',
      newAskingPrice: steppedDown,
      patienceLeft: nextPatience,
    };
  }

  private completePurchase(
    listingId: string,
    finalPrice: number,
  ): NeighborhoodOfferResult {
    const listing = this.store
      .getState()
      .neighborhoodListings.find((n) => n.id === listingId);
    if (!listing) return { status: 'invalid' };

    if (!this.inventory.hasGarageSpace()) {
      this.bus.emit('toast:show', {
        message: `Garasi penuh (maks ${this.inventory.getGarageCap()} unit)!`,
        level: 'error',
      });
      return { status: 'invalid' };
    }

    if (
      !this.economy.spend(
        finalPrice,
        `Beli dari ${listing.ownerName}: ${listing.vehicle.name}`,
        'purchase',
        listing.vehicle.id,
      )
    ) {
      return { status: 'invalid' };
    }

    let boughtVehicle: Vehicle | null = null;
    this.store.update((draft) => {
      const idx = draft.neighborhoodListings.findIndex(
        (n) => n.id === listingId,
      );
      if (idx === -1) return;
      const [removed] = draft.neighborhoodListings.splice(idx, 1);
      if (!removed) return;

      const v = removed.vehicle;
      v.location = 'workshop';
      v.purchasePrice = finalPrice;
      v.invested = finalPrice;
      v.askingPrice = calcMarketValue(v);
      draft.vehicles.push(v);
      boughtVehicle = v;
    }, 'neighborhood:bought');

    if (!boughtVehicle) return { status: 'invalid' };

    this.bus.emit('vehicle:selected', {
      vehicleId: (boughtVehicle as Vehicle).id,
    });
    this.bus.emit('toast:show', {
      message: `Deal dengan ${listing.ownerName}! ${listing.vehicle.name} dibeli ${formatIDR(finalPrice)} & dikirim ke Bengkel.`,
      level: 'success',
    });

    return {
      status: 'bought',
      vehicle: boughtVehicle,
      finalPrice,
    };
  }
}
