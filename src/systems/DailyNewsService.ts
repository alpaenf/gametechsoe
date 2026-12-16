import type { DailyMarketEvent } from '@/core/Types';
import { randPick } from '@/utils/format';

const DAILY_EVENTS: readonly DailyMarketEvent[] = [
  {
    headline: 'Diskon Grosir Toko Sparepart (-15%)',
    detail: 'Distributor suku cadang menggelar promo hari ini. Semua pembelian sparepart diskon 15%!',
    effect: 'parts_discount',
  },
  {
    headline: 'Penyitaan Aset Pejabat di Balai Lelang',
    detail: 'Balai Lelang Sitaan kedatangan unit sitaan baru dengan harga awal di bawah pasar.',
    effect: 'seizure_hype',
  },
  {
    headline: 'Tren Permintaan Mobil Keluarga Naik',
    detail: 'Pembeli mobil bersedia menawar hingga +10% lebih tinggi di Showroom hari ini.',
    effect: 'car_demand',
  },
  {
    headline: 'Komunitas Motor Ramai Berburu Unit',
    detail: 'Permintaan sepeda motor melonjak (+12% plafon penawaran pembeli motor hari ini).',
    effect: 'moto_demand',
  },
  {
    headline: 'Proyek Logistik Dongkrak Harga Truk',
    detail: 'Pengusaha ekspedisi mencari truk siap kerja (+12% plafon penawaran truk hari ini).',
    effect: 'truck_demand',
  },
  {
    headline: 'Musim Liburan Dongkrak Permintaan Bus',
    detail: 'PO Pariwisata berburu armada bus & minibus (+12% plafon penawaran bus hari ini).',
    effect: 'bus_demand',
  },
];

export function rollDailyMarketEvent(): DailyMarketEvent {
  return randPick(DAILY_EVENTS);
}
