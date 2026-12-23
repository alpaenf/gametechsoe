import type { Vehicle, VehicleCategory, VehicleType } from '@/core/Types';
import { VEHICLE_TEMPLATES } from '@/data/vehicles.config';

export interface PreviewPaintOption {
  id: string;
  label: string;
  hex: string;
}

export const PREVIEW_PAINTS: readonly PreviewPaintOption[] = [
  { id: 'red', label: 'Merah', hex: '#dc2626' },
  { id: 'amber', label: 'Amber', hex: '#d97706' },
  { id: 'blue', label: 'Biru', hex: '#2563eb' },
  { id: 'pearl', label: 'Putih', hex: '#e2e8f0' },
  { id: 'slate', label: 'Hitam', hex: '#1e293b' },
];

export interface PreviewVehicleSpec {
  id: string;
  category: VehicleCategory;
  type: VehicleType;
  modelName: string;
  defaultColor: string;
  tagline: string;
}

export const LANDING_PREVIEW_MODELS: Record<
  VehicleCategory,
  readonly PreviewVehicleSpec[]
> = {
  car: [
    {
      id: 'pv-car-sport',
      category: 'car',
      type: 'sports_car',
      modelName: 'Veloce GT-R8',
      defaultColor: '#dc2626',
      tagline: 'Showroom VIP · 2 Pintu & Kap Mesin',
    },
    {
      id: 'pv-car-suv',
      category: 'car',
      type: 'suv',
      modelName: 'Titan Fortuner GR',
      defaultColor: '#e2e8f0',
      tagline: '4 Pintu · Bagasi & Interior Lengkap',
    },
    {
      id: 'pv-car-mpv',
      category: 'car',
      type: 'mpv',
      modelName: 'Familia Innova Zenix',
      defaultColor: '#1e293b',
      tagline: 'Kabin Keluarga · Favorit Pasar Bekas',
    },
    {
      id: 'pv-car-dcab',
      category: 'car',
      type: 'double_cabin',
      modelName: 'Hilux Double Cabin V',
      defaultColor: '#d97706',
      tagline: '4x4 Double Cabin · Bak Belakang Aktif',
    },
    {
      id: 'pv-car-classic',
      category: 'car',
      type: 'classic_car',
      modelName: 'Heritage Mustang 68',
      defaultColor: '#2563eb',
      tagline: 'Koleksi Klasik · Lelang & Restorasi',
    },
  ],
  moto: [
    {
      id: 'pv-moto-sport',
      category: 'moto',
      type: 'sport_moto',
      modelName: 'Ninja ZX-25R',
      defaultColor: '#dc2626',
      tagline: 'Fairing Sport · Kokpit & Speedometer',
    },
    {
      id: 'pv-moto-naked',
      category: 'moto',
      type: 'naked_bike',
      modelName: 'MT-25 Street',
      defaultColor: '#2563eb',
      tagline: 'Naked Street · Lincah di Perkotaan',
    },
    {
      id: 'pv-moto-trail',
      category: 'moto',
      type: 'trail_moto',
      modelName: 'KLX Enduro 250',
      defaultColor: '#d97706',
      tagline: 'Trail Dual-Purpose · Suspensi Tinggi',
    },
    {
      id: 'pv-moto-classic',
      category: 'moto',
      type: 'classic_moto',
      modelName: 'Royal Cafe 350',
      defaultColor: '#1e293b',
      tagline: 'Retro Heritage · Lampu Bulat Klasik',
    },
    {
      id: 'pv-moto-scooter',
      category: 'moto',
      type: 'scooter',
      modelName: 'Vespa Vario 160',
      defaultColor: '#e2e8f0',
      tagline: 'Skuter Harian · Siap Jual Cepat',
    },
  ],
  truck: [
    {
      id: 'pv-truck-heavy',
      category: 'truck',
      type: 'heavy_truck',
      modelName: 'Volvo FH Hauler',
      defaultColor: '#2563eb',
      tagline: 'Traktor Berat 6x4 · Nilai Jual Tinggi',
    },
    {
      id: 'pv-truck-dump',
      category: 'truck',
      type: 'dump_truck',
      modelName: 'Hino 500 Tipper',
      defaultColor: '#d97706',
      tagline: 'Bak Dump Hidrolik · Armada Proyek',
    },
    {
      id: 'pv-truck-box',
      category: 'truck',
      type: 'box_truck',
      modelName: 'Isuzu Giga Box',
      defaultColor: '#e2e8f0',
      tagline: 'Kargo Logistik · Pintu Boks Belakang',
    },
    {
      id: 'pv-truck-light',
      category: 'truck',
      type: 'light_truck',
      modelName: 'Canter Colt L300',
      defaultColor: '#dc2626',
      tagline: 'Niaga Ringan · Cabang Lv.1',
    },
  ],
  bus: [
    {
      id: 'pv-bus-sleeper',
      category: 'bus',
      type: 'sleeper_bus',
      modelName: 'Suite Class Sleeper',
      defaultColor: '#1e293b',
      tagline: 'Kabin VIP · Armada Kelas Atas',
    },
    {
      id: 'pv-bus-tour',
      category: 'bus',
      type: 'tour_bus',
      modelName: 'Jetbus HD5 Wisata',
      defaultColor: '#2563eb',
      tagline: 'Bus Pariwisata HD · Livery Showroom',
    },
    {
      id: 'pv-bus-city',
      category: 'bus',
      type: 'city_bus',
      modelName: 'TransMetro Nusantara',
      defaultColor: '#d97706',
      tagline: 'Bus Kota · Kabin Penumpang Luas',
    },
    {
      id: 'pv-bus-mini',
      category: 'bus',
      type: 'minibus',
      modelName: 'Elf Long Pariwisata',
      defaultColor: '#e2e8f0',
      tagline: 'Minibus Travel · Favorit Carteran',
    },
  ],
};

export function createPreviewVehicle(
  spec: PreviewVehicleSpec,
  colorHex?: string,
): Vehicle {
  const tpl = VEHICLE_TEMPLATES.find((t) => t.type === spec.type);
  const baseValue = tpl?.baseValue ?? 100_000_000;
  return {
    id: spec.id,
    type: spec.type,
    category: spec.category,
    label: tpl?.label ?? spec.category.toUpperCase(),
    brand: tpl?.brand ?? 'Auto Empire',
    name: spec.modelName,
    year: 2024,
    mileage: 12_000,
    baseValue,
    color: colorHex ?? spec.defaultColor,
    finish: 'gloss',
    cond: {
      engine: 96,
      transmission: 95,
      tires: 96,
      body: 97,
      interior: 96,
      electrical: 95,
      brakes: 96,
      chain: 95,
      chassis: 96,
      hydraulic: 95,
      paint: 98,
      clean: 99,
    },
    inspectedComponents: ['engine', 'body', 'tires', 'paint', 'clean'],
    location: 'showroom',
    fuel: 100,
    purchasePrice: baseValue,
    invested: baseValue,
    askingPrice: baseValue,
    listed: false,
  };
}
