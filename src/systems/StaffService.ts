import type { EventBus } from '@/core/EventBus';
import type { GameStore } from '@/core/GameStore';
import type { BusinessLevelId } from '@/core/Types';
import type { EconomyService } from '@/economy/EconomyService';

export interface StaffProfile {
  id: 'staff_mechanic' | 'staff_sales';
  name: string;
  role: string;
  unlockLevel: BusinessLevelId;
  hireCost: number;
  desc: string;
}

export const STAFF_ROLES: readonly StaffProfile[] = [
  {
    id: 'staff_mechanic',
    name: 'Mekanik Senior (Mas Eko)',
    role: 'Mekanik Bengkel',
    unlockLevel: 3,
    hireCost: 22_000_000,
    desc: 'Bekerja langsung di Bengkel Anda dan memangkas biaya jasa reparasi tambahan 12%.',
  },
  {
    id: 'staff_sales',
    name: 'Sales Showroom (Mbak Tari)',
    role: 'Sales Eksekutif',
    unlockLevel: 3,
    hireCost: 24_000_000,
    desc: 'Menyambut pembeli di Showroom (+15% peluang tawaran & +5% plafon harga pembeli).',
  },
];

/**
 * Manages hiring and passive bonuses of NPC staff unlocked at Business Level 3+.
 */
export class StaffService {
  private readonly store: GameStore;
  private readonly economy: EconomyService;
  private readonly bus: EventBus;

  constructor(store: GameStore, economy: EconomyService, bus: EventBus) {
    this.store = store;
    this.economy = economy;
    this.bus = bus;
  }

  hasStaff(staffId: StaffProfile['id']): boolean {
    return this.store.getState().staff.includes(staffId);
  }

  getMechanicLaborDiscount(): number {
    return this.hasStaff('staff_mechanic') ? 0.12 : 0;
  }

  getSalesOfferBonus(): { chanceBoost: number; willingnessBoost: number } {
    return this.hasStaff('staff_sales')
      ? { chanceBoost: 0.15, willingnessBoost: 0.05 }
      : { chanceBoost: 0, willingnessBoost: 0 };
  }

  hireStaff(staffId: StaffProfile['id']): boolean {
    const profile = STAFF_ROLES.find((s) => s.id === staffId);
    if (!profile) return false;

    const state = this.store.getState();
    if (state.staff.includes(staffId)) return false;

    if (state.businessLevel < profile.unlockLevel) {
      this.bus.emit('toast:show', {
        message: `${profile.name} baru bisa direkrut pada Level Bisnis ${profile.unlockLevel}!`,
        level: 'error',
      });
      return false;
    }

    if (
      !this.economy.spend(
        profile.hireCost,
        `Rekrut Karyawan: ${profile.name}`,
        'upgrade',
      )
    ) {
      return false;
    }

    this.store.update((draft) => {
      draft.staff.push(staffId);
    }, 'staff:hired');

    this.bus.emit('toast:show', {
      message: `${profile.name} resmi bergabung di tim Anda!`,
      level: 'success',
    });
    return true;
  }
}
