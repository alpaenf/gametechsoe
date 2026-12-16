import type {
  ComponentKey,
  VehicleCategory,
  VehicleType,
} from '@/core/Types';

export interface VehicleTemplate {
  type: VehicleType;
  category: VehicleCategory;
  label: string;
  brand: string;
  models: readonly string[];
  baseValue: number;
  unlockLevel: 1 | 2 | 3 | 4 | 5;
}

export interface ComponentDefinition {
  key: ComponentKey;
  label: string;
  weight: number;
  visibleOnBasicInspect: boolean;
}

export const VEHICLE_TEMPLATES: readonly VehicleTemplate[] = [
  // AUTOMOBILE (Cars)
  {
    type: 'sedan',
    category: 'car',
    label: 'Sedan',
    brand: 'Aurelia',
    models: ['Aurelia Civic S', 'Kaze Accordia', 'Veloce Altima', 'Nusantara Crown'],
    baseValue: 95_000_000,
    unlockLevel: 1,
  },
  {
    type: 'hatchback',
    category: 'car',
    label: 'Hatchback',
    brand: 'Kaze',
    models: ['Kaze Jazz RS', 'Nusantara Brio', 'Swift Metro', 'Yaris Sprint'],
    baseValue: 82_000_000,
    unlockLevel: 1,
  },
  {
    type: 'lcgc',
    category: 'car',
    label: 'LCGC',
    brand: 'Agya',
    models: ['Nusantara Agya G', 'Ayla City 1.2', 'Calya Hemat', 'Sigra Ekonomis'],
    baseValue: 68_000_000,
    unlockLevel: 1,
  },
  {
    type: 'mpv',
    category: 'car',
    label: 'MPV',
    brand: 'Familia',
    models: ['Familia Innova Zenix', 'Grand Avanza Veloz', 'Xpander Cross', 'Stargazer Prime'],
    baseValue: 118_000_000,
    unlockLevel: 1,
  },
  {
    type: 'suv',
    category: 'car',
    label: 'SUV',
    brand: 'Titan',
    models: ['Titan Fortuner GR', 'Kodiak Pajero Dakar', 'Atlas CR-V Turbo', 'Apex Palisade'],
    baseValue: 128_000_000,
    unlockLevel: 1,
  },
  {
    type: 'pickup',
    category: 'car',
    label: 'Pickup',
    brand: 'Ranger',
    models: ['Ranger L300 Niaga', 'GranMax PU Bak', 'Carry Wide Deck', 'Bima Bak Terbuka'],
    baseValue: 96_000_000,
    unlockLevel: 1,
  },
  {
    type: 'double_cabin',
    category: 'car',
    label: 'Double Cabin 4x4',
    brand: 'Triton',
    models: ['Hilux Double Cabin V', 'Triton Athlete 4x4', 'Navara Double Cab', 'Ranger Wildtrak 4x4'],
    baseValue: 135_000_000,
    unlockLevel: 1,
  },
  {
    type: 'sports_car',
    category: 'car',
    label: 'Sports Car',
    brand: 'Veloce',
    models: ['Veloce GT-R8', 'Apex Supra Z', 'Solaris Coupe', 'Kaze RX-9'],
    baseValue: 295_000_000,
    unlockLevel: 4,
  },
  {
    type: 'classic_car',
    category: 'car',
    label: 'Classic Car',
    brand: 'Heritage',
    models: ['Heritage Mustang 68', 'Nusantara Corolla DX', 'Kodiak 1972 GT', 'Aurelia Classic'],
    baseValue: 220_000_000,
    unlockLevel: 5,
  },

  // MOTORCYCLE
  {
    type: 'scooter',
    category: 'moto',
    label: 'Scooter',
    brand: 'Vespa',
    models: ['Vespa Vario 160', 'NMax Urban', 'Scoopy Metro', 'PCX Glide'],
    baseValue: 26_000_000,
    unlockLevel: 1,
  },
  {
    type: 'matic',
    category: 'moto',
    label: 'Matic',
    brand: 'Nusantara',
    models: ['Beat Street 125', 'Aerox Turbo', 'Lexi City', 'Fazzio Retro'],
    baseValue: 22_000_000,
    unlockLevel: 1,
  },
  {
    type: 'trail_moto',
    category: 'moto',
    label: 'Trail Motorcycle',
    brand: 'Enduro',
    models: ['KLX Enduro 250', 'CRF Rally X', 'WR Dirtmaster', 'Husky Trail'],
    baseValue: 44_000_000,
    unlockLevel: 1,
  },
  {
    type: 'naked_bike',
    category: 'moto',
    label: 'Naked Bike',
    brand: 'Kaze',
    models: ['MT-25 Street', 'Z250 Fighter', 'CB250R Neo', 'Duke Urban 390'],
    baseValue: 52_000_000,
    unlockLevel: 2,
  },
  {
    type: 'classic_moto',
    category: 'moto',
    label: 'Classic Motorcycle',
    brand: 'Royal',
    models: ['Royal Cafe 350', 'Triumph Heritage', 'W175 Retro', 'Scrambler 1978'],
    baseValue: 48_000_000,
    unlockLevel: 2,
  },
  {
    type: 'sport_moto',
    category: 'moto',
    label: 'Sport Motorcycle',
    brand: 'Apex',
    models: ['Ninja ZX-25R', 'CBR Apex 600', 'R-Series Phantom', 'Ducati Strada'],
    baseValue: 68_000_000,
    unlockLevel: 3,
  },

  // BUS & PASSENGER COACH
  {
    type: 'minibus',
    category: 'bus',
    label: 'Minibus Travel',
    brand: 'Nusantara',
    models: ['Elf Long Pariwisata', 'HiAce Commuter Pro', 'Travello Travel 16', 'Dutro Microbus'],
    baseValue: 96_000_000,
    unlockLevel: 1,
  },
  {
    type: 'city_bus',
    category: 'bus',
    label: 'City Bus',
    brand: 'Metro',
    models: ['TransMetro Nusantara', 'Metroline Medium 32', 'Mercy OF-917 City', 'Hino FB Feeder'],
    baseValue: 132_000_000,
    unlockLevel: 1,
  },
  {
    type: 'tour_bus',
    category: 'bus',
    label: 'Pariwisata HD',
    brand: 'Adiputro',
    models: ['Jetbus HD5 Wisata', 'Legacy SR3 Panorama', 'Scania K410 Coach', 'Mercy 1626 Executive'],
    baseValue: 235_000_000,
    unlockLevel: 2,
  },
  {
    type: 'sleeper_bus',
    category: 'bus',
    label: 'Sleeper Bus VIP',
    brand: 'Karoseri',
    models: ['Suite Class Sleeper', 'Jetbus Dream Coach', 'Volvo B11R Sultan', 'Avante Double Deck'],
    baseValue: 345_000_000,
    unlockLevel: 4,
  },

  // COMMERCIAL VEHICLE (Trucks)
  {
    type: 'light_truck',
    category: 'truck',
    label: 'Light Truck',
    brand: 'Canter',
    models: ['Canter Colt L300', 'Dyna Cargo 110', 'Elf Utility 4W', 'Hino Dutro Light'],
    baseValue: 112_000_000,
    unlockLevel: 1,
  },
  {
    type: 'pickup_truck',
    category: 'truck',
    label: 'Pickup Truck',
    brand: 'Bima',
    models: ['Bima Carry Box', 'GranMax Niaga', 'Traga Flatbed', 'Panther Bak'],
    baseValue: 94_000_000,
    unlockLevel: 1,
  },
  {
    type: 'box_truck',
    category: 'truck',
    label: 'Box Truck',
    brand: 'Isuzu',
    models: ['Isuzu Giga Box', 'Fuso Logistics', 'Dutro ColdBox', 'Ranger Freight'],
    baseValue: 185_000_000,
    unlockLevel: 2,
  },
  {
    type: 'dump_truck',
    category: 'truck',
    label: 'Dump Truck',
    brand: 'Hino',
    models: ['Hino 500 Tipper', 'Fuso Heavy Dump', 'Quon Quarry HD', 'Mercy Actros Dump'],
    baseValue: 265_000_000,
    unlockLevel: 4,
  },
  {
    type: 'heavy_truck',
    category: 'truck',
    label: 'Heavy Truck',
    brand: 'Titan',
    models: ['Volvo FH Hauler', 'Scania R500', 'Actros Heavy 6x4', 'Giga Tractor Head'],
    baseValue: 380_000_000,
    unlockLevel: 5,
  },
];

