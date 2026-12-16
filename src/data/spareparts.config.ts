import type { ComponentKey, VehicleCategory } from '@/core/Types';

export interface SparepartItem {
  id: string;
  name: string;
  categoryLabel: string;
  price: number;
  desc: string;
}

export interface RepairSpec {
  partId: string;
  label: string;
  laborCost: number;
  emergencyPartCost: number;
  gain: number;
  durationSec: number;
}

export interface ToolUpgrade {
  id: string;
  name: string;
  price: number;
  discount: number;
  desc: string;
}

export const SPAREPARTS_CATALOG: readonly SparepartItem[] = [
  {
    id: 'engine_part',
    name: 'Kit Overhaul Mesin',
    categoryLabel: 'Engine Parts',
    price: 2_400_000,
    desc: 'Piston, sabuk, dan gasket. Memulihkan kondisi mesin tanpa biaya darurat.',
  },
  {
    id: 'transmission_kit',
    name: 'Kit Kopling & Transmisi',
    categoryLabel: 'Transmission',
    price: 2_100_000,
    desc: 'Kampas kopling, oli transmisi, dan sinkroniser gigi.',
  },
  {
    id: 'tires_set',
    name: 'Set Ban Performa',
    categoryLabel: 'Tires',
    price: 1_400_000,
    desc: 'Ban baru dengan alur seimbang dan pentil baru.',
  },
  {
    id: 'battery',
    name: 'Aki Heavy-Duty',
    categoryLabel: 'Battery',
    price: 750_000,
    desc: 'Menambah daya starter mesin (+22% Mesin) atau perawatan ringan.',
  },
  {
    id: 'brake_kit',
    name: 'Kit Kampas & Cakram Rem',
    categoryLabel: 'Brake Components',
    price: 1_150_000,
    desc: 'Kampas rem, selang tekanan, dan minyak rem DOT-4.',
  },
  {
    id: 'body_panel',
    name: 'Kit Panel Bodi & Trim',
    categoryLabel: 'Body Parts',
    price: 1_700_000,
    desc: 'Panel baja, dempul, dan pengencang bodi.',
  },
  {
    id: 'interior_kit',
    name: 'Kit Restorasi Interior',
    categoryLabel: 'Interior',
    price: 1_250_000,
    desc: 'Pelapis jok, karpet kabin, dan pembersih dashboard.',
  },
  {
    id: 'electrical_kit',
    name: 'Kit Kabel & ECU',
    categoryLabel: 'Electrical Components',
    price: 1_350_000,
    desc: 'Soket kelistrikan, sekring, dan sensor pengapian.',
  },
  {
    id: 'moto_kit',
    name: 'Kit Rantai & Gir Motor',
    categoryLabel: 'Motorcycle Components',
    price: 650_000,
    desc: 'Set rantai baja dan gir depan-belakang khusus sepeda motor.',
  },
  {
    id: 'truck_kit',
    name: 'Kit Sasis & Hidrolik Truk',
    categoryLabel: 'Truck Components',
    price: 3_200_000,
    desc: 'Silinder hidrolik, penguat sasis, dan seal tekanan tinggi.',
  },
  {
    id: 'paint_can',
    name: 'Cat Otomotif Premium',
    categoryLabel: 'Paint',
    price: 1_100_000,
    desc: 'Cat kilap tinggi untuk mengecat ulang bodi ke warna pilihan (100%).',
  },
  {
    id: 'detail_kit',
    name: 'Kit Detailing & Wax',
    categoryLabel: 'Cleaning',
    price: 350_000,
    desc: 'Cuci busa, clay bar, dan wax keramik hingga kebersihan 100%.',
  },
];

export const REPAIR_SPECS: Record<ComponentKey, RepairSpec> = {
  engine: {
    partId: 'engine_part',
    label: 'Perbaikan Mesin',
    laborCost: 1_200_000,
    emergencyPartCost: 3_000_000,
    gain: 38,
    durationSec: 4,
  },
  transmission: {
    partId: 'transmission_kit',
    label: 'Servis Transmisi',
    laborCost: 1_050_000,
    emergencyPartCost: 2_600_000,
    gain: 42,
    durationSec: 4,
  },
  tires: {
    partId: 'tires_set',
    label: 'Ganti Ban',
    laborCost: 550_000,
    emergencyPartCost: 1_800_000,
    gain: 45,
    durationSec: 2,
  },
  body: {
    partId: 'body_panel',
    label: 'Perbaikan Bodi',
    laborCost: 950_000,
    emergencyPartCost: 2_200_000,
    gain: 45,
    durationSec: 3,
  },
  interior: {
    partId: 'interior_kit',
    label: 'Restorasi Interior',
    laborCost: 650_000,
    emergencyPartCost: 1_650_000,
    gain: 50,
    durationSec: 3,
  },
  electrical: {
    partId: 'electrical_kit',
    label: 'Perbaikan Kelistrikan',
    laborCost: 700_000,
    emergencyPartCost: 1_750_000,
    gain: 48,
    durationSec: 3,
  },
  brakes: {
    partId: 'brake_kit',
    label: 'Servis Sistem Rem',
    laborCost: 500_000,
    emergencyPartCost: 1_500_000,
    gain: 50,
    durationSec: 2,
  },
  chain: {
    partId: 'moto_kit',
    label: 'Ganti Rantai & Gir',
    laborCost: 350_000,
    emergencyPartCost: 900_000,
    gain: 55,
    durationSec: 2,
  },
  chassis: {
    partId: 'truck_kit',
    label: 'Perbaikan Sasis',
    laborCost: 1_400_000,
    emergencyPartCost: 3_800_000,
    gain: 45,
    durationSec: 4,
  },
  hydraulic: {
    partId: 'truck_kit',
    label: 'Servis Hidrolik',
    laborCost: 1_250_000,
    emergencyPartCost: 3_800_000,
    gain: 48,
    durationSec: 4,
  },
  paint: {
    partId: 'paint_can',
    label: 'Pengecatan',
    laborCost: 750_000,
    emergencyPartCost: 1_500_000,
    gain: 100,
    durationSec: 3,
  },
  clean: {
    partId: 'detail_kit',
    label: 'Cuci & Detailing',
    laborCost: 250_000,
    emergencyPartCost: 500_000,
    gain: 100,
    durationSec: 2,
  },
};

export const CATEGORY_COST_MULTIPLIER: Record<VehicleCategory, number> = {
  car: 1.0,
  moto: 0.55,
  bus: 1.35,
  truck: 1.45,
};

export const TOOL_UPGRADES: readonly ToolUpgrade[] = [
  {
    id: 'impact_kit',
    name: 'Pneumatic Impact Kit',
    price: 12_000_000,
    discount: 0.15,
    desc: 'Memangkas seluruh biaya jasa bengkel sebesar 15%.',
  },
  {
    id: 'hydraulic_rig',
    name: 'Hydraulic Master Rig',
    price: 32_000_000,
    discount: 0.3,
    desc: 'Memangkas seluruh biaya jasa bengkel sebesar 30% (menggantikan bonus Impact Kit).',
  },
];
