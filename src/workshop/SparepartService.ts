import type { EventBus } from '@/core/EventBus';
import type { GameStore } from '@/core/GameStore';
import { SPAREPARTS_CATALOG, TOOL_UPGRADES } from '@/data/spareparts.config';
import type { EconomyService } from '@/economy/EconomyService';
import type { StaffService } from '@/systems/StaffService';

/**
 * Manages sparepart stock purchases and permanent workshop tool upgrades.
 */
export class SparepartService {
  private readonly store: GameStore;
  private readonly economy: EconomyService;
  private readonly staff: StaffService;
  private readonly bus: EventBus;

  constructor(
    store: GameStore,
    economy: EconomyService,
    staff: StaffService,
    bus: EventBus,
  ) {
    this.store = store;
    this.economy = economy;
    this.staff = staff;
    this.bus = bus;
  }

  getStock(partId: string): number {
    return this.store.getState().spareparts[partId] ?? 0;
  }

  getPriceMultiplier(): number {
    const marketMultiplier =
      this.store.getState().dailyEvent.effect === 'parts_discount' ? 0.85 : 1.0;
    return marketMultiplier * (1 - this.staff.getStockDiscount());
  }

  getEffectivePartPrice(basePrice: number): number {
    return Math.round((basePrice * this.getPriceMultiplier()) / 50_000) * 50_000;
  }

  getToolDiscount(): number {
    const tools = this.store.getState().tools;
    let best = 0;
    for (const toolId of tools) {
      const cfg = TOOL_UPGRADES.find((t) => t.id === toolId);
      if (cfg && cfg.discount > best) {
        best = cfg.discount;
      }
    }
    return best;
  }

  buySparepart(partId: string, qty = 1): boolean {
    if (!Number.isInteger(qty) || qty <= 0) return false;
    const part = SPAREPARTS_CATALOG.find((p) => p.id === partId);
    if (!part) return false;

    const totalCost = this.getEffectivePartPrice(part.price) * qty;
    if (
      !this.economy.spend(totalCost, `Beli ${qty}x ${part.name}`, 'parts')
    ) {
      return false;
    }

    this.store.update((draft) => {
      draft.spareparts[partId] = (draft.spareparts[partId] ?? 0) + qty;
    }, 'parts:buy');

    this.bus.emit('toast:show', {
      message: `Membeli ${qty}x ${part.name}!`,
      level: 'success',
    });
    return true;
  }

  buyTool(toolId: string): boolean {
    const tool = TOOL_UPGRADES.find((t) => t.id === toolId);
    if (!tool) return false;
    if (this.store.getState().tools.includes(toolId)) return false;

    if (
      !this.economy.spend(tool.price, `Upgrade Alat: ${tool.name}`, 'upgrade')
    ) {
      return false;
    }

    this.store.update((draft) => {
      draft.tools.push(toolId);
    }, 'parts:buy_tool');

    this.bus.emit('toast:show', {
      message: `Alat bengkel terbuka: ${tool.name}!`,
      level: 'success',
    });
    return true;
  }
}
