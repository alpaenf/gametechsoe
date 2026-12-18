import type { EventBus } from '@/core/EventBus';
import type { GameStore } from '@/core/GameStore';
import type {
  ComponentKey,
  PaintFinish,
  Vehicle,
  VehicleCategory,
} from '@/core/Types';
import {
  CATEGORY_COST_MULTIPLIER,
  REPAIR_SPECS,
  SPAREPARTS_CATALOG,
} from '@/data/spareparts.config';
import type { EconomyService } from '@/economy/EconomyService';
import { calcMarketValue } from '@/economy/ValuationService';
import type { StaffService } from '@/systems/StaffService';
import { clamp } from '@/utils/format';
import { JUNKYARD_REPAIR_SURCHARGE } from '@/marketplace/JunkyardService';
import type { SparepartService } from './SparepartService';

export interface RepairQuote {
  compKey: ComponentKey;
  partId: string;
  partName: string;
  label: string;
  currentCond: number;
  hasPartInStock: boolean;
  laborCost: number;
  partCost: number;
  totalCost: number;
  gain: number;
  durationSec: number;
  isJunkyardExtra?: boolean;
}

export interface RepairOptions {
  color?: string;
  finish?: PaintFinish;
}

/** Maximum vehicles that fit concurrently on the 2 indoor hydraulic service lifts. */
export const WORKSHOP_INDOOR_LIFT_CAP = 2;

export const TOW_TRUCK_FUEL_ID = '__tow_truck_haul__';

/** Affordable full-tank fuel prices per category at the SPBU fuel station. */
export const FULL_TANK_FUEL_COST: Record<VehicleCategory, number> = {
  moto: 25_000,
  car: 60_000,
  truck: 110_000,
  bus: 130_000,
};

export interface RefuelQuote {
  targetName: string;
  currentFuel: number;
  missingPct: number;
  cost: number;
  isTowTruck: boolean;
}

/**
 * Handles component repairs, repainting, detailing, battery boosts, and
 * indoor service bay queuing in the workshop.
 */
export class WorkshopService {
  private readonly store: GameStore;
  private readonly economy: EconomyService;
  private readonly spareparts: SparepartService;
  private readonly staff: StaffService;
  private readonly bus: EventBus;

  constructor(
    store: GameStore,
    economy: EconomyService,
    spareparts: SparepartService,
    staff: StaffService,
    bus: EventBus,
  ) {
    this.store = store;
    this.economy = economy;
    this.spareparts = spareparts;
    this.staff = staff;
    this.bus = bus;
  }

  getIndoorBayVehicles(): Vehicle[] {
    return this.store
      .getState()
      .vehicles.filter((v) => v.location === 'workshop' && v.workshopZone === 'bay');
  }

  getTerraceQueueVehicles(): Vehicle[] {
    return this.store
      .getState()
      .vehicles.filter((v) => v.location === 'workshop' && v.workshopZone !== 'bay');
  }

  moveVehicleWorkshopZone(vehicleId: string, dest: 'bay' | 'terrace'): boolean {
    const state = this.store.getState();
    const target = state.vehicles.find((v) => v.id === vehicleId);
    if (!target || target.location !== 'workshop') return false;

    const currentZone = target.workshopZone ?? 'terrace';
    if (currentZone === dest) return true;

    if (dest === 'bay' && this.getIndoorBayVehicles().length >= WORKSHOP_INDOOR_LIFT_CAP) {
      this.bus.emit('toast:show', {
        message: `Bay Lift dalam Bengkel penuh (${WORKSHOP_INDOOR_LIFT_CAP}/${WORKSHOP_INDOOR_LIFT_CAP}). Keluarkan 1 unit ke Teras atau Showroom dulu!`,
        level: 'error',
      });
      return false;
    }

    this.store.update((draft) => {
      const v = draft.vehicles.find((x) => x.id === vehicleId);
      if (v && v.location === 'workshop') {
        v.workshopZone = dest;
      }
    }, `workshop:to_${dest}`);

    this.bus.emit('toast:show', {
      message:
        dest === 'bay'
          ? `${target.name} dimasukkan ke Lift Servis dalam Bengkel.`
          : `${target.name} dipindahkan ke Teras Terbuka Bengkel.`,
      level: dest === 'bay' ? 'success' : 'info',
    });
    return true;
  }

  private ensureVehicleInIndoorBay(target: Vehicle): boolean {
    if (target.location !== 'workshop' || target.workshopZone === 'bay') return true;
    return this.moveVehicleWorkshopZone(target.id, 'bay');
  }

