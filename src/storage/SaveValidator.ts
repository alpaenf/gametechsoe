import { CURRENT_SCHEMA_VERSION, createBaseState } from '@/core/GameStore';
import type {
  BusinessLevelId,
  ComponentKey,
  GameState,
  QualityPreset,
  TransactionRecord,
  Vehicle,
  VehicleCategory,
} from '@/core/Types';
import { CATEGORY_COMPONENTS } from '@/data/vehicles.config';
import { clamp, uid } from '@/utils/format';

function isRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

function normalizeVehicle(raw: unknown): Vehicle | null {
  if (!isRecord(raw)) return null;
  if (typeof raw.id !== 'string' || typeof raw.name !== 'string') return null;

  const category =
    raw.category === 'moto' || raw.category === 'bus' || raw.category === 'truck'
      ? raw.category
      : 'car';
  const rawCond = isRecord(raw.cond) ? raw.cond : {};

  const cond = {
    engine: clamp(Number(rawCond.engine) || 50, 0, 100),
    tires: clamp(Number(rawCond.tires) || 50, 0, 100),
    body: clamp(Number(rawCond.body) || 50, 0, 100),
    paint: clamp(Number(rawCond.paint) || 50, 0, 100),
    clean: clamp(Number(rawCond.clean) || 50, 0, 100),
  } as Vehicle['cond'];

  for (const def of CATEGORY_COMPONENTS[category]) {
    if (cond[def.key] === undefined) {
      const existing = Number(rawCond[def.key]);
      cond[def.key] = clamp(
        Number.isFinite(existing) ? existing : cond.engine,
        0,
        100,
      );
    }
  }

  const allKeys = CATEGORY_COMPONENTS[category].map((c) => c.key);
  const inspectedComponents: ComponentKey[] = Array.isArray(raw.inspectedComponents)
    ? raw.inspectedComponents.filter(
        (k): k is ComponentKey =>
          typeof k === 'string' && allKeys.includes(k as ComponentKey),
      )
    : allKeys;

  const location =
    raw.location === 'workshop' || raw.location === 'showroom'
      ? raw.location
      : 'market';

  return {
    id: raw.id,
    type: (typeof raw.type === 'string' ? raw.type : 'sedan') as Vehicle['type'],
    category,
    label: typeof raw.label === 'string' ? raw.label : 'Sedan',
    brand: typeof raw.brand === 'string' ? raw.brand : 'Auto',
    name: raw.name,
    year: clamp(Number(raw.year) || 2020, 1970, 2030),
    mileage: Math.max(0, Number(raw.mileage) || 50_000),
    baseValue: Math.max(5_000_000, Number(raw.baseValue) || 80_000_000),
    color: typeof raw.color === 'string' ? raw.color : '#dc2626',
    finish: raw.finish === 'matte' ? 'matte' : 'gloss',
    cond,
    inspectedComponents,
    location,
    workshopZone:
      raw.workshopZone === 'bay' || raw.workshopZone === 'terrace'
        ? raw.workshopZone
        : undefined,
    fuel:
      typeof raw.fuel === 'number' && Number.isFinite(raw.fuel)
        ? clamp(raw.fuel, 0, 100)
        : 85,
    purchasePrice: Math.max(0, Number(raw.purchasePrice) || 0),
    invested: Math.max(0, Number(raw.invested) || 0),
    askingPrice: Math.max(0, Number(raw.askingPrice) || 0),
    listed: Boolean(raw.listed),
    listedOnline: Boolean(raw.listedOnline),
    isJunkyard: Boolean(raw.isJunkyard),
  };
}

function normalizeTransactions(raw: unknown): TransactionRecord[] {
  if (!Array.isArray(raw)) return [];
  const out: TransactionRecord[] = [];
  for (const item of raw) {
    if (!isRecord(item)) continue;
    const amount = Number(item.amount);
    if (!Number.isFinite(amount)) continue;
    out.push({
      id: typeof item.id === 'string' ? item.id : uid('tx'),
      day: Math.max(1, Number(item.day) || 1),
      label: typeof item.label === 'string' ? item.label : 'Transaksi',
      amount,
      type:
        typeof item.type === 'string'
          ? (item.type as TransactionRecord['type'])
          : 'expense',
      vehicleId:
        typeof item.vehicleId === 'string' ? item.vehicleId : undefined,
    });
  }
  return out;
}

/**
 * Validates and migrates saved payloads (including legacy localStorage HTML prototype saves)
 * into the current GameState schema. Returns null if the data is corrupted.
 */
