import type { EventBus } from '@/core/EventBus';
import type { GameStore } from '@/core/GameStore';
import type { BusinessLevelConfig } from '@/data/progression.config';
import type { BusinessLevelId } from '@/core/Types';
import { BUSINESS_LEVELS, BUSINESS_UPGRADES } from '@/data/progression.config';
import type { EconomyService } from '@/economy/EconomyService';

/**
 * Manages business level progression (Level 1-5) and permanent business expansions.
 */
export class ProgressionService {
  private readonly store: GameStore;
  private readonly economy: EconomyService;
  private readonly bus: EventBus;

  constructor(store: GameStore, economy: EconomyService, bus: EventBus) {
    this.store = store;
    this.economy = economy;
    this.bus = bus;
  }

  isFreeMode(): boolean {
    return this.store.getState().gameMode === 'free';
  }

  getEffectiveCatalogLevel(): BusinessLevelId {
    return this.isFreeMode() ? 5 : this.store.getState().businessLevel;
  }

  getCurrentLevelConfig(): BusinessLevelConfig {
    if (this.isFreeMode()) {
      return BUSINESS_LEVELS[BUSINESS_LEVELS.length - 1]!;
    }
    const level = this.store.getState().businessLevel;
    const found = BUSINESS_LEVELS.find((l) => l.level === level);
    return found ?? BUSINESS_LEVELS[0]!;
  }

  getNextLevelConfig(): BusinessLevelConfig | null {
    if (this.isFreeMode()) return null;
    const level = this.store.getState().businessLevel;
    return BUSINESS_LEVELS.find((l) => l.level === level + 1) ?? null;
  }

  getUnlockedCategories() {
    return this.getCurrentLevelConfig().unlockedCategories;
  }

  evaluateLevelUp(): BusinessLevelConfig | null {
    if (this.isFreeMode()) return null;
    const state = this.store.getState();
    let targetConfig: BusinessLevelConfig | null = null;

    for (const cfg of BUSINESS_LEVELS) {
      if (
        cfg.level > state.businessLevel &&
        state.vehiclesSold >= cfg.minVehiclesSold &&
        state.reputation >= cfg.minReputation &&
        state.totalProfit >= cfg.minTotalProfit
      ) {
        targetConfig = cfg;
      }
    }

    if (!targetConfig) return null;

    this.store.update((draft) => {
      draft.businessLevel = targetConfig.level;
    }, 'progression:levelup');

    this.bus.emit('toast:show', {
      message: `Naik ke Level ${targetConfig.level}: ${targetConfig.title}!`,
      level: 'success',
    });

    return targetConfig;
  }

  buyBusinessUpgrade(upgradeId: string): boolean {
    const upg = BUSINESS_UPGRADES.find((u) => u.id === upgradeId);
    if (!upg) return false;

    const state = this.store.getState();
    if (state.upgrades.includes(upgradeId)) return false;

    if (!this.isFreeMode() && upg.requiredLevel && state.businessLevel < upg.requiredLevel) {
      this.bus.emit('toast:show', {
        message: `Ekspansi ${upg.name} baru terbuka di Bisnis Level ${upg.requiredLevel}.`,
        level: 'error',
      });
      return false;
    }

    if (upg.req && !state.upgrades.includes(upg.req)) {
      this.bus.emit('toast:show', {
        message: 'Beli ekspansi tahap sebelumnya terlebih dahulu.',
        level: 'error',
      });
      return false;
    }

    if (!this.economy.spend(upg.price, `Ekspansi Bisnis: ${upg.name}`, 'upgrade')) {
      return false;
    }

    this.store.update((draft) => {
      draft.upgrades.push(upgradeId);
      draft.reputation = Math.min(5, +(draft.reputation + 0.25).toFixed(2));
    }, 'progression:upgrade');

    this.bus.emit('toast:show', {
      message: `Ekspansi berhasil: ${upg.name}!`,
      level: 'success',
    });

    this.evaluateLevelUp();
    return true;
  }
}