  getRepairQuote(vehicle: Vehicle, compKey: ComponentKey): RepairQuote {
    const spec = REPAIR_SPECS[compKey];
    const currentCond = vehicle.cond[compKey] ?? 50;
    const staffDiscount =
      this.staff.getMechanicLaborDiscount() +
      (compKey === 'clean' ? this.staff.getDetailingLaborDiscount() : 0);
    const totalDiscount = Math.min(
      0.45,
      this.spareparts.getToolDiscount() + staffDiscount,
    );
    const discount = 1 - totalDiscount;
    const catMult = CATEGORY_COST_MULTIPLIER[vehicle.category];
    const junkMult = vehicle.isJunkyard ? JUNKYARD_REPAIR_SURCHARGE : 1;

    const hasPartInStock = this.spareparts.getStock(spec.partId) > 0;
    const laborCost =
      Math.round((spec.laborCost * catMult * junkMult * discount) / 50_000) * 50_000;
    const partCost = hasPartInStock
      ? 0
      : this.spareparts.getEffectivePartPrice(
          spec.emergencyPartCost * catMult * junkMult,
        );

    const partCfg = SPAREPARTS_CATALOG.find((p) => p.id === spec.partId);

    return {
      compKey,
      partId: spec.partId,
      partName: partCfg?.name ?? spec.partId,
      label: spec.label,
      currentCond,
      hasPartInStock,
      laborCost,
      partCost,
      totalCost: laborCost + partCost,
      gain: spec.gain,
      durationSec: Number((spec.durationSec * (vehicle.isJunkyard ? 1.35 : 1)).toFixed(1)),
      isJunkyardExtra: Boolean(vehicle.isJunkyard),
    };
  }

  repairComponent(
    vehicleId: string,
    compKey: ComponentKey,
    opts: RepairOptions = {},
  ): boolean {
    const state = this.store.getState();
    const target = state.vehicles.find((v) => v.id === vehicleId);
    if (!target) return false;
    if (!this.ensureVehicleInIndoorBay(target)) return false;

    const quote = this.getRepairQuote(target, compKey);
    if (compKey !== 'paint' && quote.currentCond >= 100) {
      this.bus.emit('toast:show', {
        message: `${quote.label} sudah dalam kondisi 100%!`,
        level: 'info',
      });
      return false;
    }

    const paid = this.economy.spend(
      quote.totalCost,
      `${quote.label}: ${target.name}`,
      'repair',
      target.id,
    );
    if (!paid) return false;

    const scannerBonus = state.upgrades.includes('scanner_1') ? 8 : 0;

    this.store.update((draft) => {
      const v = draft.vehicles.find((x) => x.id === vehicleId);
      if (!v) return;

      if (quote.hasPartInStock) {
        draft.spareparts[quote.partId] = Math.max(
          0,
          (draft.spareparts[quote.partId] ?? 0) - 1,
        );
      }

      v.invested += quote.totalCost;
      if (!v.inspectedComponents.includes(compKey)) {
        v.inspectedComponents.push(compKey);
      }

      if (compKey === 'paint') {
        v.cond.paint = 100;
        if (opts.color) v.color = opts.color;
        if (opts.finish) v.finish = opts.finish;
      } else if (compKey === 'clean') {
        v.cond.clean = 100;
      } else {
        const prev = v.cond[compKey] ?? 50;
        v.cond[compKey] = clamp(prev + quote.gain + scannerBonus, 0, 100);
      }

      v.askingPrice = Math.max(
        v.askingPrice,
        Math.round((calcMarketValue(v) * 1.08) / 500_000) * 500_000,
      );
      draft.missionProgress.repairsCompleted += 1;
      if (compKey === 'paint') {
        draft.missionProgress.repaintsCompleted += 1;
      }
    }, `workshop:repair:${compKey}`);
    this.staff.recordWork(
      compKey === 'paint' || compKey === 'clean'
        ? 'staff_detailer'
        : 'staff_mechanic',
    );

    const updated = this.store
      .getState()
      .vehicles.find((x) => x.id === vehicleId);
    this.bus.emit('toast:show', {
      message:
        compKey === 'paint'
          ? `Pengecatan ulang ${target.name} selesai (100%)!`
          : compKey === 'clean'
            ? `${target.name} selesai dicuci & detailing (100%)!`
            : `${quote.label} ${target.name} → ${updated?.cond[compKey] ?? 100}%`,
      level: 'success',
    });

    return true;
  }

  useBatteryBoost(vehicleId: string): boolean {
    const state = this.store.getState();
    const target = state.vehicles.find((v) => v.id === vehicleId);
    if (!target || target.cond.engine >= 100) return false;
    if (!this.ensureVehicleInIndoorBay(target)) return false;

    if (this.spareparts.getStock('battery') <= 0) {
      this.bus.emit('toast:show', {
        message: 'Stok Aki Heavy-Duty kosong. Beli di Toko Sparepart!',
        level: 'error',
      });
      return false;
    }

    const batteryCost =
      SPAREPARTS_CATALOG.find((p) => p.id === 'battery')?.price ?? 750_000;

    this.store.update((draft) => {
      const v = draft.vehicles.find((x) => x.id === vehicleId);
      if (!v) return;
      draft.spareparts.battery = Math.max(0, (draft.spareparts.battery ?? 0) - 1);
      v.cond.engine = clamp(v.cond.engine + 22, 0, 100);
      v.invested += batteryCost;
      v.askingPrice = Math.max(
        v.askingPrice,
        Math.round((calcMarketValue(v) * 1.08) / 500_000) * 500_000,
      );
    }, 'workshop:battery_boost');
    this.staff.recordWork('staff_mechanic');

    const updated = this.store
      .getState()
      .vehicles.find((x) => x.id === vehicleId);
    this.bus.emit('toast:show', {
      message: `Aki baru terpasang pada ${target.name} → Mesin ${updated?.cond.engine ?? 100}%`,
      level: 'success',
    });
    return true;
  }

