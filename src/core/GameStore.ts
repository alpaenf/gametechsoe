import type { EventBus } from './EventBus';
import type { GameDifficulty, GameMode, GameState } from './Types';

export const CURRENT_SCHEMA_VERSION = 2;
export const STARTING_CAPITAL_IDR = 100_000_000;
export const DEFAULT_SHOWROOM_NAME = 'Showroom Otomotif';

export interface NewGameConfig {
  showroomName?: string;
  gameMode?: GameMode;
  difficulty?: GameDifficulty;
  startingBalance?: number;
}

export function createBaseState(
  configOrName: string | NewGameConfig = DEFAULT_SHOWROOM_NAME,
): GameState {
  const cfg: NewGameConfig =
    typeof configOrName === 'string'
      ? { showroomName: configOrName }
      : configOrName;
  const cleanName =
    (cfg.showroomName ?? DEFAULT_SHOWROOM_NAME).trim().slice(0, 28) ||
    DEFAULT_SHOWROOM_NAME;
  const gameMode: GameMode = cfg.gameMode === 'free' ? 'free' : 'mission';
  const difficulty: GameDifficulty = cfg.difficulty === 'hard' ? 'hard' : 'easy';
  const initialCash =
    typeof cfg.startingBalance === 'number' && cfg.startingBalance > 0
      ? cfg.startingBalance
      : STARTING_CAPITAL_IDR;

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    gameMode,
    difficulty,
    showroomName: cleanName,
    playerProfile: {
      name: 'Pemain',
      gender: 'male',
      character: 'street',
    },
    day: 1,
    balance: initialCash,
    loanDebt: 0,
    loanInterestRate: 0,
    loanDaysRemaining: 0,
    totalProfit: 0,
    totalRevenue: 0,
    totalExpenses: 0,
    vehiclesSold: 0,
    reputation: 1.5,
    businessLevel: 1,
    missionProgress: {
      repairsCompleted: 0,
      repaintsCompleted: 0,
      socialCodCompleted: 0,
      junkyardBought: 0,
      junkyardSold: 0,
      auctionsWon: 0,
      highConditionSold: 0,
    },
    vehicles: [],
    marketListings: [],
    neighborhoodListings: [],
    auctionLots: [],
    socialListings: [],
    junkyardListings: [],
    spareparts: {
      engine_part: 1,
      tires_set: 1,
      battery: 1,
      body_panel: 1,
      paint_can: 1,
      detail_kit: 2,
    },
    tools: [],
    upgrades: [],
    towTruckFuel: 100,
    staff: [],
    staffProgress: {},
    dailyEvent: {
      headline: 'Hari Pembukaan Bisnis Otomotif',
      detail: 'Pasar kendaraan bekas ramai. Cari unit potensial di Pasar, Perumahan, atau Lelang Sitaan!',
      effect: 'normal',
    },
    offers: [],
    transactions: [
      {
        id: 'tx_initial_capital',
        day: 1,
        label: 'Modal Awal Bisnis',
        amount: initialCash,
        type: 'capital',
      },
    ],
    dailyStats: [
      {
        day: 1,
        revenue: 0,
        expenses: 0,
        profit: 0,
        balance: initialCash,
      },
    ],
    settings: {
      quality: 'medium',
      sound: true,
      autoSpin: true,
      tutorialCompleted: false,
    },
  };
}

/**
 * Central state container coordinating state reads, mutations, and change events.
 */
export class GameStore {
  private state: GameState;
  private readonly bus: EventBus;

  constructor(bus: EventBus, initialState?: GameState) {
    this.bus = bus;
    this.state = initialState ?? createBaseState();
  }

  getState(): GameState {
    return this.state;
  }

  replaceState(nextState: GameState, reason = 'replace'): void {
    this.state = nextState;
    this.bus.emit('state:changed', { state: this.state, reason });
  }

  update(mutator: (draft: GameState) => void, reason: string): void {
    mutator(this.state);
    this.bus.emit('state:changed', { state: this.state, reason });
  }

  updateSilent(mutator: (draft: GameState) => void): void {
    mutator(this.state);
  }
}
