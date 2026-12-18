import type { EventBus } from '@/core/EventBus';
import type { GameStore } from '@/core/GameStore';
import type { BusinessLevelId, StaffId, StaffProgress } from '@/core/Types';
import type { EconomyService } from '@/economy/EconomyService';
import { clamp } from '@/utils/format';

export interface StaffProfile {
  id: StaffId;
  name: string;
  role: string;
  unlockLevel: BusinessLevelId;
  hireCost: number;
  dailyWage: number;
  desc: string;
}

export const STAFF_ROLES: readonly StaffProfile[] = [
  {
    id: 'staff_mechanic',
    name: 'Mekanik Senior (Mas Eko)',
    role: 'Mekanik Bengkel',
    unlockLevel: 1,
    hireCost: 22_000_000,
    dailyWage: 250_000,
    desc: 'Diskon jasa reparasi awal 12%; morale, pengalaman, dan pelatihan memengaruhi hasil.'
  },
  {
    id: 'staff_sales',
    name: 'Sales Showroom (Mbak Tari)',
    role: 'Sales Eksekutif',
    unlockLevel: 1,
    hireCost: 24_000_000,
    dailyWage: 270_000,
    desc: 'Bonus awal: peluang tawaran 15% dan plafon harga 5%; efektivitas mengikuti morale dan pelatihan.'
  },
  {
    id: 'staff_detailer',
    name: 'Detailer Kendaraan',
    role: 'Perawatan & Detailing',
    unlockLevel: 1,
    hireCost: 15_000_000,
    dailyWage: 130_000,
    desc: 'Diskon jasa cuci dan detailing awal 18%; morale, pengalaman, dan pelatihan memengaruhi hasil.'
  },
  {
    id: 'staff_accountant',
    name: 'Akuntan Operasional',
    role: 'Keuangan',
    unlockLevel: 2,
    hireCost: 28_000_000,
    dailyWage: 220_000,
    desc: 'Diskon payroll awal 8%; morale, pengalaman, dan pelatihan memengaruhi penghematan.'
  },
  {
    id: 'staff_stock_manager',
    name: 'Manajer Stok',
    role: 'Persediaan Sparepart',
    unlockLevel: 2,
    hireCost: 20_000_000,
    dailyWage: 160_000,
    desc: 'Diskon sparepart awal 8%, termasuk pembelian darurat; efektivitas mengikuti morale dan pelatihan.'
  },
  {
    id: 'staff_driver',
    name: 'Pengemudi Showroom',
    role: 'Pengantaran Kendaraan',
    unlockLevel: 2,
    hireCost: 26_000_000,
    dailyWage: 180_000,
    desc: 'Layanan pengantaran menambah peluang tawaran awal 4%; efektivitas mengikuti morale dan pelatihan.'
  },
  {
    id: 'staff_photographer',
    name: 'Fotografer Kendaraan',
    role: 'Konten Showroom',
    unlockLevel: 2,
    hireCost: 18_000_000,
    dailyWage: 140_000,
    desc: 'Foto kendaraan menaikkan plafon harga pembeli awal 3%; efektivitas mengikuti morale dan pelatihan.'
  },
  {
    id: 'staff_security',
    name: 'Petugas Keamanan',
    role: 'Keamanan Showroom',
    unlockLevel: 3,
    hireCost: 22_000_000,
    dailyWage: 160_000,
    desc: 'Keamanan pengunjung menaikkan plafon harga pembeli awal 2%; efektivitas mengikuti morale dan pelatihan.'
  },
];

export const TEAM_LOUNGE_COST = 22_000_000;
export const MAX_TRAINING_LEVEL = 3;

/** Manages staff hiring, work progression, training, and passive effects. */
export class StaffService {
  private readonly store: GameStore;
  private readonly economy: EconomyService;
  private readonly bus: EventBus;

  constructor(store: GameStore, economy: EconomyService, bus: EventBus) {
    this.store = store;
    this.economy = economy;
    this.bus = bus;
  }

  hasStaff(staffId: StaffId): boolean {
    return this.store.getState().staff.includes(staffId);
  }

  getProgress(staffId: StaffId): StaffProgress {
    return this.store.getState().staffProgress[staffId] ?? {
      experience: 0,
      morale: 100,
      trainingLevel: 0,
    };
  }

  getEffectiveness(staffId: StaffId): number {
    if (!this.hasStaff(staffId)) return 0;
    const progress = this.getProgress(staffId);
    return clamp(
      0.8 + progress.morale * 0.002 + progress.experience * 0.001 + progress.trainingLevel * 0.05,
      0.8,
      1.2,
    );
  }

  getMechanicLaborDiscount(): number {
    return Math.min(0.16, 0.12 * this.getEffectiveness('staff_mechanic'));
  }

  getDetailingLaborDiscount(): number {
    return Math.min(0.22, 0.18 * this.getEffectiveness('staff_detailer'));
  }

  getStockDiscount(): number {
    return 0.08 * this.getEffectiveness('staff_stock_manager');
  }

  getSalesOfferBonus(): { chanceBoost: number; willingnessBoost: number } {
    const effectiveness = this.getEffectiveness('staff_sales');
    return {
      chanceBoost: 0.15 * effectiveness,
      willingnessBoost: 0.05 * effectiveness,
    };
  }

  getOfferChanceBonus(): number {
    return (
      this.getSalesOfferBonus().chanceBoost +
      0.04 * this.getEffectiveness('staff_driver')
    );
  }