export const CATEGORY_COMPONENTS: Record<VehicleCategory, readonly ComponentDefinition[]> = {
  car: [
    { key: 'engine', label: 'Mesin', weight: 0.24, visibleOnBasicInspect: false },
    { key: 'transmission', label: 'Transmisi', weight: 0.14, visibleOnBasicInspect: false },
    { key: 'tires', label: 'Ban', weight: 0.14, visibleOnBasicInspect: true },
    { key: 'body', label: 'Bodi', weight: 0.18, visibleOnBasicInspect: true },
    { key: 'interior', label: 'Interior', weight: 0.10, visibleOnBasicInspect: true },
    { key: 'electrical', label: 'Kelistrikan', weight: 0.08, visibleOnBasicInspect: false },
    { key: 'paint', label: 'Cat', weight: 0.07, visibleOnBasicInspect: true },
    { key: 'clean', label: 'Kebersihan', weight: 0.05, visibleOnBasicInspect: true },
  ],
  moto: [
    { key: 'engine', label: 'Mesin', weight: 0.26, visibleOnBasicInspect: false },
    { key: 'tires', label: 'Ban', weight: 0.16, visibleOnBasicInspect: true },
    { key: 'chain', label: 'Rantai & Gir', weight: 0.12, visibleOnBasicInspect: false },
    { key: 'brakes', label: 'Rem', weight: 0.12, visibleOnBasicInspect: false },
    { key: 'body', label: 'Bodi & Rangka', weight: 0.16, visibleOnBasicInspect: true },
    { key: 'electrical', label: 'Kelistrikan', weight: 0.08, visibleOnBasicInspect: false },
    { key: 'paint', label: 'Cat', weight: 0.06, visibleOnBasicInspect: true },
    { key: 'clean', label: 'Kebersihan', weight: 0.04, visibleOnBasicInspect: true },
  ],
  bus: [
    { key: 'engine', label: 'Mesin Diesel Bus', weight: 0.24, visibleOnBasicInspect: false },
    { key: 'transmission', label: 'Transmisi', weight: 0.13, visibleOnBasicInspect: false },
    { key: 'brakes', label: 'Rem Angin', weight: 0.13, visibleOnBasicInspect: false },
    { key: 'tires', label: 'Ban Bus', weight: 0.12, visibleOnBasicInspect: true },
    { key: 'interior', label: 'Kabin & Kursi', weight: 0.14, visibleOnBasicInspect: true },
    { key: 'electrical', label: 'AC & Kelistrikan', weight: 0.10, visibleOnBasicInspect: false },
    { key: 'body', label: 'Bodi Karoseri', weight: 0.07, visibleOnBasicInspect: true },
    { key: 'paint', label: 'Cat Livery', weight: 0.04, visibleOnBasicInspect: true },
    { key: 'clean', label: 'Kebersihan', weight: 0.03, visibleOnBasicInspect: true },
  ],
  truck: [
    { key: 'engine', label: 'Mesin Diesel', weight: 0.24, visibleOnBasicInspect: false },
    { key: 'transmission', label: 'Transmisi', weight: 0.14, visibleOnBasicInspect: false },
    { key: 'brakes', label: 'Sistem Rem', weight: 0.12, visibleOnBasicInspect: false },
    { key: 'tires', label: 'Ban Berat', weight: 0.12, visibleOnBasicInspect: true },
    { key: 'chassis', label: 'Sasis', weight: 0.12, visibleOnBasicInspect: false },
    { key: 'hydraulic', label: 'Hidrolik', weight: 0.10, visibleOnBasicInspect: false },
    { key: 'body', label: 'Bodi & Bak', weight: 0.08, visibleOnBasicInspect: true },
    { key: 'paint', label: 'Cat', weight: 0.05, visibleOnBasicInspect: true },
    { key: 'clean', label: 'Kebersihan', weight: 0.03, visibleOnBasicInspect: true },
  ],
};
