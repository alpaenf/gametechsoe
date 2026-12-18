import type { GameStore } from '@/core/GameStore';
import type { ComponentKey, StaffId, Vehicle } from '@/core/Types';
import { SPAREPARTS_CATALOG } from '@/data/spareparts.config';
import { CATEGORY_COMPONENTS } from '@/data/vehicles.config';
import type { EconomyService } from '@/economy/EconomyService';
import { calcMarketValue, calcOverallCondition } from '@/economy/ValuationService';
import type { InventoryService } from '@/inventory/InventoryService';
import type { ShowroomService } from '@/showroom/ShowroomService';
import { clamp, formatIDR } from '@/utils/format';
import type { SparepartService } from '@/workshop/SparepartService';
import type { WorkshopService } from '@/workshop/WorkshopService';
import { STAFF_ROLES, type StaffService } from './StaffService';

const FOUNDATIONAL_ORDER: readonly ComponentKey[] = [
  'engine',
  'transmission',
  'brakes',
  'chassis',
  'hydraulic',
  'chain',
  'tires',
  'electrical',
  'body',
  'interior',
  'paint',
  'clean',
];

const DETAILER_ORDER: readonly ComponentKey[] = ['clean', 'paint', 'interior'];

export interface StaffProposal {
  staffId: StaffId;
  staffName: string;
  staffRole: string;
  speechMessage: string;
  proposalTitle: string;
  proposalDetail: string;
  cost: number;
  canAfford: boolean;
  hasAction: boolean;
  acceptLabel: string;
  declineLabel: string;
  canSkipNext: boolean;
  vehicleId?: string;
  componentKey?: ComponentKey;
  partId?: string;
  actionKind:
    | 'repair_component'
    | 'buy_part'
    | 'move_to_showroom'
    | 'generate_buyer'
    | 'repay_loan'
    | 'draw_loan'
    | 'promo_photo'
    | 'promo_delivery'
    | 'security_patrol'
    | 'none';
}

/**
 * Generates realistic, budget-conscious operational proposals ("Ya / Tidak") for every
 * hired staff member, prioritizing foundational mechanical repairs first for Mechanics.
 */
export class StaffAdvisorService {
  private readonly store: GameStore;
  private readonly economy: EconomyService;
  private readonly inventory: InventoryService;
  private readonly workshop: WorkshopService;
  private readonly spareparts: SparepartService;
  private readonly showroom: ShowroomService;
  private readonly staff: StaffService;

  constructor(
    store: GameStore,
    economy: EconomyService,
    inventory: InventoryService,
    workshop: WorkshopService,
    spareparts: SparepartService,
    showroom: ShowroomService,
    staff: StaffService,
  ) {
    this.store = store;
    this.economy = economy;
    this.inventory = inventory;
    this.workshop = workshop;
    this.spareparts = spareparts;
    this.showroom = showroom;
    this.staff = staff;
  }

  /**
   * Returns the single most foundational component on a vehicle that still needs repair,
   * prioritizing critical mechanical/safety systems before cosmetic paint/clean.
   */
  getFoundationalPriorityComponent(vehicle: Vehicle): {
    key: ComponentKey;
    label: string;
    currentVal: number;
  } | null {
    const defs = CATEGORY_COMPONENTS[vehicle.category];
    const sortedDefs = [...defs].sort(
      (a, b) => FOUNDATIONAL_ORDER.indexOf(a.key) - FOUNDATIONAL_ORDER.indexOf(b.key),
    );

    // First pass: critical < 75% foundational item
    for (const def of sortedDefs) {
      const val = vehicle.cond[def.key] ?? 50;
      if (val < 75) {
        return { key: def.key, label: def.label, currentVal: val };
      }
    }
    // Second pass: any component < 95%
    for (const def of sortedDefs) {
      const val = vehicle.cond[def.key] ?? 50;
      if (val < 95) {
        return { key: def.key, label: def.label, currentVal: val };
      }
    }
    return null;
  }