export function validateAndMigrateSave(raw: unknown): GameState | null {
  if (!isRecord(raw)) return null;

  const balance = Number(raw.balance);
  const day = Number(raw.day);
  if (!Number.isFinite(balance)) return null;
  if (!Number.isFinite(day) || day < 1) return null;

  const base = createBaseState();

  const vehicles = Array.isArray(raw.vehicles)
    ? raw.vehicles.map(normalizeVehicle).filter((v): v is Vehicle => v !== null)
    : [];
  const marketListings = Array.isArray(raw.marketListings)
    ? raw.marketListings
        .map(normalizeVehicle)
        .filter((v): v is Vehicle => v !== null)
    : [];

  const rawSettings = isRecord(raw.settings) ? raw.settings : {};
  let quality: QualityPreset = 'medium';
  if (
    rawSettings.quality === 'low' ||
    rawSettings.quality === 'medium' ||
    rawSettings.quality === 'high'
  ) {
    quality = rawSettings.quality;
  } else if (rawSettings.lowQuality === true) {
    quality = 'low';
  }

  const rawLevel = Number(raw.businessLevel);
  const inferredLevel: BusinessLevelId =
    rawLevel >= 1 && rawLevel <= 5
      ? (Math.round(rawLevel) as BusinessLevelId)
      : vehicles.some((v) => v.category === 'truck')
        ? 3
        : vehicles.some((v) => v.category === 'moto')
          ? 2
          : 1;

  const transactions = normalizeTransactions(raw.transactions);
  const dailyStats = Array.isArray(raw.dailyStats)
    ? raw.dailyStats
        .filter(isRecord)
        .map((d) => ({
          day: Math.max(1, Number(d.day) || 1),
          revenue: Math.max(0, Number(d.revenue) || 0),
          expenses: Math.max(0, Number(d.expenses) || 0),
          profit: Number(d.profit) || 0,
          balance: Number.isFinite(Number(d.balance)) ? Number(d.balance) : 0,
        }))
    : base.dailyStats;

  const spareparts: Record<string, number> = { ...base.spareparts };
  if (isRecord(raw.spareparts)) {
    for (const [k, v] of Object.entries(raw.spareparts)) {
      const qty = Number(v);
      if (Number.isFinite(qty) && qty >= 0) {
        spareparts[k] = Math.floor(qty);
      }
    }
  }

  const staff = Array.isArray(raw.staff)
    ? raw.staff.filter((s): s is string => typeof s === 'string')
    : [];
  const rawStaffProgress = isRecord(raw.staffProgress) ? raw.staffProgress : {};
  const staffProgress: GameState['staffProgress'] = {};
  for (const staffId of staff) {
    const rawProgress = rawStaffProgress[staffId];
    const progress = isRecord(rawProgress) ? rawProgress : {};
    staffProgress[staffId] = {
      experience: clamp(Number(progress.experience) || 0, 0, 100),
      morale: clamp(
        Number.isFinite(Number(progress.morale)) ? Number(progress.morale) : 100,
        0,
        100,
      ),
      trainingLevel: clamp(Math.floor(Number(progress.trainingLevel) || 0), 0, 3),
    };
  }

  const offers = Array.isArray(raw.offers)
    ? raw.offers
        .filter(isRecord)
        .filter(
          (o) =>
            typeof o.id === 'string' &&
            typeof o.vehicleId === 'string' &&
            Number.isFinite(Number(o.offerPrice)) &&
            Number(o.offerPrice) > 0,
        )
        .map((o) => ({
          id: o.id as string,
          vehicleId: o.vehicleId as string,
          customerName:
            typeof o.customerName === 'string' ? o.customerName : 'Pelanggan',
          customerType:
            typeof o.customerType === 'string' ? o.customerType : 'Buyer',
          preferredCategories: Array.isArray(o.preferredCategories)
            ? o.preferredCategories.filter(
                (c): c is VehicleCategory =>
                  c === 'car' || c === 'moto' || c === 'bus' || c === 'truck',
              )
            : (['car', 'moto', 'bus', 'truck'] as VehicleCategory[]),
          offerPrice: Number(o.offerPrice),
          maxWilling: Math.max(
            Number(o.offerPrice),
            Number(o.maxWilling) || Number(o.offerPrice),
          ),
          patience: clamp(Number(o.patience) || 2, 1, 5),
          day: Math.max(1, Number(o.day) || Math.floor(day)),
          note: typeof o.note === 'string' ? o.note : '',
          isOnlineOrder: Boolean(o.isOnlineOrder),
        }))
    : [];

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    gameMode: raw.gameMode === 'free' ? 'free' : 'mission',
    difficulty: raw.difficulty === 'hard' ? 'hard' : 'easy',
    showroomName:
      typeof raw.showroomName === 'string' && raw.showroomName.trim().length > 0
        ? raw.showroomName.trim().slice(0, 28)
        : base.showroomName,
    playerProfile: (() => {
      const rawProfile = isRecord(raw.playerProfile) ? raw.playerProfile : {};
      const name =
        typeof rawProfile.name === 'string'
          ? rawProfile.name.trim().slice(0, 20)
          : '';
      return {
        name: name || base.playerProfile.name,
        gender: rawProfile.gender === 'female' ? 'female' : 'male',
        character:
          rawProfile.character === 'mechanic' || rawProfile.character === 'executive'
            ? rawProfile.character
            : 'street',
      };
    })(),
    day: Math.floor(day),
    balance,
    loanDebt: Math.max(0, Number(raw.loanDebt) || 0),
    loanInterestRate: clamp(
      Number.isFinite(Number(raw.loanInterestRate))
        ? Number(raw.loanInterestRate)
        : Number(raw.loanDebt) > 0 && raw.difficulty === 'hard' ? 0.05 : 0,
      0,
      0.05,
    ),
    loanDaysRemaining: clamp(Math.floor(Number(raw.loanDaysRemaining) || 0), 0, 365),
    totalProfit: Number(raw.totalProfit) || 0,
    totalRevenue: Math.max(0, Number(raw.totalRevenue) || 0),
    totalExpenses: Math.max(0, Number(raw.totalExpenses) || 0),
    vehiclesSold: Math.max(0, Math.floor(Number(raw.vehiclesSold) || 0)),
    reputation: clamp(Number(raw.reputation) || 1.5, 1.0, 5.0),
    businessLevel: inferredLevel,
    missionProgress: (() => {
      const mp = isRecord(raw.missionProgress) ? raw.missionProgress : {};
      const n = (k: string) => Math.max(0, Math.floor(Number(mp[k]) || 0));
      return {
        repairsCompleted: n('repairsCompleted'),
        repaintsCompleted: n('repaintsCompleted'),
        socialCodCompleted: n('socialCodCompleted'),
        junkyardBought: n('junkyardBought'),
        junkyardSold: n('junkyardSold'),
        auctionsWon: n('auctionsWon'),
        highConditionSold: n('highConditionSold'),
      };
    })(),
    vehicles,
    marketListings,
    neighborhoodListings: Array.isArray(raw.neighborhoodListings)
      ? raw.neighborhoodListings
          .filter((n): n is Record<string, unknown> => isRecord(n) && isRecord(n.vehicle))
          .map((n) => {
            const v = normalizeVehicle(n.vehicle);
            if (!v) return null;
            return { ...n, vehicle: v } as GameState['neighborhoodListings'][number];
          })
          .filter((n): n is GameState['neighborhoodListings'][number] => n !== null)
      : [],
    auctionLots: Array.isArray(raw.auctionLots)
      ? raw.auctionLots
          .filter((a): a is Record<string, unknown> => isRecord(a) && isRecord(a.vehicle))
          .map((a) => {
            const v = normalizeVehicle(a.vehicle);
            if (!v) return null;
            return { ...a, vehicle: v } as GameState['auctionLots'][number];
          })
          .filter((a): a is GameState['auctionLots'][number] => a !== null)
      : [],
    socialListings: Array.isArray(raw.socialListings)
      ? raw.socialListings
          .filter((s): s is Record<string, unknown> => isRecord(s) && isRecord(s.vehicle))
          .map((s) => {
            const v = normalizeVehicle(s.vehicle);
            if (!v) return null;
            return { ...s, vehicle: v } as NonNullable<GameState['socialListings']>[number];
          })
          .filter((s): s is NonNullable<GameState['socialListings']>[number] => s !== null)
      : [],
    junkyardListings: Array.isArray(raw.junkyardListings)
      ? raw.junkyardListings
          .filter((j): j is Record<string, unknown> => isRecord(j) && isRecord(j.vehicle))
          .map((j) => {
            const v = normalizeVehicle(j.vehicle);
            if (!v) return null;
            return { ...j, vehicle: v } as NonNullable<GameState['junkyardListings']>[number];
          })
          .filter((j): j is NonNullable<GameState['junkyardListings']>[number] => j !== null)
      : [],
    spareparts,
    tools: Array.isArray(raw.tools)
      ? raw.tools.filter((t): t is string => typeof t === 'string')
      : [],
    upgrades: Array.isArray(raw.upgrades)
      ? raw.upgrades.filter((u): u is string => typeof u === 'string')
      : [],
    towTruckFuel:
      typeof raw.towTruckFuel === 'number' && Number.isFinite(raw.towTruckFuel)
        ? clamp(raw.towTruckFuel, 0, 100)
        : 100,
    staff,
    staffProgress,
    dailyEvent: isRecord(raw.dailyEvent) && typeof raw.dailyEvent.headline === 'string'
      ? {
          headline: raw.dailyEvent.headline,
          detail: typeof raw.dailyEvent.detail === 'string' ? raw.dailyEvent.detail : '',
          effect:
            typeof raw.dailyEvent.effect === 'string'
              ? (raw.dailyEvent.effect as GameState['dailyEvent']['effect'])
              : 'normal',
        }
      : base.dailyEvent,
    offers,
    transactions: transactions.length > 0 ? transactions : base.transactions,
    dailyStats: dailyStats.length > 0 ? dailyStats : base.dailyStats,
    settings: {
      quality,
      sound: rawSettings.sound !== false,
      autoSpin: rawSettings.autoSpin !== false,
      tutorialCompleted: Boolean(rawSettings.tutorialCompleted),
    },
  };
}
