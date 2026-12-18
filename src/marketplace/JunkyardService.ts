import type { EventBus } from '@/core/EventBus';
import type { GameStore } from '@/core/GameStore';
import type { JunkyardListing, Vehicle, VehicleCategory } from '@/core/Types';
import type { EconomyService } from '@/economy/EconomyService';
import { calcMarketValue } from '@/economy/ValuationService';
import type { InventoryService } from '@/inventory/InventoryService';
import { clamp, formatIDR, randInt, randPick, uid } from '@/utils/format';
import { generateMarketVehicle } from '@/vehicles/VehicleFactory';

const SCRAP_REASONS = [
  'Bodi Berkarat Berat & Cat Terkelupas — Perlu Restorasi Ekstra',
  'Eks Terendam Air — Mesin & Kelistrikan Harus Dibongkar Total',
  'Mangkrak 5 Tahun di Gudang — Kaki-kaki & Rem Macet Total',
  'Unit Proyek Tua — Sasis & Bak Butuh Pengelasan Ekstra',
];

export const JUNKYARD_REPAIR_SURCHARGE = 1.65;

/**
 * Manages the Junkyard / Lapak Mobil Rongsok where deeply worn vehicles can be
 * salvaged cheaply, subject to an extra workshop restoration surcharge.
 */
export class JunkyardService {
  private readonly store: GameStore;
  private readonly economy: EconomyService;
  private readonly inventory: InventoryService;
  private readonly bus: EventBus;

  constructor(
    store: GameStore,
    economy: EconomyService,
    inventory: InventoryService,
    bus: EventBus,
  ) {
    this.store = store;
    this.economy = economy;
    this.inventory = inventory;
    this.bus = bus;
  }

  generateLots(): JunkyardListing[] {
    const state = this.store.getState();
    const cats: VehicleCategory[] = ['car', 'car', 'moto', 'truck'];
    const out: JunkyardListing[] = [];

    const effectiveLevel = state.gameMode === 'free' ? 5 : state.businessLevel;
    for (let i = 0; i < 4; i++) {
      const v = generateMarketVehicle(1.0, effectiveLevel, cats[i]!);
      v.year = randInt(2005, 2016);
      v.mileage = randInt(195, 360) * 1000;
      v.isJunkyard = true;

      for (const key of Object.keys(v.cond) as Array<keyof Vehicle['cond']>) {
        if (v.cond[key] !== undefined) {
          v.cond[key] = randInt(10, 32);
        }
      }
      v.cond.engine = randInt(12, 28);
      v.cond.body = randInt(10, 26);
      v.cond.paint = randInt(8, 22);
      v.cond.clean = randInt(5, 20);
      v.cond.tires = randInt(14, 34);

      const scrapMarketVal = calcMarketValue(v);
      const price = Math.max(
        3_000_000,
        Math.round((scrapMarketVal * (0.48 + Math.random() * 0.14)) / 500_000) * 500_000,
      );
      v.askingPrice = price;

      out.push({
        id: uid('junk'),
        vehicle: v,
        price,
        scrapReason: SCRAP_REASONS[i % SCRAP_REASONS.length] ?? randPick(SCRAP_REASONS),
        slotIndex: i,
      });
    }
    return out;
  }

  ensureLotsPopulated(): void {
    const existing = this.store.getState().junkyardListings;
    if (!existing || existing.length === 0) {
      const lots = this.generateLots();
      this.store.update((draft) => {
        draft.junkyardListings = lots;
      }, 'junkyard:populated');
    }
  }

  hasTowTruck(): boolean {
    return this.store.getState().upgrades.includes('tow_truck');
  }

  buyJunkyardVehicle(listingId: string): Vehicle | null {
    const state = this.store.getState();
    const lot = (state.junkyardListings ?? []).find((j) => j.id === listingId);
    if (!lot) return null;

    if (!this.hasTowTruck()) {
      this.bus.emit('toast:show', {
        message: 'Mobil rongsok tidak bisa dikendarai! Beli Mobil Derek (Rp28 Jt) terlebih dahulu.',
        level: 'error',
      });
      return null;
    }

    if (!this.inventory.hasGarageSpace()) {
      this.bus.emit('toast:show', {
        message: 'Slot Bengkel penuh! Selesaikan restorasi unit lain terlebih dahulu.',
        level: 'error',
      });
      return null;
    }

    if (
      !this.economy.spend(
        lot.price,
        `Angkut Rongsok: ${lot.vehicle.name}`,
        'purchase',
        lot.vehicle.id,
      )
    ) {
      return null;
    }

    const bought: Vehicle = {
      ...lot.vehicle,
      cond: { ...lot.vehicle.cond },
      inspectedComponents: [...lot.vehicle.inspectedComponents],
      isJunkyard: true,
      location: 'workshop',
      purchasePrice: lot.price,
      invested: lot.price,
      askingPrice: Math.max(
        lot.price + 5_000_000,
        Math.round((calcMarketValue(lot.vehicle) * 1.1) / 500_000) * 500_000,
      ),
      listed: false,
    };

    bought.cond.engine = clamp(bought.cond.engine, 8, 100);

    this.store.update((draft) => {
      draft.junkyardListings = (draft.junkyardListings ?? []).filter(
        (j) => j.id !== listingId,
      );
      draft.missionProgress.junkyardBought += 1;
      draft.vehicles.push(bought);
    }, 'junkyard:bought');

    this.bus.emit('vehicle:selected', { vehicleId: bought.id });
    this.bus.emit('toast:show', {
      message: `${bought.name} (${formatIDR(lot.price)}) diderek ke Bengkel! Perbaikan unit rongsok membutuhkan biaya ekstra +65%.`,
      level: 'info',
    });

    return bought;
  }
}
