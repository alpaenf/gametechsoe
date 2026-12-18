import type { GameSession } from '@/core/GameSession';
import type { AppView, DailyEventEffect } from '@/core/Types';
import { formatIDR } from '@/utils/format';

export type BusinessStageId = 'stock' | 'workshop' | 'showroom' | 'cashflow';

export interface BusinessFlowStage {
  id: BusinessStageId;
  title: string;
  view: AppView;
  value: string;
  detail: string;
}

export interface BusinessFlowSnapshot {
  activeStageId: BusinessStageId;
  priorityTitle: string;
  priorityDescription: string;
  priorityAction: string;
  priorityView: AppView;
  stages: BusinessFlowStage[];
}

const MARKET_FOCUS: Partial<Record<DailyEventEffect, string>> = {
  parts_discount: 'Sparepart sedang diskon',
  moto_demand: 'Permintaan motor naik',
  car_demand: 'Permintaan mobil naik',
  bus_demand: 'Permintaan bus naik',
  truck_demand: 'Permintaan truk naik',
  seizure_hype: 'Balai lelang mendapat unit sitaan baru',
};

export function getBusinessFlowSnapshot(
  session: GameSession,
): BusinessFlowSnapshot {
  const state = session.store.getState();
  const workshopVehicles = session.inventory.getWorkshopVehicles();
  const showroomVehicles = session.inventory.getShowroomVehicles();
  const listedVehicles = showroomVehicles.filter((vehicle) => vehicle.listed);
  const activeOffers = state.offers.length;
  const today = state.dailyStats.find((stat) => stat.day === state.day);
  const soldToday = state.transactions.filter(
    (transaction) => transaction.day === state.day && transaction.type === 'sale',
  ).length;
  const payroll = session.staff.getDailyPayroll();
  const mechanicDiscount = Math.round(session.staff.getMechanicLaborDiscount() * 100);
  const detailerDiscount = Math.round(session.staff.getDetailingLaborDiscount() * 100);
  const salesBonus = Math.round(session.staff.getSalesOfferBonus().chanceBoost * 100);
  const marketFocus = MARKET_FOCUS[state.dailyEvent.effect];
  const preparationSupport = [
    session.staff.hasStaff('staff_mechanic')
      ? `mekanik mengurangi jasa ${mechanicDiscount}%`
      : 'mekanik belum direkrut',
    session.staff.hasStaff('staff_detailer')
      ? `detailer mengurangi jasa cuci ${detailerDiscount}%`
      : null,
  ]
    .filter((item): item is string => item !== null)
    .join(' · ');
  const salesSupport = session.staff.hasStaff('staff_sales')
    ? `Sales menambah peluang tawaran ${salesBonus}%`
    : 'Sales belum direkrut';

  let activeStageId: BusinessStageId;
  let priorityTitle: string;
  let priorityDescription: string;
  let priorityAction: string;
  let priorityView: AppView;

  if (state.balance < 0 || (state.loanDebt > 0 && state.loanDaysRemaining === 0)) {
    activeStageId = 'cashflow';
    priorityView = 'finance';
    priorityAction = 'Buka Keuangan';
    if (state.balance < 0) {
      priorityTitle = 'Pulihkan arus kas';
      priorityDescription = `Saldo usaha minus ${formatIDR(Math.abs(state.balance))}. Tinjau gaji, biaya harian, dan pilihan modal sebelum mengambil pengeluaran baru.`;
    } else {
      priorityTitle = 'Pinjaman jatuh tempo';
      priorityDescription = `Utang Bank Sentral ${formatIDR(state.loanDebt)} sudah jatuh tempo. Atur pembayaran sebelum menambah pinjaman.`;
    }
  } else if (activeOffers > 0) {
    activeStageId = 'showroom';
    priorityView = 'showroom';
    priorityTitle = 'Tindak lanjuti penawaran';
    priorityDescription = `${activeOffers} penawaran aktif menunggu keputusan. Negosiasi yang cocok mengubah stok pajangan menjadi kas untuk modal dan biaya usaha.`;
    priorityAction = 'Buka Showroom';
  } else if (workshopVehicles.length > 0) {
    activeStageId = 'workshop';
    priorityView = 'workshop';
    priorityTitle = 'Siapkan unit di bengkel';
    priorityDescription = `${workshopVehicles.length} unit masih di bengkel. Perbaiki komponen penting, lalu pajang agar bisa mulai menerima penawaran.`;
    priorityAction = 'Kelola Bengkel';
  } else if (showroomVehicles.length > 0) {
    activeStageId = 'showroom';
    priorityView = 'showroom';
    priorityTitle = 'Gerakkan penjualan';
    priorityDescription = `${showroomVehicles.length} unit berada di showroom. Tinjau harga atau undang pembeli untuk membuka negosiasi.`;
    priorityAction = 'Kelola Penjualan';
  } else {
    activeStageId = 'stock';
    priorityView = 'marketplace';
    priorityTitle = 'Isi stok pertama';
    priorityDescription = 'Belum ada kendaraan dalam alur usaha. Cari unit di pasar, perumahan, atau lelang untuk memulai proses bengkel dan penjualan.';
    priorityAction = 'Cari Kendaraan';
  }

  const showroomDetail = [
    `${activeOffers} penawaran aktif`,
    salesSupport,
    marketFocus,
  ]
    .filter((item): item is string => Boolean(item))
    .join(' · ');
  const cashDetails = [
    `net hari ini ${formatIDR(today?.profit ?? 0)}`,
    `gaji ${formatIDR(payroll)}/hari`,
    state.loanDebt > 0 ? `utang ${formatIDR(state.loanDebt)}` : null,
  ]
    .filter((item): item is string => item !== null)
    .join(' · ');

  return {
    activeStageId,
    priorityTitle,
    priorityDescription,
    priorityAction,
    priorityView,
    stages: [
      {
        id: 'stock',
        title: 'Pengadaan',
        view: 'marketplace',
        value: `${state.vehicles.length} unit`,
        detail: `${state.marketListings.length} pilihan di pasar${marketFocus && state.dailyEvent.effect === 'seizure_hype' ? ` · ${marketFocus}` : ''}`,
      },
      {
        id: 'workshop',
        title: 'Persiapan',
        view: 'workshop',
        value: `${workshopVehicles.length} di bengkel`,
        detail: `${preparationSupport}${marketFocus && state.dailyEvent.effect === 'parts_discount' ? ` · ${marketFocus}` : ''}`,
      },
      {
        id: 'showroom',
        title: 'Penjualan',
        view: 'showroom',
        value: `${listedVehicles.length}/${showroomVehicles.length} dipajang`,
        detail: showroomDetail,
      },
      {
        id: 'cashflow',
        title: 'Hasil usaha',
        view: 'finance',
        value: `${soldToday} terjual hari ini`,
        detail: cashDetails,
      },
    ],
  };
}
