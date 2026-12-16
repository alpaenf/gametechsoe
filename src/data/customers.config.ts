import type { VehicleCategory } from '@/core/Types';

export interface CustomerProfile {
  name: string;
  type: string;
  preferredCategories: readonly VehicleCategory[];
  minConditionPreferred: number;
  mult: number;
  patience: number;
}

export const CUSTOMER_PROFILES: readonly CustomerProfile[] = [
  {
    name: 'Budi Santoso',
    type: 'Family Customer',
    preferredCategories: ['car'],
    minConditionPreferred: 65,
    mult: 1.03,
    patience: 3,
  },
  {
    name: 'Siti Rahmawati',
    type: 'Budget Customer',
    preferredCategories: ['car', 'moto'],
    minConditionPreferred: 50,
    mult: 0.96,
    patience: 3,
  },
  {
    name: 'Hendra Wijaya',
    type: 'Collector Customer',
    preferredCategories: ['car', 'moto'],
    minConditionPreferred: 85,
    mult: 1.14,
    patience: 2,
  },
  {
    name: 'Rina Kusuma',
    type: 'Commuter',
    preferredCategories: ['moto', 'car'],
    minConditionPreferred: 60,
    mult: 0.99,
    patience: 3,
  },
  {
    name: 'Darmawan Putra',
    type: 'Business Customer',
    preferredCategories: ['truck'],
    minConditionPreferred: 65,
    mult: 1.08,
    patience: 2,
  },
  {
    name: 'Kevin Pratama',
    type: 'Premium Customer',
    preferredCategories: ['car', 'moto'],
    minConditionPreferred: 80,
    mult: 1.11,
    patience: 3,
  },
  {
    name: 'Maya Lestari',
    type: 'Bargain Hunter',
    preferredCategories: ['car', 'moto', 'bus', 'truck'],
    minConditionPreferred: 40,
    mult: 0.91,
    patience: 4,
  },
  {
    name: 'Agus Setiawan',
    type: 'Fleet Manager',
    preferredCategories: ['truck', 'bus', 'car'],
    minConditionPreferred: 70,
    mult: 1.06,
    patience: 2,
  },
  {
    name: 'Haji Firman',
    type: 'PO Bus Pariwisata',
    preferredCategories: ['bus'],
    minConditionPreferred: 68,
    mult: 1.1,
    patience: 3,
  },
];