  /**
   * Calculates an affordable proportional fuel cost for filling any vehicle or Mobil Derek to 100%.
   */
  getRefuelQuote(vehicleOrTowId: string): RefuelQuote | null {
    const state = this.store.getState();
    if (vehicleOrTowId === TOW_TRUCK_FUEL_ID) {
      if (!state.upgrades.includes('tow_truck')) return null;
      const cur = clamp(Math.round(state.towTruckFuel ?? 100), 0, 100);
      const missing = Math.max(0, 100 - cur);
      const cost =
        missing <= 0
          ? 0
          : Math.max(5_000, Math.round(((missing / 100) * FULL_TANK_FUEL_COST.truck) / 5_000) * 5_000);
      return {
        targetName: 'Mobil Derek Bengkel',
        currentFuel: cur,
        missingPct: missing,
        cost,
        isTowTruck: true,
      };
    }

    const v = state.vehicles.find((item) => item.id === vehicleOrTowId);
    if (!v) return null;
    const cur = clamp(Math.round(v.fuel ?? 85), 0, 100);
    const missing = Math.max(0, 100 - cur);
    const fullCost = FULL_TANK_FUEL_COST[v.category] ?? 60_000;
    const cost =
      missing <= 0
        ? 0
        : Math.max(5_000, Math.round(((missing / 100) * fullCost) / 5_000) * 5_000);
    return {
      targetName: v.name,
      currentFuel: cur,
      missingPct: missing,
      cost,
      isTowTruck: false,
    };
  }

  /**
   * Refuels an owned vehicle or Mobil Derek to 100% at the SPBU station for a cheap fee.
   */
  refuelVehicle(vehicleOrTowId: string): boolean {
    const quote = this.getRefuelQuote(vehicleOrTowId);
    if (!quote) return false;
    if (quote.missingPct <= 0) {
      this.bus.emit('toast:show', {
        message: `Tangki bensin ${quote.targetName} sudah penuh (100%)!`,
        level: 'info',
      });
      return false;
    }

    if (
      !this.economy.spend(
        quote.cost,
        `SPBU Isi Bensin: ${quote.targetName}`,
        'expense',
        vehicleOrTowId,
      )
    ) {
      return false;
    }

    this.store.update((draft) => {
      if (quote.isTowTruck) {
        draft.towTruckFuel = 100;
      } else {
        const v = draft.vehicles.find((x) => x.id === vehicleOrTowId);
        if (v) v.fuel = 100;
      }
    }, 'spbu:refuel');

    this.bus.emit('toast:show', {
      message: `Bensin ${quote.targetName} terisi penuh 100% (${quote.cost.toLocaleString('id-ID')})!`,
      level: 'success',
    });
    return true;
  }

  /**
   * Quick roadside SPBU wash or light nitrogen & engine check for any owned vehicle.
   */
  quickSpbuService(vehicleId: string, kind: 'wash' | 'tuneup'): boolean {
    const state = this.store.getState();
    const target = state.vehicles.find((v) => v.id === vehicleId);
    if (!target) return false;

    const fee = kind === 'wash' ? 150_000 : 350_000;
    const desc =
      kind === 'wash'
        ? `SPBU Cuci Steam ${target.name}`
        : `SPBU Nitrogen & Tune-Up ${target.name}`;

    if (!this.economy.spend(fee, desc, 'repair', target.id)) {
      return false;
    }

    this.store.update((draft) => {
      const v = draft.vehicles.find((x) => x.id === vehicleId);
      if (!v) return;
      if (kind === 'wash') {
        v.cond.clean = 100;
      } else {
        v.cond.tires = clamp(v.cond.tires + 12, 0, 100);
        v.cond.engine = clamp(v.cond.engine + 8, 0, 100);
      }
      v.invested += fee;
      v.askingPrice = Math.max(
        v.askingPrice,
        Math.round((calcMarketValue(v) * 1.06) / 500_000) * 500_000,
      );
    }, `spbu:${kind}`);

    this.bus.emit('toast:show', {
      message:
        kind === 'wash'
          ? `${target.name} mengilap bersih usai Cuci Steam SPBU!`
          : `Ban & mesin ${target.name} lebih segar usai Tune-Up SPBU!`,
      level: 'success',
    });
    return true;
  }
}