  getOfferWillingnessBonus(): number {
    return (
      this.getSalesOfferBonus().willingnessBoost +
      0.03 * this.getEffectiveness('staff_photographer') +
      0.02 * this.getEffectiveness('staff_security')
    );
  }

  getDailyPayroll(): number {
    const gross = STAFF_ROLES.reduce(
      (total, profile) => total + (this.hasStaff(profile.id) ? profile.dailyWage : 0),
      0,
    );
    const accountantDiscount =
      0.08 * this.getEffectiveness('staff_accountant');
    return Math.round((gross * (1 - accountantDiscount)) / 10_000) * 10_000;
  }

  getTrainingCost(staffId: StaffId): number | null {
    if (!this.hasStaff(staffId)) return null;
    const level = this.getProgress(staffId).trainingLevel;
    return level >= MAX_TRAINING_LEVEL ? null : 1_500_000 * (level + 1);
  }

  hireStaff(staffId: StaffId): boolean {
    const profile = STAFF_ROLES.find((s) => s.id === staffId);
    if (!profile) return false;

    const state = this.store.getState();
    const isFree = state.gameMode === 'free';
    if (state.staff.includes(staffId) || (!isFree && state.businessLevel < profile.unlockLevel)) {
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
      draft.staffProgress[staffId] = {
        experience: 0,
        morale: 100,
        trainingLevel: 0,
      };
    }, 'staff:hired');
    this.bus.emit('toast:show', {
      message: `${profile.name} resmi bergabung di tim Anda!`,
      level: 'success',
    });
    return true;
  }

  recordWork(staffId: StaffId): void {
    if (!this.hasStaff(staffId)) return;
    this.store.update((draft) => {
      const progress = draft.staffProgress[staffId] ?? {
        experience: 0,
        morale: 100,
        trainingLevel: 0,
      };
      progress.experience = clamp(progress.experience + 1, 0, 100);
      draft.staffProgress[staffId] = progress;
    }, 'staff:work_completed');
  }

  trainStaff(staffId: StaffId): boolean {
    const cost = this.getTrainingCost(staffId);
    if (cost === null) return false;
    const profile = STAFF_ROLES.find((s) => s.id === staffId);
    if (!profile) return false;
    if (!this.economy.spend(cost, `Pelatihan: ${profile.name}`, 'upgrade')) {
      return false;
    }
    this.store.update((draft) => {
      const progress = draft.staffProgress[staffId] ?? {
        experience: 0,
        morale: 100,
        trainingLevel: 0,
      };
      progress.trainingLevel = Math.min(MAX_TRAINING_LEVEL, progress.trainingLevel + 1);
      draft.staffProgress[staffId] = progress;
    }, 'staff:trained');
    this.bus.emit('toast:show', {
      message: `${profile.name} menyelesaikan pelatihan tingkat ${this.getProgress(staffId).trainingLevel}.`,
      level: 'success',
    });
    return true;
  }

  buyTeamLounge(): boolean {
    if (this.store.getState().upgrades.includes('team_lounge')) return false;
    if (!this.economy.spend(TEAM_LOUNGE_COST, 'Fasilitas Istirahat Tim', 'upgrade')) {
      return false;
    }
    this.store.update((draft) => {
      draft.upgrades.push('team_lounge');
    }, 'staff:team_lounge');
    this.bus.emit('toast:show', {
      message: 'Ruang istirahat tim siap digunakan; morale karyawan tidak turun selama gaji terbayar.',
      level: 'success',
    });
    return true;
  }

  processWorkDay(): { wages: number; paid: boolean; staffCount: number } {
    const activeStaff = STAFF_ROLES.filter((profile) => this.hasStaff(profile.id));
    if (activeStaff.length === 0) return { wages: 0, paid: true, staffCount: 0 };

    const wages = this.getDailyPayroll();
    const paid = this.economy.spend(
      wages,
      `Gaji Karyawan (${activeStaff.length} orang)`,
      'expense',
    );
    const hasLounge = this.store.getState().upgrades.includes('team_lounge');
    const detailerTarget = paid && this.hasStaff('staff_detailer')
      ? this.store.getState().vehicles
          .filter((vehicle) => vehicle.location === 'showroom' && vehicle.cond.clean < 100)
          .sort((a, b) => a.cond.clean - b.cond.clean)[0]
      : undefined;

    this.store.update((draft) => {
      for (const profile of activeStaff) {
        const progress = draft.staffProgress[profile.id] ?? {
          experience: 0,
          morale: 100,
          trainingLevel: 0,
        };
        progress.experience = clamp(progress.experience + (paid ? 1 : 0), 0, 100);
        progress.morale = clamp(
          progress.morale + (paid ? (hasLounge ? 3 : -2) : -10),
          0,
          100,
        );
        draft.staffProgress[profile.id] = progress;
      }
      if (detailerTarget) {
        const vehicle = draft.vehicles.find((item) => item.id === detailerTarget.id);
        if (vehicle) vehicle.cond.clean = clamp(vehicle.cond.clean + 4, 0, 100);
      }
    }, 'staff:work_day');

    if (detailerTarget) {
      this.bus.emit('toast:show', {
        message: `Detailer membersihkan ${detailerTarget.name} sebelum showroom buka.`,
        level: 'info',
      });
    }
    if (!paid) {
      this.bus.emit('toast:show', {
        message: 'Gaji tim belum terbayar; morale turun dan pengalaman kerja tertunda.',
        level: 'error',
      });
    }
    return { wages: paid ? wages : 0, paid, staffCount: activeStaff.length };
  }
}
