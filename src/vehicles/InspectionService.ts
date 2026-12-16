import type { EventBus } from '@/core/EventBus';
import type { GameStore } from '@/core/GameStore';
import type { ComponentKey, Vehicle } from '@/core/Types';
import { CATEGORY_COST_MULTIPLIER, REPAIR_SPECS } from '@/data/spareparts.config';
import { CATEGORY_COMPONENTS } from '@/data/vehicles.config';
import type { EconomyService } from '@/economy/EconomyService';

export const DEEP_INSPECTION_FEE = 350_000;

export interface InspectedComponentView {
  key: ComponentKey;
  label: string;
  revealed: boolean;
  value: number | null;
  statusText: 'Baik' | 'Aus' | 'Rusak' | 'Belum Diinspeksi';
}

/**
 * Handles category-specific vehicle inspection and hidden mechanical defect discovery.
 */
export class InspectionService {
  private readonly store: GameStore;
  private readonly economy: EconomyService;
  private readonly bus: EventBus;

  constructor(store: GameStore, economy: EconomyService, bus: EventBus) {
    this.store = store;
    this.economy = economy;
    this.bus = bus;
  }

  hasScanner(): boolean {
    return this.store.getState().upgrades.includes('scanner_1');
  }

  isFullyInspected(vehicle: Vehicle): boolean {
    if (this.hasScanner()) return true;
    const defs = CATEGORY_COMPONENTS[vehicle.category];
    return defs.every((d) => vehicle.inspectedComponents.includes(d.key));
  }

  getComponentViews(vehicle: Vehicle): InspectedComponentView[] {
    const scannerOwned = this.hasScanner();
    const defs = CATEGORY_COMPONENTS[vehicle.category];

    return defs.map((def) => {
      const revealed =
        scannerOwned || vehicle.inspectedComponents.includes(def.key);
      const raw = vehicle.cond[def.key] ?? 50;

      if (!revealed) {
        return {
          key: def.key,
          label: def.label,
          revealed: false,
          value: null,
          statusText: 'Belum Diinspeksi',
        };
      }

      const statusText = raw >= 75 ? 'Baik' : raw >= 45 ? 'Aus' : 'Rusak';
      return {
        key: def.key,
        label: def.label,
        revealed: true,
        value: raw,
        statusText,
      };
    });
  }

  private findVehicleAnywhere(vehicleId: string): Vehicle | undefined {
    const state = this.store.getState();
    return (
      state.marketListings.find((v) => v.id === vehicleId) ??
      state.vehicles.find((v) => v.id === vehicleId) ??
      state.neighborhoodListings.find((n) => n.vehicle.id === vehicleId)?.vehicle ??
      state.auctionLots.find((a) => a.vehicle.id === vehicleId)?.vehicle
    );
  }

  runDeepInspection(vehicleId: string): boolean {
    const target = this.findVehicleAnywhere(vehicleId);
    if (!target) return false;
    if (this.isFullyInspected(target)) return true;

    const fee = this.hasScanner() ? 0 : DEEP_INSPECTION_FEE;
    if (fee > 0) {
      const ok = this.economy.spend(
        fee,
        `Inspeksi Mendalam: ${target.name}`,
        'expense',
        target.id,
      );
      if (!ok) return false;
    }

    this.store.update((draft) => {
      const v =
        draft.marketListings.find((x) => x.id === vehicleId) ??
        draft.vehicles.find((x) => x.id === vehicleId) ??
        draft.neighborhoodListings.find((n) => n.vehicle.id === vehicleId)?.vehicle ??
        draft.auctionLots.find((a) => a.vehicle.id === vehicleId)?.vehicle;
      if (!v) return;
      const allKeys = CATEGORY_COMPONENTS[v.category].map((c) => c.key);
      v.inspectedComponents = Array.from(new Set(allKeys));
    }, 'inspection:deep');

    this.bus.emit('toast:show', {
      message: `Inspeksi mendalam ${target.name} selesai! Seluruh komponen terungkap.`,
      level: 'success',
    });
    return true;
  }

  estimateRepairCost(vehicle: Vehicle, toolDiscount = 0): number {
    const defs = CATEGORY_COMPONENTS[vehicle.category];
    const catMult = CATEGORY_COST_MULTIPLIER[vehicle.category];
    const discountMult = Math.max(0, 1 - toolDiscount);
    let total = 0;

    for (const def of defs) {
      const val = vehicle.cond[def.key] ?? 50;
      if (val >= 95) continue;
      const spec = REPAIR_SPECS[def.key];
      const stepsNeeded =
        def.key === 'paint' || def.key === 'clean'
          ? 1
          : Math.ceil((100 - val) / spec.gain);
      const laborPerStep =
        Math.round((spec.laborCost * catMult * discountMult) / 50_000) * 50_000;
      const partPerStep =
        Math.round((spec.emergencyPartCost * catMult) / 50_000) * 50_000;
      total += stepsNeeded * (laborPerStep + partPerStep);
    }

    return total;
  }
}
