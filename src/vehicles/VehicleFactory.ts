import type {
  BusinessLevelId,
  ComponentKey,
  Vehicle,
  VehicleCategory,
  VehicleConditions,
} from '@/core/Types';
import { PAINT_SWATCHES } from '@/data/paints.config';
import { CATEGORY_COMPONENTS, VEHICLE_TEMPLATES } from '@/data/vehicles.config';
import { calcMarketValue } from '@/economy/ValuationService';
import { randInt, randPick, uid } from '@/utils/format';

export function generateMarketVehicle(
  playerRep = 1.5,
  businessLevel: BusinessLevelId = 1,
  forceCategory?: VehicleCategory,
): Vehicle {
  let pool = VEHICLE_TEMPLATES.filter((t) => t.unlockLevel <= businessLevel);
  if (forceCategory) {
    const byCat = pool.filter((t) => t.category === forceCategory);
    if (byCat.length > 0) {
      pool = byCat;
    } else {
      const fallbackCat = VEHICLE_TEMPLATES.filter((t) => t.category === forceCategory);
      pool = fallbackCat.length > 0 ? fallbackCat : pool;
    }
  }
  if (pool.length === 0) {
    pool = [...VEHICLE_TEMPLATES];
  }

  const tpl = randPick(pool);
  const year = randInt(2014, 2024);
  const mileage = randInt(12, 165) * 1000;

  const cond: VehicleConditions = {
    engine: randInt(22, 82),
    tires: randInt(20, 85),
    body: randInt(25, 85),
    paint: randInt(20, 80),
    clean: randInt(15, 78),
  };

  const inspectedComponents: ComponentKey[] = [];
  for (const comp of CATEGORY_COMPONENTS[tpl.category]) {
    if (cond[comp.key] === undefined) {
      cond[comp.key] = randInt(22, 84);
    }
    if (comp.visibleOnBasicInspect) {
      inspectedComponents.push(comp.key);
    }
  }

  const swatch = randPick(PAINT_SWATCHES);
  const vehicle: Vehicle = {
    id: uid('veh'),
    type: tpl.type,
    category: tpl.category,
    label: tpl.label,
    brand: tpl.brand,
    name: randPick(tpl.models),
    year,
    mileage,
    baseValue: tpl.baseValue,
    color: swatch.hex,
    finish: 'gloss',
    cond,
    inspectedComponents,
    location: 'market',
    fuel: randInt(48, 92),
    purchasePrice: 0,
    invested: 0,
    askingPrice: 0,
    listed: false,
  };

  const fairVal = calcMarketValue(vehicle);
  const dealFactor =
    0.8 + Math.random() * 0.19 - Math.min(0.05, Math.max(0, playerRep - 1) * 0.01);
  vehicle.askingPrice = Math.max(
    4_500_000,
    Math.round((fairVal * dealFactor) / 500_000) * 500_000,
  );

  return vehicle;
}