  buildProposal(staffId: StaffId, skipIndex = 0): StaffProposal {
    const state = this.store.getState();
    const role = STAFF_ROLES.find((r) => r.id === staffId) ?? STAFF_ROLES[0]!;
    const base = {
      staffId,
      staffName: role.name,
      staffRole: role.role,
    };

    if (staffId === 'staff_mechanic' || staffId === 'staff_detailer') {
      const isDetailer = staffId === 'staff_detailer';
      const priorityList = isDetailer ? DETAILER_ORDER : FOUNDATIONAL_ORDER;
      const units = [
        ...state.vehicles.filter((v) => v.location === 'workshop'),
        ...state.vehicles.filter((v) => v.location === 'showroom'),
      ];

      const candidates: Array<{
        v: Vehicle;
        key: ComponentKey;
        label: string;
        val: number;
        cost: number;
      }> = [];

      for (const v of units) {
        const defs = CATEGORY_COMPONENTS[v.category];
        const ordered = defs
          .filter((d) => (!isDetailer ? true : DETAILER_ORDER.includes(d.key)))
          .sort(
            (a, b) =>
              priorityList.indexOf(a.key) - priorityList.indexOf(b.key),
          );

        for (const d of ordered) {
          const val = v.cond[d.key] ?? 50;
          if (val >= 95 && d.key !== 'paint') continue;
          if (d.key === 'paint' && val >= 95) continue;
          const q = this.workshop.getRepairQuote(v, d.key);
          candidates.push({ v, key: d.key, label: q.label, val, cost: q.totalCost });
        }
      }

      if (candidates.length === 0) {
        return {
          ...base,
          speechMessage: isDetailer
            ? 'Semua unit di Bengkel dan Showroom sudah kinclong terawat, Bos!'
            : 'Semua komponen mendasar kendaraan di Bengkel sudah beres, Bos!',
          proposalTitle: 'Belum Ada Perbaikan Mendesak',
          proposalDetail: 'Beli unit baru di Pasar Mobil atau Lapak Rongsok untuk direstorasi.',
          cost: 0,
          canAfford: true,
          hasAction: false,
          acceptLabel: 'Oke, Siap',
          declineLabel: 'Tutup',
          canSkipNext: false,
          actionKind: 'none',
        };
      }

      const picked = candidates[skipIndex % candidates.length]!;
      const q = this.workshop.getRepairQuote(picked.v, picked.key);
      const canAfford = state.balance >= q.totalCost;
      const compTierNote =
        picked.val < 65
          ? 'mendasar & krusial sebelum dijual'
          : 'perlu penyempurnaan agar harga naik';

      return {
        ...base,
        speechMessage: isDetailer
          ? `Bos, untuk ${picked.v.name}, saran saya bereskan ${q.label} (kondisi ${picked.val}%) biaya ${formatIDR(q.totalCost)}. Lanjut?`
          : `Bos, untuk ${picked.v.name}, hal paling mendasar yang wajib diperbaiki dulu adalah ${q.label} (baru ${picked.val}%). Biayanya ${formatIDR(q.totalCost)}. Mau saya kerjakan?`,
        proposalTitle: `Saran ${isDetailer ? 'Detailing' : 'Mekanik'}: ${q.label} · ${picked.v.name}`,
        proposalDetail: `Kondisi saat ini ${picked.val}% (${compTierNote}). ${q.hasPartInStock ? `Memakai 1x ${q.partName} dari stok Anda.` : `Beli part darurat + jasa ${formatIDR(q.totalCost)}.`}`,
        cost: q.totalCost,
        canAfford,
        hasAction: true,
        acceptLabel: canAfford ? `Ya, Kerjakan (${formatIDR(q.totalCost)})` : 'Saldo Tidak Cukup',
        declineLabel: candidates.length > 1 ? 'Tidak, Cek Saran Lain' : 'Tidak, Hemat Budget',
        canSkipNext: candidates.length > 1,
        vehicleId: picked.v.id,
        componentKey: picked.key,
        actionKind: 'repair_component',
      };
    }

    if (staffId === 'staff_stock_manager') {
      const lowParts = [...SPAREPARTS_CATALOG].sort(
        (a, b) => this.spareparts.getStock(a.id) - this.spareparts.getStock(b.id),
      );
      const picked = lowParts[skipIndex % lowParts.length]!;
      const qty = this.spareparts.getStock(picked.id);
      const price = this.spareparts.getEffectivePartPrice(picked.price);
      const canAfford = state.balance >= price;

      return {
        ...base,
        speechMessage: `Bos, stok ${picked.name} tinggal ${qty} unit. Harga stok dengan diskon saya ${formatIDR(price)}. Mau tambah 1 stok sekarang?`,
        proposalTitle: `Saran Pengadaan Stok: ${picked.name}`,
        proposalDetail: `Sisa stok saat ini: ${qty} unit. Membeli dari gudang lebih hemat daripada part darurat di bengkel.`,
        cost: price,
        canAfford,
        hasAction: true,
        acceptLabel: canAfford ? `Ya, Beli 1 (${formatIDR(price)})` : 'Saldo Tidak Cukup',
        declineLabel: 'Tidak, Tahan Budget',
        canSkipNext: lowParts.length > 1,
        partId: picked.id,
        actionKind: 'buy_part',
      };
    }

    if (staffId === 'staff_sales') {
      const wsReady = state.vehicles
        .filter((v) => v.location === 'workshop')
        .sort(
          (a, b) =>
            calcOverallCondition(b.cond, b.category) -
            calcOverallCondition(a.cond, a.category),
        );
      const srUnits = state.vehicles.filter((v) => v.location === 'showroom');

      if (wsReady.length > 0 && srUnits.length < this.inventory.getShowroomCap() && skipIndex % 2 === 0) {
        const unit = wsReady[0]!;
        const ov = calcOverallCondition(unit.cond, unit.category);
        return {
          ...base,
          speechMessage: `Bos, ${unit.name} di Bengkel kondisinya sudah ${ov}%. Mau saya pajang ke Showroom sekarang agar pembeli mulai menawar?`,
          proposalTitle: `Saran Pajangan Showroom: ${unit.name}`,
          proposalDetail: `Estimasi nilai pasar saat ini ${formatIDR(calcMarketValue(unit))}. Memindahkannya ke Showroom bebas biaya.`,
          cost: 0,
          canAfford: true,
          hasAction: true,
          acceptLabel: 'Ya, Pajang di Showroom',
          declineLabel: 'Tidak, Lanjut Restorasi Dulu',
          canSkipNext: srUnits.length > 0,
          vehicleId: unit.id,
          actionKind: 'move_to_showroom',
        };
      }

      if (srUnits.length > 0) {
        const target = srUnits[skipIndex % srUnits.length]!;
        const fee = 350_000;
        const canAfford = state.balance >= fee;
        return {
          ...base,
          speechMessage: `Bos, ${target.name} belum dapat tawaran maksimal. Mau saya hubungi database pembeli prospektif (${formatIDR(fee)} biaya promosi)?`,
          proposalTitle: `Tarik Pembeli Prospek: ${target.name}`,
          proposalDetail: `Sales menghubungi klien aktif sesuai kategori unit untuk membuka penawaran langsung di Showroom.`,
          cost: fee,
          canAfford,
          hasAction: true,
          acceptLabel: canAfford ? `Ya, Hubungi Pembeli (${formatIDR(fee)})` : 'Saldo Kurang',
          declineLabel: 'Tidak, Tunggu Pembeli Datang',
          canSkipNext: srUnits.length > 1,
          vehicleId: target.id,
          actionKind: 'generate_buyer',
        };
      }

      return {
        ...base,
        speechMessage: 'Showroom sedang kosong, Bos! Cari mobil di Pasar atau Rongsok dulu agar bisa saya tawarkan ke klien.',
        proposalTitle: 'Menunggu Unit Siap Jual',
        proposalDetail: 'Belum ada unit di Bengkel maupun Showroom untuk dipromosikan.',
        cost: 0,
        canAfford: true,
        hasAction: false,
        acceptLabel: 'Siap',
        declineLabel: 'Tutup',
        canSkipNext: false,
        actionKind: 'none',
      };
    }

    if (staffId === 'staff_accountant') {
      if (state.loanDebt > 0) {
        const repay = Math.min(state.loanDebt, 5_000_000);
        const canAfford = state.balance >= repay;
        return {
          ...base,
          speechMessage: `Bos, kita masih punya utang modal ${formatIDR(state.loanDebt)}. Saran saya cicil ${formatIDR(repay)} supaya kas tetap sehat. Setuju?`,
          proposalTitle: 'Saran Akuntan: Cicil Pinjaman Bank',
          proposalDetail: `Saldo kas saat ini ${formatIDR(state.balance)}. Membayar cicilan mengurangi beban tagihan harian.`,
          cost: repay,
          canAfford,
          hasAction: true,
          acceptLabel: canAfford ? `Ya, Bayar ${formatIDR(repay)}` : 'Kas Belum Cukup',
          declineLabel: 'Tidak, Simpan Kas Dulu',
          canSkipNext: false,
          actionKind: 'repay_loan',
        };
      }
      if (state.balance < 15_000_000) {
        return {
          ...base,
          speechMessage: 'Kas operasional menipis di bawah Rp15 Jt, Bos. Mau cairkan modal kerja darurat Rp5 Jt agar bengkel tidak macet?',
          proposalTitle: 'Saran Akuntan: Tambah Modal Kerja',
          proposalDetail: `Pinjaman Rp5.000.000 membantu kelancaran pembelian part/unit murah.`,
          cost: 0,
          canAfford: true,
          hasAction: true,
          acceptLabel: 'Ya, Cairkan Rp5 Jt',
          declineLabel: 'Tidak, Pakai Kas yang Ada',
          canSkipNext: false,
          actionKind: 'draw_loan',
        };
      }
      return {
        ...base,
        speechMessage: `Arus kas lancar, Bos! Saldo ${formatIDR(state.balance)}, gaji tim ${formatIDR(this.staff.getDailyPayroll())}/hari aman terkendali.`,
        proposalTitle: 'Laporan Keuangan Sehat',
        proposalDetail: 'Tidak ada tagihan kritis atau utang tertunggak.',
        cost: 0,
        canAfford: true,
        hasAction: false,
        acceptLabel: 'Bagus, Lanjutkan',
        declineLabel: 'Tutup',
        canSkipNext: false,
        actionKind: 'none',
      };
    }

    if (staffId === 'staff_photographer') {
      const sr = state.vehicles.filter((v) => v.location === 'showroom');
      if (sr.length === 0) {
        return {
          ...base,
          speechMessage: 'Pajang dulu unit yang bersih ke Showroom, nanti langsung saya foto studio biar cepat laku, Bos!',
          proposalTitle: 'Belum Ada Unit di Showroom',
          proposalDetail: 'Kamera siap memotret unit Showroom begitu slot terisi.',
          cost: 0,
          canAfford: true,
          hasAction: false,
          acceptLabel: 'Oke',
          declineLabel: 'Tutup',
          canSkipNext: false,
          actionKind: 'none',
        };
      }
      const picked = sr[skipIndex % sr.length]!;
      const fee = 300_000;
      const canAfford = state.balance >= fee;
      return {
        ...base,
        speechMessage: `Bos, ${picked.name} terlihat keren! Mau sesi foto katalog pro (${formatIDR(fee)}) agar daya tarik harga jualnya naik 5%?`,
        proposalTitle: `Sesi Foto Katalog: ${picked.name}`,
        proposalDetail: `Meningkatkan harga pajang wajar unit +5% dan reputasi profesional showroom.`,
        cost: fee,
        canAfford,
        hasAction: true,
        acceptLabel: canAfford ? `Ya, Foto Katalog (${formatIDR(fee)})` : 'Saldo Kurang',
        declineLabel: 'Tidak, Pakai Foto Standar',
        canSkipNext: sr.length > 1,
        vehicleId: picked.id,
        actionKind: 'promo_photo',
      };
    }

    if (staffId === 'staff_driver') {
      const wsUnit = state.vehicles.filter((v) => v.location === 'workshop');
      const fee = 250_000;
      const canAfford = state.balance >= fee;
      if (wsUnit.length > 0 && this.inventory.getShowroomVehicles().length < this.inventory.getShowroomCap()) {
        const picked = wsUnit[skipIndex % wsUnit.length]!;
        return {
          ...base,
          speechMessage: `Bos, mau saya setir ${picked.name} keliling tes jalan singkat sekaligus antar ke Showroom? Biaya BBM ${formatIDR(fee)}.`,
          proposalTitle: `Kirim & Tes Jalan: ${picked.name}`,
          proposalDetail: 'Memindahkan unit dari Bengkel ke Showroom dan memoles kesiapan jalan.',
          cost: fee,
          canAfford,
          hasAction: true,
          acceptLabel: canAfford ? `Ya, Kirim Unit (${formatIDR(fee)})` : 'Saldo Kurang',
          declineLabel: 'Tidak, Parkir di Bengkel Saja',
          canSkipNext: wsUnit.length > 1,
          vehicleId: picked.id,
          actionKind: 'promo_delivery',
        };
      }
      return {
        ...base,
        speechMessage: 'Saya siap mengantar unit antar-cabang atau kirim ke pembeli begitu ada unit siap jalan, Bos!',
        proposalTitle: 'Pengemudi Siaga',
        proposalDetail: 'Kunjungi lagi saat ada unit di Bengkel yang siap dipindahkan ke Showroom.',
        cost: 0,
        canAfford: true,
        hasAction: false,
        acceptLabel: 'Siap',
        declineLabel: 'Tutup',
        canSkipNext: false,
        actionKind: 'none',
      };
    }

    // staff_security
    const patrolFee = 250_000;
    const canPatrol = state.balance >= patrolFee;
    return {
      ...base,
      speechMessage: `Area Bengkel & Showroom aman terkendali, Bos! Mau aktifkan patroli keamanan VIP malam ini (${formatIDR(patrolFee)}) untuk menaikkan kepercayaan pembeli?`,
      proposalTitle: 'Patroli Keamanan & Penyambutan VIP',
      proposalDetail: 'Menaikkan reputasi bisnis +0.05 agar pembeli lebih percaya diri menawar tinggi.',
      cost: patrolFee,
      canAfford: canPatrol,
      hasAction: true,
      acceptLabel: canPatrol ? `Ya, Aktifkan (${formatIDR(patrolFee)})` : 'Saldo Kurang',
      declineLabel: 'Tidak, Patroli Standar Saja',
      canSkipNext: false,
      actionKind: 'security_patrol',
    };
  }

