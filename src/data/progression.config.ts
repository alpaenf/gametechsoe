import type { BusinessLevelId, VehicleCategory } from '@/core/Types';

export interface BusinessLevelConfig {
  level: BusinessLevelId;
  title: string;
  description: string;
  minVehiclesSold: number;
  minReputation: number;
  minTotalProfit: number;
  baseGarageCap: number;
  baseShowroomCap: number;
  unlockedCategories: readonly VehicleCategory[];
}

export interface BusinessUpgradeConfig {
  id: string;
  name: string;
  price: number;
  desc: string;
  effect: 'garageCap' | 'showroomCap' | 'marketing' | 'scanner' | 'utility';
  value: number;
  req?: string;
  requiredLevel?: BusinessLevelId;
}

export const BUSINESS_LEVELS: readonly BusinessLevelConfig[] = [
  {
    level: 1,
    title: 'Small Garage',
    description: 'Garasi awal siap jual-beli mobil, motor, bus, dan truk bekas.',
    minVehiclesSold: 0,
    minReputation: 1.0,
    minTotalProfit: 0,
    baseGarageCap: 2,
    baseShowroomCap: 2,
    unlockedCategories: ['car', 'moto', 'bus', 'truck'],
  },
  {
    level: 2,
    title: 'Growing Dealer',
    description: 'Garasi lebih luas dan membuka SUV, Bus Pariwisata, & Motor Sport.',
    minVehiclesSold: 2,
    minReputation: 1.8,
    minTotalProfit: 15_000_000,
    baseGarageCap: 4,
    baseShowroomCap: 3,
    unlockedCategories: ['car', 'moto', 'bus', 'truck'],
  },
  {
    level: 3,
    title: 'Established Dealer',
    description: 'Showroom berkembang dengan katalog truk & motor sport menengah.',
    minVehiclesSold: 5,
    minReputation: 2.5,
    minTotalProfit: 45_000_000,
    baseGarageCap: 6,
    baseShowroomCap: 4,
    unlockedCategories: ['car', 'moto', 'bus', 'truck'],
  },
  {
    level: 4,
    title: 'Automotive Business',
    description: 'Bengkel spesialis yang membuka Sleeper Bus VIP, Sports Car, & Dump Truck.',
    minVehiclesSold: 10,
    minReputation: 3.4,
    minTotalProfit: 120_000_000,
    baseGarageCap: 8,
    baseShowroomCap: 5,
    unlockedCategories: ['car', 'moto', 'bus', 'truck'],
  },
  {
    level: 5,
    title: 'Automotive Empire',
    description: 'Jaringan bisnis multi-kategori dengan akses penuh kendaraan koleksi & heavy duty.',
    minVehiclesSold: 18,
    minReputation: 4.3,
    minTotalProfit: 280_000_000,
    baseGarageCap: 12,
    baseShowroomCap: 6,
    unlockedCategories: ['car', 'moto', 'bus', 'truck'],
  },
];

export const BUSINESS_UPGRADES: readonly BusinessUpgradeConfig[] = [
  {
    id: 'garage_2',
    name: 'Ekspansi Area Bengkel',
    price: 25_000_000,
    desc: 'Menambah kapasitas kepemilikan garasi (+3 slot kendaraan).',
    effect: 'garageCap',
    value: 3,
  },
  {
    id: 'garage_3',
    name: 'Hangar Restorasi Besar',
    price: 65_000_000,
    desc: 'Menambah kapasitas kepemilikan garasi (+4 slot tambahan).',
    effect: 'garageCap',
    value: 4,
    req: 'garage_2',
  },
  {
    id: 'showroom_2',
    name: 'Gedung Showroom Kaca',
    price: 30_000_000,
    desc: 'Mendirikan gedung showroom kaca modern (+2 slot pajangan & menarik lebih banyak pembeli).',
    effect: 'showroomCap',
    value: 2,
  },
  {
    id: 'showroom_3',
    name: 'Showroom Mewah VIP',
    price: 75_000_000,
    desc: 'Upgrade showroom menjadi galeri VIP emas (+2 slot hingga maks 6 & +10% plafon tawaran pembeli).',
    effect: 'showroomCap',
    value: 2,
    req: 'showroom_2',
  },
  {
    id: 'marketing_1',
    name: 'Iklan Showroom Digital',
    price: 18_000_000,
    desc: 'Menarik pembeli beranggaran lebih tinggi (+8% plafon penawaran).',
    effect: 'marketing',
    value: 1,
  },
  {
    id: 'scanner_1',
    name: 'OBD-III Diagnostic Pro',
    price: 15_000_000,
    desc: 'Mengungkap kondisi komponen di Marketplace secara instan dan menambah kualitas servis (+8%).',
    effect: 'scanner',
    value: 1,
  },
  {
    id: 'tow_truck',
    name: 'Mobil Derek (Tow Truck)',
    price: 28_000_000,
    desc: 'Armada truk derek wajib untuk mengangkut mobil rusak berat dari Lapak Mobil Rongsok menuju Bengkel.',
    effect: 'utility',
    value: 1,
    requiredLevel: 1,
  },
  {
    id: 'dealer_moto',
    name: 'Dealer Motor Khusus (Lv.2)',
    price: 22_000_000,
    desc: 'Mendirikan gedung cabang Dealer Motor (+2 slot pajang khusus motor & +10% minat pembeli motor).',
    effect: 'showroomCap',
    value: 2,
    requiredLevel: 2,
  },
  {
    id: 'dealer_truck',
    name: 'Dealer Truk Niaga',
    price: 45_000_000,
    desc: 'Mendirikan pool cabang Dealer Truk komersial (+2 slot pajang truk & +10% minat pembeli truk). Terbuka sejak Level 1!',
    effect: 'showroomCap',
    value: 2,
    requiredLevel: 1,
  },
  {
    id: 'dealer_bus',
    name: 'Dealer Bus & Karoseri (Lv.4)',
    price: 70_000_000,
    desc: 'Mendirikan terminal Dealer Bus VIP (+2 slot pajang bus & +12% minat pembeli bus).',
    effect: 'showroomCap',
    value: 2,
    requiredLevel: 4,
  },
];
