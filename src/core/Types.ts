export type VehicleCategory = 'car' | 'moto' | 'bus' | 'truck';

export type VehicleType =
  | 'sedan'
  | 'hatchback'
  | 'lcgc'
  | 'suv'
  | 'mpv'
  | 'pickup'
  | 'double_cabin'
  | 'sports_car'
  | 'classic_car'
  | 'scooter'
  | 'matic'
  | 'sport_moto'
  | 'naked_bike'
  | 'trail_moto'
  | 'classic_moto'
  | 'minibus'
  | 'city_bus'
  | 'tour_bus'
  | 'sleeper_bus'
  | 'light_truck'
  | 'pickup_truck'
  | 'box_truck'
  | 'dump_truck'
  | 'heavy_truck';

export type VehicleLocation = 'market' | 'workshop' | 'showroom';
export type PaintFinish = 'gloss' | 'matte';

export type ComponentKey =
  | 'engine'
  | 'transmission'
  | 'tires'
  | 'body'
  | 'interior'
  | 'electrical'
  | 'brakes'
  | 'chain'
  | 'chassis'
  | 'hydraulic'
  | 'paint'
  | 'clean';

export type VehicleConditions = Partial<Record<ComponentKey, number>> & {
  engine: number;
  tires: number;
  body: number;
  paint: number;
  clean: number;
};

export interface MarketNegotiationState {
  sellerName: string;
  sellerStyle: string;
  initialAskingPrice: number;
  minAcceptable: number;
  patience: number;
  lastReply?: string;
}

export type VehicleWorkshopZone = 'bay' | 'terrace';

export interface Vehicle {
  id: string;
  type: VehicleType;
  category: VehicleCategory;
  label: string;
  brand: string;
  name: string;
  year: number;
  mileage: number;
  baseValue: number;
  color: string;
  finish: PaintFinish;
  cond: VehicleConditions;
  inspectedComponents: ComponentKey[];
  location: VehicleLocation;
  workshopZone?: VehicleWorkshopZone;
  fuel?: number;
  purchasePrice: number;
  invested: number;
  askingPrice: number;
  listed: boolean;
  listedOnline?: boolean;
  isJunkyard?: boolean;
  marketNegotiation?: MarketNegotiationState;
}

export type BusinessLevelId = 1 | 2 | 3 | 4 | 5;
export type GameMode = 'free' | 'mission';
export type GameDifficulty = 'easy' | 'hard';

export interface MissionProgress {
  repairsCompleted: number;
  repaintsCompleted: number;
  socialCodCompleted: number;
  junkyardBought: number;
  junkyardSold: number;
  auctionsWon: number;
  highConditionSold: number;
}
export type StaffId =
  | 'staff_mechanic'
  | 'staff_sales'
  | 'staff_detailer'
  | 'staff_accountant'
  | 'staff_stock_manager'
  | 'staff_driver'
  | 'staff_photographer'
  | 'staff_security';

export interface StaffProgress {
  experience: number;
  morale: number;
  trainingLevel: number;
}
export type PlayerGender = 'male' | 'female';
export type PlayerCharacterId = 'street' | 'mechanic' | 'executive';

export interface PlayerProfile {
  name: string;
  gender: PlayerGender;
  character: PlayerCharacterId;
}

export interface CustomerOffer {
  id: string;
  vehicleId: string;
  customerName: string;
  customerType: string;
  preferredCategories: VehicleCategory[];
  offerPrice: number;
  maxWilling: number;
  patience: number;
  day: number;
  note: string;
  isOnlineOrder?: boolean;
}

export type TransactionType =
  | 'capital'
  | 'purchase'
  | 'repair'
  | 'parts'
  | 'upgrade'
  | 'sale'
  | 'expense';

export interface TransactionRecord {
  id: string;
  day: number;
  label: string;
  amount: number;
  type: TransactionType;
  vehicleId?: string;
}

export interface DailyStat {
  day: number;
  revenue: number;
  expenses: number;
  profit: number;
  balance: number;
}

export type QualityPreset = 'low' | 'medium' | 'high';

export interface GameSettings {
  quality: QualityPreset;
  sound: boolean;
  autoSpin: boolean;
  tutorialCompleted: boolean;
}

export interface NeighborhoodListing {
  id: string;
  vehicle: Vehicle;
  ownerName: string;
  ownerPersonality: string;
  askingPrice: number;
  minAcceptable: number;
  patience: number;
  houseIndex: number;
  note: string;
}

export interface AuctionLot {
  id: string;
  vehicle: Vehicle;
  caseTitle: string;
  formerOwnerTitle: string;
  startingPrice: number;
  currentBid: number;
  highestBidder: string;
  npcMaxBid: number;
  npcRivalName: string;
  sold: boolean;
}

export type DailyEventEffect =
  | 'parts_discount'
  | 'moto_demand'
  | 'car_demand'
  | 'bus_demand'
  | 'truck_demand'
  | 'seizure_hype'
  | 'normal';

export interface DailyMarketEvent {
  headline: string;
  detail: string;
  effect: DailyEventEffect;
}

export interface SocialCodChatMessage {
  sender: 'seller' | 'player';
  text: string;
}

export interface SocialCodListing {
  id: string;
  vehicle: Vehicle;
  sellerName: string;
  sellerHandle: string;
  sellerStyle: string;
  askingPrice: number;
  minAcceptable: number;
  agreedPrice?: number;
  codScheduled: boolean;
  patience: number;
  locationIndex: 0 | 1 | 2;
  locationLabel: string;
  caption: string;
  chatHistory: SocialCodChatMessage[];
}

export interface JunkyardListing {
  id: string;
  vehicle: Vehicle;
  price: number;
  scrapReason: string;
  slotIndex: number;
}

export interface GameState {
  schemaVersion: number;
  gameMode: GameMode;
  difficulty: GameDifficulty;
  showroomName: string;
  playerProfile: PlayerProfile;
  day: number;
  balance: number;
  loanDebt: number;
  loanInterestRate: number;
  loanDaysRemaining: number;
  totalProfit: number;
  totalRevenue: number;
  totalExpenses: number;
  vehiclesSold: number;
  reputation: number;
  businessLevel: BusinessLevelId;
  missionProgress: MissionProgress;
  vehicles: Vehicle[];
  marketListings: Vehicle[];
  neighborhoodListings: NeighborhoodListing[];
  auctionLots: AuctionLot[];
  socialListings?: SocialCodListing[];
  junkyardListings?: JunkyardListing[];
  spareparts: Record<string, number>;
  tools: string[];
  upgrades: string[];
  towTruckFuel?: number;
  staff: string[];
  staffProgress: Record<string, StaffProgress>;
  dailyEvent: DailyMarketEvent;
  offers: CustomerOffer[];
  transactions: TransactionRecord[];
  dailyStats: DailyStat[];
  settings: GameSettings;
}

export type AppView =
  | 'explore'
  | 'dashboard'
  | 'marketplace'
  | 'workshop'
  | 'store'
  | 'showroom'
  | 'finance'
  | 'settings';