  executeProposal(proposal: StaffProposal): { success: boolean; replyMessage: string } {
    if (!proposal.hasAction || proposal.actionKind === 'none') {
      return { success: false, replyMessage: 'Siap Bos, saya lanjut berjaga di posisi!' };
    }

    if (proposal.actionKind === 'repair_component' && proposal.vehicleId && proposal.componentKey) {
      const ok = this.workshop.repairComponent(proposal.vehicleId, proposal.componentKey);
      if (ok) {
        this.staff.recordWork(proposal.staffId);
        return {
          success: true,
          replyMessage: 'Siap Bos! Komponen langsung saya kerjakan sampai beres.',
        };
      }
      return { success: false, replyMessage: 'Dana atau stok kurang pas, Bos.' };
    }

    if (proposal.actionKind === 'buy_part' && proposal.partId) {
      const ok = this.spareparts.buySparepart(proposal.partId, 1);
      if (ok) {
        this.staff.recordWork('staff_stock_manager');
        return { success: true, replyMessage: 'Sip Bos! 1 stok baru sudah masuk rak gudang.' };
      }
      return { success: false, replyMessage: 'Kas tidak cukup untuk beli part ini, Bos.' };
    }

    if (proposal.actionKind === 'move_to_showroom' && proposal.vehicleId) {
      const ok = this.inventory.moveVehicleLocation(proposal.vehicleId, 'showroom');
      if (ok) {
        this.staff.recordWork('staff_sales');
        return { success: true, replyMessage: 'Unit sudah saya tata rapi di Showroom, Bos!' };
      }
      return { success: false, replyMessage: 'Slot Showroom penuh saat ini, Bos.' };
    }

    if (proposal.actionKind === 'generate_buyer' && proposal.vehicleId) {
      if (!this.economy.spend(proposal.cost, 'Promosi Klien Sales', 'expense', proposal.vehicleId)) {
        return { success: false, replyMessage: 'Kas kurang untuk promosi klien, Bos.' };
      }
      const v = this.store.getState().vehicles.find((x) => x.id === proposal.vehicleId);
      if (v) {
        this.showroom.generateOfferForVehicle(v, true);
      }
      this.staff.recordWork('staff_sales');
      return { success: true, replyMessage: 'Pembeli prospek sudah meluncur ke Showroom kita, Bos!' };
    }

    if (proposal.actionKind === 'repay_loan') {
      const ok = this.economy.repayLoan(proposal.cost);
      if (ok) {
        this.staff.recordWork('staff_accountant');
        return { success: true, replyMessage: 'Cicilan sudah disetor, arus kas kita makin sehat!' };
      }
      return { success: false, replyMessage: 'Saldo belum cukup untuk mencicil, Bos.' };
    }

    if (proposal.actionKind === 'draw_loan') {
      const ok = this.economy.takeEmergencyLoan(5_000_000);
      if (ok) {
        this.staff.recordWork('staff_accountant');
        return { success: true, replyMessage: 'Modal kerja Rp5 Jt sudah cair ke kas Showroom!' };
      }
      return { success: false, replyMessage: 'Limit pinjaman darurat sudah penuh, Bos.' };
    }

    if (proposal.actionKind === 'promo_photo' && proposal.vehicleId) {
      if (!this.economy.spend(proposal.cost, 'Foto Studio Katalog', 'expense', proposal.vehicleId)) {
        return { success: false, replyMessage: 'Kas tidak cukup untuk sesi foto, Bos.' };
      }
      this.store.update((draft) => {
        const v = draft.vehicles.find((x) => x.id === proposal.vehicleId);
        if (v) {
          v.askingPrice = Math.round((v.askingPrice * 1.05) / 500_000) * 500_000;
        }
        draft.reputation = clamp(+(draft.reputation + 0.04).toFixed(2), 1.0, 5.0);
      }, 'staff:photographer_promo');
      this.staff.recordWork('staff_photographer');
      return { success: true, replyMessage: 'Foto HD selesai! Harga jual & daya tarik naik 5%!' };
    }

    if (proposal.actionKind === 'promo_delivery' && proposal.vehicleId) {
      if (!this.economy.spend(proposal.cost, 'Kirim & Tes Jalan Driver', 'expense', proposal.vehicleId)) {
        return { success: false, replyMessage: 'Saldo tidak cukup untuk biaya BBM antar, Bos.' };
      }
      const moved = this.inventory.moveVehicleLocation(proposal.vehicleId, 'showroom');
      if (moved) {
        this.staff.recordWork('staff_driver');
        return { success: true, replyMessage: 'Unit aman saya antar ke lantai pajang Showroom, Bos!' };
      }
      return { success: false, replyMessage: 'Slot Showroom penuh saat pengantaran.' };
    }

    if (proposal.actionKind === 'security_patrol') {
      if (!this.economy.spend(proposal.cost, 'Patroli Keamanan VIP', 'expense')) {
        return { success: false, replyMessage: 'Kas tidak cukup untuk patroli tambahan.' };
      }
      this.store.update((draft) => {
        draft.reputation = clamp(+(draft.reputation + 0.05).toFixed(2), 1.0, 5.0);
      }, 'staff:security_patrol');
      this.staff.recordWork('staff_security');
      return { success: true, replyMessage: 'Siap Bos! Keamanan penuh aktif & reputasi naik!' };
    }

    return { success: false, replyMessage: 'Belum ada aksi yang dijalankan.' };
  }
}
