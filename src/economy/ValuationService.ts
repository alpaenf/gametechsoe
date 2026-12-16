import type { Vehicle, VehicleCategory, VehicleConditions } from '@/core/Types';
import { CATEGORY_COMPONENTS } from '@/data/vehicles.config';
import { clamp } from '@/utils/format';

export type ConditionCategoryLabel =
  | 'Excellent'
  | 'Good'
  | 'Fair'
  | 'Poor'
  | 'Critical';

const REFERENCE_YEAR = 2026;

export function calcOverallCondition(
  cond: VehicleConditions,
  category: VehicleCategory,
): number {
  const defs = CATEGORY_COMPONENTS[category];
  let weightedSum = 0;
  let totalWeight = 0;

  for (const def of defs) {
    const val = cond[def.key] ?? 50;
    weightedSum += clamp(val, 0, 100) * def.weight;
    totalWeight += def.weight;
  }

  if (totalWeight <= 0) return 0;
  return Math.round(weightedSum / totalWeight);
}

export function getConditionLabel(overall: number): ConditionCategoryLabel {
  if (overall >= 90) return 'Excellent';
  if (overall >= 70) return 'Good';
  if (overall >= 50) return 'Fair';
  if (overall >= 30) return 'Poor';
  return 'Critical';
}

export function calcMarketValue(
  vehicle: Pick<Vehicle, 'baseValue' | 'year' | 'cond' | 'category'>,
): number {
  const overall = calcOverallCondition(vehicle.cond, vehicle.category);
  const condFactor =
    0.36 + (overall / 100) * 0.78 + (overall >= 92 ? 0.06 : 0);
  const ageFactor = Math.max(0.75, 1 - (REFERENCE_YEAR - vehicle.year) * 0.015);
  return Math.round((vehicle.baseValue * condFactor * ageFactor) / 500_000) * 500_000;
}

export function calcRestoredEstimate(
  vehicle: Pick<Vehicle, 'baseValue' | 'year'>,
): number {
  const ageFactor = Math.max(0.75, 1 - (REFERENCE_YEAR - vehicle.year) * 0.015);
  return Math.round((vehicle.baseValue * 1.2 * ageFactor) / 500_000) * 500_000;
}
