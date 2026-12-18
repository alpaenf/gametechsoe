import type { EventBus } from '@/core/EventBus';
import type { GameStore } from '@/core/GameStore';
import type { Vehicle } from '@/core/Types';
import { BUSINESS_UPGRADES } from '@/data/progression.config';
import { calcMarketValue } from '@/economy/ValuationService';
import type { ProgressionService } from '@/systems/ProgressionService';
import { clamp } from '@/utils/format';

/**
 * Controls garage/showroom slot capacities and vehicle movement between locations.
 */
export class InventoryService {
  private readonly store: GameStore;
  private readonly progression: ProgressionService;
  private readonly bus: EventBus;

  constructor(
    store: GameStore,
    progression: ProgressionService,
    bus: EventBus,
  ) {
    this.store = store;
    this.progression = progression;
    this.bus = bus;
  }

  getGarageCap(): number {
    const base = this.progression.getCurrentLevelConfig().baseGarageCap;
    const state = this.store.getState();
    let bonus = 0;
    for (const id of state.upgrades) {
      const cfg = BUSINESS_UPGRADES.find((u) => u.id === id && u.effect === 'garageCap');
      if (cfg) bonus += cfg.value;
    }
    return clamp(base + bonus, 1, 15);
  }

  getShowroomCap(): number {
    const base = this.progression.getCurrentLevelConfig().baseShowroomCap;
    const state = this.store.getState();
    let mainBonus = 0;
    let branchBonus = 0;
    for (const id of state.upgrades) {
      const cfg = BUSINESS_UPGRADES.find((u) => u.id === id && u.effect === 'showroomCap');
      if (!cfg) continue;
      if (id.startsWith('dealer_')) {
        branchBonus += cfg.value;
      } else {
        mainBonus += cfg.value;
      }
    }
    return clamp(base + mainBonus, 1, 6) + branchBonus;
  }

  hasGarageSpace(): boolean {
    return this.store.getState().vehicles.length < this.getGarageCap();
  }

  getShowroomVehicles(): Vehicle[] {
    return this.store
      .getState()
      .vehicles.filter((v) => v.location === 'showroom');
  }

  getWorkshopVehicles(): Vehicle[] {
    return this.store
      .getState()
      .vehicles.filter((v) => v.location === 'workshop');
  }

  moveVehicleLocation(vehicleId: string, dest: 'workshop' | 'showroom'): boolean {
    const state = this.store.getState();
    const target = state.vehicles.find((v) => v.id === vehicleId);
    if (!target) return false;

    if (dest === 'showroom') {
      const currentShowroomCount = this.getShowroomVehicles().length;
      if (target.location !== 'showroom' && currentShowroomCount >= this.getShowroomCap()) {
        this.bus.emit('toast:show', {
          message: `Showroom penuh (maks ${this.getShowroomCap()} unit). Perluas showroom terlebih dahulu!`,
          level: 'error',
        });
        return false;
      }

      this.store.update((draft) => {
        const v = draft.vehicles.find((x) => x.id === vehicleId);
        if (!v) return;
        v.location = 'showroom';
        v.workshopZone = undefined;
        v.listed = true;
        v.askingPrice =
          Math.round((calcMarketValue(v) * 1.1) / 500_000) * 500_000;
      }, 'inventory:to_showroom');

      this.bus.emit('toast:show', {
        message: `${target.name} dipajang di Showroom dan siap dijual!`,
        level: 'success',
      });
      return true;
    }

    this.store.update((draft) => {
      const v = draft.vehicles.find((x) => x.id === vehicleId);
      if (!v) return;
      v.location = 'workshop';
      v.workshopZone = 'terrace';
      v.listed = false;
      draft.offers = draft.offers.filter((o) => o.vehicleId !== v.id);
    }, 'inventory:to_workshop');

    this.bus.emit('toast:show', {
      message: `${target.name} dikembalikan ke Bengkel.`,
      level: 'info',
    });
    return true;
  }
}
