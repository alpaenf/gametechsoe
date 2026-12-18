import * as THREE from 'three';
import {
  SimulatorCamera,
  type CameraViewMode,
} from '@/camera/SimulatorCamera';
import type {
  ComponentKey,
  GameState,
  QualityPreset,
  StaffId,
  Vehicle,
  VehicleCategory,
} from '@/core/Types';
import { calcOverallCondition } from '@/economy/ValuationService';
import { pickDeterministicMarketSeller } from '@/marketplace/MarketplaceService';
import { STAFF_ROLES } from '@/systems/StaffService';
import { clamp, formatIDR } from '@/utils/format';
import {
  animateAnimal,
  createAnimalRig,
  type AnimalRig,
  type AnimalSpecies,
} from '@/world/AnimalMesh';
import {
  animateCharacterMotoMount,
  animateCharacterMotoRide,
  animateCharacterNegotiation,
  animateCharacterRepair,
  animateCharacterStaffGreeting,
  animateCharacterStaffIdle,
  animateCharacterWalk,
  createCharacterRig,
  resetCharacterPose,
  resolveNpcAppearance,
  type CharacterAppearance,
  type CharacterRig,
  type NpcAnimationMood,
  type StaffAnimationRole,
} from '@/world/CharacterMesh';
import {
  BUSINESS_CLOSE_HOUR,
  BUSINESS_OPEN_HOUR,
  DayNightCycle,
  type DayTimeSnapshot,
} from '@/world/DayNightCycle';
import {
  PLAYER_RADIUS,
  PlayerController,
  resolveCircleCollisions,
} from '@/world/PlayerController';
import { VehicleDriveController } from '@/world/VehicleDriveController';
import {
  buildCompactDealershipWorld,
  TOW_TRUCK_HOME_SPOT,
  type AABB2D,
  type BuiltWorldHub,
  type WorldSpot,
} from '@/world/WorldBuilder';
import { disposeObject3D } from './DisposalUtils';
import { VehicleMeshFactory, type VehiclePartsRig } from './VehicleMeshFactory';

export type InteractionTarget =
  | {
      kind: 'market_vehicle';
      id: string;
      label: string;
      actionText: string;
      x: number;
      z: number;
      radius: number;
    }
  | {
      kind: 'workshop_vehicle';
      id: string;
      label: string;
      actionText: string;
      x: number;
      z: number;
      radius: number;
    }
  | {
      kind: 'showroom_vehicle';
      id: string;
      label: string;
      actionText: string;
      x: number;
      z: number;
      radius: number;
    }
  | {
      kind: 'buyer_offer';
      id: string;
      vehicleId: string;
      label: string;
      actionText: string;
      x: number;
      z: number;
      radius: number;
    }
  | {
      kind: 'neighborhood_owner';
      id: string;
      vehicleId: string;
      label: string;
      actionText: string;
      x: number;
      z: number;
      radius: number;
    }
  | {
      kind: 'auction_lot';
      id: string;
      vehicleId: string;
      label: string;
      actionText: string;
      x: number;
      z: number;
      radius: number;
    }
  | {
      kind: 'cod_vehicle';
      id: string;
      listingId: string;
      vehicleId: string;
      label: string;
      actionText: string;
      x: number;
      z: number;
      radius: number;
    }
  | {
      kind: 'junkyard_vehicle';
      id: string;
      listingId: string;
      vehicleId: string;
      label: string;
      actionText: string;
      x: number;
      z: number;
      radius: number;
    }
  | {
      kind: 'tow_truck_parked';
      id: string;
      label: string;
      actionText: string;
      x: number;
      z: number;
      radius: number;
    }
  | {
      kind: 'staff_npc';
      id: string;
      staffId: StaffId;
      label: string;
      actionText: string;
      x: number;
      z: number;
      radius: number;
    }
  | {
      kind: 'anchor';
      id:
        | 'parts_counter'
        | 'office_desk'
        | 'build_showroom'
        | 'build_dealer_moto'
        | 'build_dealer_truck'
        | 'build_dealer_bus'
        | 'market_booth'
        | 'spbu_wash'
        | 'bank_lobby'
        | 'home_bed';
      label: string;
      actionText: string;
      x: number;
      z: number;
      radius: number;
    };

export interface MinimapSnapshot {
  playerX: number;
  playerZ: number;
  playerYaw: number;
  isDriving: boolean;
  ownedCars: { x: number; z: number; location: 'workshop' | 'showroom' }[];
  codSpots?: { x: number; z: number }[];
  marketCarsCount: number;
  offersCount: number;
}

interface ActiveParticleBurst {
  group: THREE.Group;
  age: number;
  maxAge: number;
}

interface StaffWorkOrder {
  staffId: StaffId;
  vehicleId: string;
  component: ComponentKey;
  action: 'repair' | 'delivery';
  stage: 'walk' | 'inspect' | 'work' | 'test' | 'return';
  stageElapsed: number;
  targetX: number;
  targetZ: number;
  statusEl: HTMLElement;
}

interface StaffCommute {
  destination: 'work' | 'home';
  waypoints: { x: number; z: number }[];
  nextWaypoint: number;
}

interface CustomerVehicleDeparture {
  vehicle: Vehicle;
  mesh: THREE.Group;
  customer: CharacterRig;
  phase: 'approach' | 'door-open' | 'enter' | 'mount' | 'drive';
  elapsed: number;
  doorSide: 'left' | 'right' | null;
  cameraFollow: boolean;
  walkTarget: { x: number; z: number };
  seatTarget: { x: number; y: number; z: number };
  exitRoute: { x: number; z: number }[];
  exitIndex: number;
}

interface AmbientTrafficCar {
  mesh: THREE.Group;
  waypoints: readonly { x: number; z: number }[];
  segIdx: number;
  speed: number;
}

interface AmbientWalker {
  rig: CharacterRig;
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  t: number;
  dir: 1 | -1;
  speed: number;
}

interface AmbientAnimal {
  rig: AnimalRig;
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  t: number;
  dir: 1 | -1;
  speed: number;
}

const NPC_COLORS = [0x3b82f6, 0x10b981, 0xec4899, 0x8b5cf6, 0xeab308];
const COMPONENT_LABELS: Record<ComponentKey, string> = {
  engine: 'mesin',
  transmission: 'transmisi',
  tires: 'ban',
  body: 'bodi',
  interior: 'interior',
  electrical: 'kelistrikan',
  brakes: 'rem',
  chain: 'rantai',
  chassis: 'sasis',
  hydraulic: 'hidrolik',
  paint: 'cat',
  clean: 'detailing',
};

/**
 * Runs the walkable & drivable 3D Dealership Hub simulator: player character,
 * vehicle driving with spinning wheels, test drives, day-night cycle,
 * animated negotiation NPCs, workshop particles, and staff NPCs.
 */
export function buildJunkyardTowRoute(
  pickupSpot?: WorldSpot | null,
): Array<{ x: number; z: number }> {
  const sx = pickupSpot?.x ?? -50.0;
  return [
    { x: Math.max(sx + 5.5, -40.0), z: 57.75 },
    { x: -35.0, z: 57.75 },
    { x: -26.5, z: 57.75 },
    { x: -26.5, z: 27.5 },
    { x: -26.5, z: 4.2 },
    { x: -11.1, z: 4.2 },
    { x: -12.3, z: -3.3 },
  ];
}

const TOW_TRUCK_COCKPIT_OFFSET = new THREE.Vector3(0, 1.55, 1.55);

const TOW_TRUCK_PSEUDO_VEHICLE: Vehicle = {
  id: '__tow_truck_haul__',
  type: 'pickup',
  category: 'truck',
  label: 'Mobil Derek',
  brand: 'Workshop',
  name: 'Mobil Derek',
  year: 2024,
  mileage: 12000,
  baseValue: 28_000_000,
  color: '#f59e0b',
  finish: 'gloss',
  cond: {
    engine: 100,
    tires: 100,
    body: 100,
    interior: 100,
    electrical: 100,
    paint: 100,
    clean: 100,
  },
  inspectedComponents: ['engine', 'tires', 'body', 'paint', 'clean'],
  location: 'workshop',
  purchasePrice: 28_000_000,
  invested: 28_000_000,
  askingPrice: 28_000_000,
  listed: false,
};

export class WorldSceneManager {
  private readonly container: HTMLElement;
  private readonly labelsLayer: HTMLElement;
  private readonly scene: THREE.Scene;
  private readonly renderer: THREE.WebGLRenderer;
  readonly cameraRig: SimulatorCamera;
  readonly player: PlayerController;
  readonly drive = new VehicleDriveController();
  readonly dayNight = new DayNightCycle();

  private hemiLight!: THREE.HemisphereLight;
  private sunLight!: THREE.DirectionalLight;
  private readonly headlightSpot: THREE.SpotLight;
  private readonly headlightTarget = new THREE.Object3D();

  private readonly world: BuiltWorldHub;
  private readonly meshFactory = new VehicleMeshFactory();
  private readonly vehiclesGroup = new THREE.Group();
  private readonly npcsGroup = new THREE.Group();
  private readonly saleDepartureGroup = new THREE.Group();
  private readonly saleDepartures: CustomerVehicleDeparture[] = [];
  private readonly buyerExitRoutesByOfferId = new Map<string, { x: number; z: number }[]>();
  private readonly effectsGroup = new THREE.Group();
  private readonly ambientGroup = new THREE.Group();
  private readonly ambientCars: AmbientTrafficCar[] = [];
  private readonly ambientWalkers: AmbientWalker[] = [];
  private readonly ambientAnimals: AmbientAnimal[] = [];

  private readonly vehicleMeshesById = new Map<string, THREE.Group>();
  private readonly vehicleBaseY = new Map<string, number>();
  private readonly workshopLiftTargets = new Map<string, number>();
  private readonly ownedVehiclesById = new Map<string, Vehicle>();
  private readonly vehicleOpenStates = new Map<
    string,
    { leftDoor: number; rightDoor: number; hood: number; trunk: number }
  >();
  private readonly vehicleCollidersById = new Map<string, AABB2D>();
  private readonly npcColliderBoxes: AABB2D[] = [];
  private readonly driveCollidersScratch: AABB2D[] = [];
  private readonly negotiableNpcsById = new Map<string, CharacterRig>();
  private readonly npcNamesById = new Map<string, string>();
  private readonly arrivedBuyerOfferIds = new Set<string>();
  private readonly walkingNpcProgress = new Map<
    string,
    { x: number; z: number; ry: number; waypoints: Array<{ x: number; z: number }> }
  >();
  private readonly walkingNpcs = new Map<
    string,
    {
      rig: CharacterRig;
      waypoints: Array<{ x: number; z: number }>;
      faceX: number;
      faceZ: number;
      name: string;
    }
  >();
  private readonly parkedOverrides = new Map<string, WorldSpot>();
  private readonly lastVehicleLocation = new Map<string, string>();
  private readonly lastVehicleWorkshopZone = new Map<string, string>();
  private readonly lastVehicleClean = new Map<string, number>();
  private readonly particleBursts: ActiveParticleBurst[] = [];
  private readonly staffRigsById = new Map<StaffId, CharacterRig>();
  private readonly staffWorkQueue: StaffWorkOrder[] = [];
  private readonly activeStaffWork = new Map<StaffId, StaffWorkOrder>();
  private readonly staffLastPositions = new Map<StaffId, { x: number; z: number; ry: number }>();
  private readonly staffHomePositions = new Map<StaffId, WorldSpot>();
  private readonly staffCommutes = new Map<StaffId, StaffCommute>();
  private staffShiftOpen = false;
  private staffGreetingSeconds = 0;
  private staffGreetingSpeed = 8;

  private pendingEnter: {
    vehicleId: string;
    category: VehicleCategory;
    elapsed: number;
    onComplete: (v: Vehicle) => void;
  } | null = null;
  private activeTowDelivery: {
    vehicleId: string;
    manualDrive: boolean;
    hasDriverStaff: boolean;
    towedMesh: THREE.Group;
    towBarMesh: THREE.Mesh;
    waypoints: Array<{ x: number; z: number }>;
    truckX: number;
    truckZ: number;
    truckYaw: number;
    towedX: number;
    towedZ: number;
    towedYaw: number;
    onComplete?: () => void;
  } | null = null;
  private drivenCategory: VehicleCategory | null = null;
  private activeDriveFuel = 100;
  private lastTowTruckFuel = 100;
  private fuelDrainSyncTimer = 0;
  private emptyFuelNotified = false;
  private nearSpbuWhileDriving = false;
  private onFuelUpdate?: (vehicleId: string, fuel: number, isEmptyJustHit: boolean) => void;
  private onNearSpbuDuringDrive?: (near: boolean) => void;
  private interiorInspectVehicleId: string | null = null;

  private testDriveMesh: THREE.Group | null = null;
  private testDriveReturnPos: { x: number; z: number } | null = null;
  private isTestDrivingFlag = false;

  private activeNegotiationNpcId: string | null = null;
  private negotiationMood: NpcAnimationMood = 'talking';
  private activeSpeechState: {
    npcId: string;
    speakerName: string;
    message: string;
    mood: NpcAnimationMood;
  } | null = null;
  private readonly speechBubbleEl: HTMLDivElement | null;
  private readonly speechNameEl: HTMLDivElement | null;
  private readonly speechTextEl: HTMLDivElement | null;
  private readonly negoCamPos = new THREE.Vector3();
  private readonly negoCamLook = new THREE.Vector3();

  private readonly dynamicColliders: AABB2D[] = [];
  private readonly combinedColliders: AABB2D[] = [];
  private targets: InteractionTarget[] = [];
  private activeTarget: InteractionTarget | null = null;
  private onTargetChange: ((target: InteractionTarget | null) => void) | null =
    null;
  private onTimeUpdate: ((snapshot: DayTimeSnapshot) => void) | null = null;
  private lastTimeText = '';

  private readonly labelPool: HTMLDivElement[] = [];
  private readonly scratchVec = new THREE.Vector3();

  private exploreMode = false;
  private quality: QualityPreset = 'medium';
  private paused = false;
  private rafId: number | null = null;
  private viewportW = 1;
  private viewportH = 1;
  private menuOrbitAngle = 0.65;
  private readonly clock = new THREE.Clock();

  private readonly resizeObserver: ResizeObserver;
  private readonly onVisibilityBound: () => void;
  private readonly onContextLostBound: (e: Event) => void;

  constructor(container: HTMLElement, labelsLayer: HTMLElement) {
    this.container = container;
    this.labelsLayer = labelsLayer;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x38bdf8);
    this.scene.fog = new THREE.FogExp2(0x38bdf8, 0.0058);

    this.viewportW = container.clientWidth || window.innerWidth;
    this.viewportH = container.clientHeight || window.innerHeight;

    const camera = new THREE.PerspectiveCamera(
      58,
      this.viewportW / Math.max(1, this.viewportH),
      0.1,
      210,
    );

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(this.viewportW, this.viewportH);
    container.appendChild(this.renderer.domElement);

    this.cameraRig = new SimulatorCamera(camera, this.renderer.domElement);
    this.player = new PlayerController();
    this.world = buildCompactDealershipWorld();

    this.headlightSpot = new THREE.SpotLight(
      0xfef3c7,
      0,
      26,
      Math.PI / 5,
      0.45,
      1.2,
    );
    this.headlightSpot.target = this.headlightTarget;

    this.setupLights();
    this.scene.add(this.world.root);
    this.scene.add(this.vehiclesGroup);
    this.scene.add(this.npcsGroup);
    this.scene.add(this.saleDepartureGroup);
    this.scene.add(this.effectsGroup);
    this.scene.add(this.ambientGroup);
    this.scene.add(this.player.rig.root);
    this.scene.add(this.headlightSpot);
    this.scene.add(this.headlightTarget);

    this.buildAmbientLife();
    this.setQuality('medium');

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.container);

    this.onVisibilityBound = () => {
      if (document.hidden) this.pause();
      else this.resume();
    };
    document.addEventListener('visibilitychange', this.onVisibilityBound);

    this.onContextLostBound = (e: Event) => {
      e.preventDefault();
      this.pause();
    };
    this.renderer.domElement.addEventListener(
      'webglcontextlost',
      this.onContextLostBound,
    );

    if (typeof document !== 'undefined') {
      const bubble = document.createElement('div');
      bubble.className = 'npc-speech-cloud';
      bubble.style.display = 'none';
      const nameEl = document.createElement('div');
      nameEl.className = 'npc-speech-name';
      const textEl = document.createElement('div');
      textEl.className = 'npc-speech-text';
      bubble.append(nameEl, textEl);
      this.labelsLayer.appendChild(bubble);
      this.speechBubbleEl = bubble;
      this.speechNameEl = nameEl;
      this.speechTextEl = textEl;
    } else {
      this.speechBubbleEl = null;
      this.speechNameEl = null;
      this.speechTextEl = null;
    }
  }

  private setupLights(): void {
    this.hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x334155, 1.15);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfffbeb, 1.3);
    this.sunLight.position.set(16, 26, 14);
    this.scene.add(this.sunLight);

    const fill = new THREE.DirectionalLight(0x93c5fd, 0.4);
    fill.position.set(-14, 12, -14);
    this.scene.add(fill);
  }

  setQuality(preset: QualityPreset): void {
    this.quality = preset;
    const dpr = window.devicePixelRatio || 1;
    if (preset === 'low') {
      this.renderer.setPixelRatio(1);
    } else if (preset === 'medium') {
      this.renderer.setPixelRatio(Math.min(dpr, 1.5));
    } else {
      this.renderer.setPixelRatio(Math.min(dpr, 2));
    }
    const enableShadows = preset === 'high';
    this.renderer.shadowMap.enabled = enableShadows;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.sunLight.castShadow = enableShadows;
    this.sunLight.shadow.mapSize.set(enableShadows ? 1024 : 512, enableShadows ? 1024 : 512);
    this.sunLight.shadow.camera.left = -100;
    this.sunLight.shadow.camera.right = 100;
    this.sunLight.shadow.camera.top = 90;
    this.sunLight.shadow.camera.bottom = -90;
    this.sunLight.shadow.camera.updateProjectionMatrix();
  }

  setExploreMode(enabled: boolean): void {
    this.exploreMode = enabled;
    const drivingCar = this.isDriving() && this.drivenCategory !== 'moto';
    this.player.setVisibleMesh(
      enabled && !drivingCar && this.cameraRig.mode === 'third_person',
    );
    if (!enabled) {
      this.clearFloatingLabels();
      this.activeTarget = null;
      this.onTargetChange?.(null);
    }
  }

  toggleCameraMode(): CameraViewMode {
    const mode = this.cameraRig.toggleMode();
    const drivingCar = this.isDriving() && this.drivenCategory !== 'moto';
    this.player.setVisibleMesh(
      this.exploreMode && !drivingCar && mode === 'third_person',
    );
    return mode;
  }

  setOnProximityTargetChange(
    cb: (target: InteractionTarget | null) => void,
  ): void {
    this.onTargetChange = cb;
  }

  setOnTimeUpdate(cb: (snapshot: DayTimeSnapshot) => void): void {
    this.onTimeUpdate = cb;
  }

  setOnDayEnd(cb: () => void): void {
    this.dayNight.setOnDayEnd(cb);
  }

  setOnFuelUpdate(
    cb: (vehicleId: string, fuel: number, isEmptyJustHit: boolean) => void,
  ): void {
    this.onFuelUpdate = cb;
  }

  setOnNearSpbuDuringDrive(cb: (near: boolean) => void): void {
    this.onNearSpbuDuringDrive = cb;
  }

  getActiveDriveFuel(): number {
    return this.activeDriveFuel;
  }

  setActiveDriveFuel(nextFuel: number): void {
    this.activeDriveFuel = clamp(nextFuel, 0, 100);
    this.drive.setFuelEmpty(this.activeDriveFuel <= 0);
    if (this.activeDriveFuel > 0) {
      this.emptyFuelNotified = false;
    }
  }

  resetMorning(startHour = BUSINESS_OPEN_HOUR): void {
    this.dayNight.resetMorning(startHour);
    this.staffShiftOpen = false;
    this.staffCommutes.clear();
    for (const [staffId, rig] of this.staffRigsById) {
      rig.root.position.set(this.world.playerHomeSpot.x, 0, this.world.playerHomeSpot.z);
      rig.root.visible = false;
      this.staffLastPositions.set(staffId, {
        x: this.world.playerHomeSpot.x,
        z: this.world.playerHomeSpot.z,
        ry: rig.root.rotation.y,
      });
    }
    this.lastTimeText = '';
  }

  isDriving(): boolean {
    return this.drive.activeVehicleId !== null;
  }

  isTestDriving(): boolean {
    return this.isTestDrivingFlag;
  }

  getDrivenVehicleId(): string | null {
    return this.drive.activeVehicleId;
  }

  getDrivenSpeedKmh(): number {
    if (!this.drive.activeVehicleId) return 0;
    return Math.round(Math.abs(this.drive.speed) * 4.5);
  }

  getParkedOverrideIds(): string[] {
    return Array.from(this.parkedOverrides.keys());
  }

  getWorldSpotForVehicle(vehicleId: string): WorldSpot | null {
    const mesh = this.vehicleMeshesById.get(vehicleId);
    if (!mesh) return null;
    return {
      x: mesh.position.x,
      z: mesh.position.z,
      ry: mesh.rotation.y,
    };
  }

  driveNewlyBoughtVehicle(
    vehicleId: string,
    pickupSpot: WorldSpot | null,
    state: GameState,
    onComplete: (v: Vehicle) => void,
  ): boolean {
    if (pickupSpot) {
      this.parkedOverrides.set(vehicleId, {
        x: pickupSpot.x,
        z: pickupSpot.z,
        ry: pickupSpot.ry,
      });
    }
    this.syncWorldState(state, 'purchase:drive_home');
    return this.beginEnterOwnedVehicle(vehicleId, onComplete);
  }

  isTowingInProgress(): boolean {
    return this.activeTowDelivery !== null;
  }

  startJunkyardTowAnimation(
    vehicle: Vehicle,
    pickupSpot: WorldSpot | null,
    state: GameState,
    onComplete?: () => void,
  ): void {
    if (this.activeTowDelivery) {
      this.finishTowDelivery(true);
    }
    if (this.isDriving()) {
      this.exitDrivenVehicle();
    }

    const hasDriverStaff = state.staff.includes('staff_driver');
    const manualDrive = !hasDriverStaff;
    const sx = pickupSpot?.x ?? -50.0;
    const sz = pickupSpot?.z ?? 54.8;
    const truckX = sx + 5.2;
    const truckZ = sz;
    const truckYaw = Math.PI / 2;

    const towedMesh = this.meshFactory.create(vehicle, this.quality === 'high');
    towedMesh.position.set(sx, 0.14, sz);
    towedMesh.rotation.set(-0.045, truckYaw, 0);
    this.scene.add(towedMesh);

    const barGeo = new THREE.BoxGeometry(0.22, 0.14, 1);
    const barMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.4,
      metalness: 0.65,
    });
    const towBarMesh = new THREE.Mesh(barGeo, barMat);
    this.scene.add(towBarMesh);

    this.lastTowTruckFuel = state.towTruckFuel ?? 100;
    this.world.towTruckGroup.visible = true;
    this.world.towTruckGroup.position.set(truckX, 0, truckZ);
    this.world.towTruckGroup.rotation.set(0, truckYaw, 0);
    const cabDriver = this.world.towTruckGroup.userData.cabDriverGroup as THREE.Group | undefined;
    if (cabDriver) {
      cabDriver.visible = true;
    }

    this.activeTowDelivery = {
      vehicleId: vehicle.id,
      manualDrive,
      hasDriverStaff,
      towedMesh,
      towBarMesh,
      waypoints: buildJunkyardTowRoute(pickupSpot),
      truckX,
      truckZ,
      truckYaw,
      towedX: sx,
      towedZ: sz,
      towedYaw: truckYaw,
      onComplete,
    };

    this.syncWorldState(state, 'junkyard:towing');

    if (manualDrive) {
      this.interiorInspectVehicleId = null;
      this.drivenCategory = 'truck';
      const initTowFuel = state.towTruckFuel ?? 100;
      this.activeDriveFuel = initTowFuel;
      this.emptyFuelNotified = initTowFuel <= 0;
      this.fuelDrainSyncTimer = 0;
      this.drive.setFuelEmpty(initTowFuel <= 0);
      this.drive.enterVehicle(TOW_TRUCK_PSEUDO_VEHICLE, truckX, truckZ, truckYaw);
      this.player.setVisibleMesh(false);
      this.clearFloatingLabels();
      this.activeTarget = null;
      this.onTargetChange?.(null);
    } else {
      this.teleportPlayerTo('workshop');
    }
  }

  skipTowAnimation(): void {
    if (this.activeTowDelivery) {
      this.finishTowDelivery(false);
    }
  }

  private finishTowDelivery(silent: boolean): void {
    const tow = this.activeTowDelivery;
    if (!tow) return;
    this.activeTowDelivery = null;

    if (tow.manualDrive && this.drive.activeVehicleId === TOW_TRUCK_PSEUDO_VEHICLE.id) {
      this.drivenCategory = null;
      this.drive.exitVehicle();
      this.parkedOverrides.delete(TOW_TRUCK_PSEUDO_VEHICLE.id);
      resetCharacterPose(this.player.rig);
      this.player.setVisibleMesh(
        this.exploreMode && this.cameraRig.mode === 'third_person',
      );
      this.headlightSpot.intensity = 0;
    }

    this.scene.remove(tow.towedMesh);
    disposeObject3D(tow.towedMesh, this.meshFactory.sharedRegistry);
    this.scene.remove(tow.towBarMesh);
    tow.towBarMesh.geometry.dispose();
    (tow.towBarMesh.material as THREE.Material).dispose();

    this.world.towTruckGroup.position.set(
      TOW_TRUCK_HOME_SPOT.x,
      0,
      TOW_TRUCK_HOME_SPOT.z,
    );
    this.world.towTruckGroup.rotation.set(0, TOW_TRUCK_HOME_SPOT.ry, 0);
    const cabDriver = this.world.towTruckGroup.userData.cabDriverGroup as THREE.Group | undefined;
    if (cabDriver) {
      cabDriver.visible = false;
    }
    const driverRig = this.staffRigsById.get('staff_driver');
    if (driverRig) {
      driverRig.root.visible = true;
    }
    const strobes = this.world.towTruckGroup.userData.towStrobes as THREE.Mesh[] | undefined;
    for (const s of strobes ?? []) {
      const m = s.material as THREE.MeshStandardMaterial;
      m.emissiveIntensity = 0.4;
    }

    const staticMesh = this.vehicleMeshesById.get(tow.vehicleId);
    if (staticMesh) {
      staticMesh.visible = true;
    }
    this.teleportPlayerTo('workshop');
    if (!silent) {
      tow.onComplete?.();
    }
  }

  private updateTowConvoyVisuals(
    tow: NonNullable<typeof this.activeTowDelivery>,
    wheelSpeed: number,
    dt: number,
    elapsed: number,
  ): void {
    const wheels = this.world.towTruckGroup.userData.towWheels as THREE.Mesh[] | undefined;
    for (const w of wheels ?? []) {
      w.rotation.x += wheelSpeed * dt * 2.2;
    }
    const strobes = this.world.towTruckGroup.userData.towStrobes as THREE.Mesh[] | undefined;
    if (strobes && strobes.length >= 2) {
      const pulse = Math.floor(elapsed * 5.5) % 2 === 0;
      (strobes[0]!.material as THREE.MeshStandardMaterial).emissiveIntensity = pulse ? 2.4 : 0.25;
      (strobes[1]!.material as THREE.MeshStandardMaterial).emissiveIntensity = pulse ? 0.25 : 2.4;
    }

    // Articulated rear-hitch kinematics so the scrap car tracks naturally behind the tow truck
    const hitchX = tow.truckX - Math.sin(tow.truckYaw) * 3.2;
    const hitchZ = tow.truckZ - Math.cos(tow.truckYaw) * 3.2;
    const hdx = hitchX - tow.towedX;
    const hdz = hitchZ - tow.towedZ;
    tow.towedYaw = Math.atan2(hdx, hdz);
    const spacing = 2.65;
    tow.towedX = hitchX - Math.sin(tow.towedYaw) * spacing;
    tow.towedZ = hitchZ - Math.cos(tow.towedYaw) * spacing;

    tow.towedMesh.position.set(
      tow.towedX,
      0.14 + Math.sin(elapsed * 16) * (Math.abs(wheelSpeed) > 0.2 ? 0.015 : 0),
      tow.towedZ,
    );
    tow.towedMesh.rotation.set(-0.045, tow.towedYaw, 0);
    const towedRig = tow.towedMesh.userData.rig as VehiclePartsRig | undefined;
    for (const wheel of towedRig?.wheelMeshes ?? []) {
      wheel.rotation.x += wheelSpeed * dt * 2.1;
    }

    const midX = (hitchX + tow.towedX) / 2;
    const midZ = (hitchZ + tow.towedZ) / 2;
    const barLen = Math.max(0.8, Math.hypot(hitchX - tow.towedX, hitchZ - tow.towedZ) - 0.6);
    tow.towBarMesh.position.set(midX, 0.34, midZ);
    tow.towBarMesh.rotation.set(0, tow.towedYaw, 0);
    tow.towBarMesh.scale.set(1, 1, barLen);
  }

  private stepActiveTowDelivery(dt: number, elapsed: number): void {
    const tow = this.activeTowDelivery;
    if (!tow) return;

    if (tow.manualDrive) {
      tow.truckX = this.drive.position.x;
      tow.truckZ = this.drive.position.z;
      tow.truckYaw = this.drive.heading;
      this.updateTowConvoyVisuals(tow, this.drive.speed, dt, elapsed);

      // Arriving anywhere inside Teras Terbuka Bengkel docks the towed unit & parks Mobil Derek in front
      const arrivedAtTerrace =
        tow.truckX >= -23 &&
        tow.truckX <= 4.6 &&
        tow.truckZ >= -7.8 &&
        tow.truckZ <= 1.8;
      if (arrivedAtTerrace) {
        this.finishTowDelivery(false);
      }
      return;
    }

    const wp = tow.waypoints[0];
    if (!wp) {
      this.finishTowDelivery(false);
      return;
    }

    const dx = wp.x - tow.truckX;
    const dz = wp.z - tow.truckZ;
    const dist = Math.hypot(dx, dz);
    const isFinalLeg = tow.waypoints.length === 1;
    const cruiseSpeed = isFinalLeg && dist < 8 ? 7.2 : 12.8;

    if (dist <= 0.35) {
      tow.truckX = wp.x;
      tow.truckZ = wp.z;
      tow.waypoints.shift();
      if (tow.waypoints.length === 0) {
        this.finishTowDelivery(false);
        return;
      }
    } else {
      const targetYaw = Math.atan2(dx, dz);
      let yawDiff = targetYaw - tow.truckYaw;
      while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
      while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
      tow.truckYaw += yawDiff * Math.min(1, dt * 8.5);

      const step = Math.min(dist, cruiseSpeed * dt);
      tow.truckX += (dx / dist) * step;
      tow.truckZ += (dz / dist) * step;

      this.world.towTruckGroup.position.set(tow.truckX, 0, tow.truckZ);
      this.world.towTruckGroup.rotation.set(0, tow.truckYaw, 0);
      this.updateTowConvoyVisuals(tow, cruiseSpeed, dt, elapsed);
    }
  }

  recallAllParkedVehicles(state: GameState): number {
    const count = this.parkedOverrides.size;
    if (count === 0) return 0;
    this.parkedOverrides.clear();
    this.syncWorldState(state);
    return count;
  }

  recallVehiclePark(vehicleId: string, state: GameState): boolean {
    if (!this.parkedOverrides.delete(vehicleId)) return false;
    this.syncWorldState(state);
    return true;
  }

  enterOwnedVehicle(vehicleId: string): Vehicle | null {
    const v = this.ownedVehiclesById.get(vehicleId);
    const mesh = this.vehicleMeshesById.get(vehicleId);
    if (!v || !mesh) return null;
    if (v.isJunkyard && calcOverallCondition(v.cond, v.category) < 55) return null;

    this.interiorInspectVehicleId = null;
    this.pendingEnter = null;
    this.vehicleOpenStates.set(vehicleId, { leftDoor: 0, rightDoor: 0, hood: 0, trunk: 0 });
    const rig = mesh.userData.rig as VehiclePartsRig | undefined;
    if (rig) {
      rig.targetDoorLeft = 0;
      rig.targetDoorRight = 0;
      rig.targetHood = 0;
      rig.targetTrunk = 0;
    }

    this.drivenCategory = v.category;
    const initFuel =
      v.id === TOW_TRUCK_PSEUDO_VEHICLE.id
        ? this.lastTowTruckFuel
        : (v.fuel ?? 85);
    this.activeDriveFuel = initFuel;
    this.emptyFuelNotified = initFuel <= 0;
    this.fuelDrainSyncTimer = 0;
    this.drive.setFuelEmpty(initFuel <= 0);
    this.drive.enterVehicle(v, mesh.position.x, mesh.position.z, mesh.rotation.y);
    this.player.setVisibleMesh(
      v.category === 'moto' && this.cameraRig.mode === 'third_person',
    );
    this.clearFloatingLabels();
    this.activeTarget = null;
    this.onTargetChange?.(null);
    return v;
  }

  /**
   * Plays a realistic door-open -> step in -> shut animation for enclosed vehicles,
   * or a leg-swing mount animation onto the saddle for motorcycles.
   */
  beginEnterOwnedVehicle(
    vehicleId: string,
    onComplete: (v: Vehicle) => void,
  ): boolean {
    if (this.pendingEnter || this.isDriving()) return false;
    const v = this.ownedVehiclesById.get(vehicleId);
    const mesh = this.vehicleMeshesById.get(vehicleId);
    if (!v || !mesh) return false;
    if (v.isJunkyard && calcOverallCondition(v.cond, v.category) < 55) return false;

    this.interiorInspectVehicleId = null;
    const rig = mesh.userData.rig as VehiclePartsRig | undefined;
    if (v.category === 'moto') {
      this.player.setVisibleMesh(true);
      this.pendingEnter = { vehicleId, category: 'moto', elapsed: 0, onComplete };
      return true;
    }

    if (!rig || !rig.hasDoors) {
      const entered = this.enterOwnedVehicle(vehicleId);
      if (entered) onComplete(entered);
      return Boolean(entered);
    }

    if (v.category === 'bus') {
      rig.targetDoorLeft = 1;
    } else {
      rig.targetDoorRight = 1;
    }
    this.pendingEnter = { vehicleId, category: v.category, elapsed: 0, onComplete };
    return true;
  }

  getVehicleArticulation(vehicleId: string): {
    hasDoors: boolean;
    hasHood: boolean;
    hasTrunk: boolean;
    doorsOpen: boolean;
    hoodOpen: boolean;
    trunkOpen: boolean;
  } {
    const mesh = this.vehicleMeshesById.get(vehicleId);
    const rig = mesh?.userData.rig as VehiclePartsRig | undefined;
    if (!rig) {
      return {
        hasDoors: false,
        hasHood: false,
        hasTrunk: false,
        doorsOpen: false,
        hoodOpen: false,
        trunkOpen: false,
      };
    }
    return {
      hasDoors: rig.hasDoors,
      hasHood: rig.hasHood,
      hasTrunk: rig.hasTrunk,
      doorsOpen: rig.targetDoorLeft > 0.5 || rig.targetDoorRight > 0.5,
      hoodOpen: rig.targetHood > 0.5,
      trunkOpen: rig.targetTrunk > 0.5,
    };
  }

  toggleVehicleDoors(vehicleId: string): boolean {
    const mesh = this.vehicleMeshesById.get(vehicleId);
    const rig = mesh?.userData.rig as VehiclePartsRig | undefined;
    if (!rig || !rig.hasDoors) return false;

    const next = rig.targetDoorLeft > 0.5 || rig.targetDoorRight > 0.5 ? 0 : 1;
    rig.targetDoorLeft = rig.leftDoorPivot ? next : 0;
    rig.targetDoorRight = rig.rightDoorPivot ? next : 0;
    const prev = this.vehicleOpenStates.get(vehicleId) ?? {
      leftDoor: 0,
      rightDoor: 0,
      hood: 0,
      trunk: 0,
    };
    this.vehicleOpenStates.set(vehicleId, {
      ...prev,
      leftDoor: rig.targetDoorLeft,
      rightDoor: rig.targetDoorRight,
    });
    return next === 1;
  }

  toggleVehicleHood(vehicleId: string): boolean {
    const mesh = this.vehicleMeshesById.get(vehicleId);
    const rig = mesh?.userData.rig as VehiclePartsRig | undefined;
    if (!rig || !rig.hasHood) return false;

    const next = rig.targetHood > 0.5 ? 0 : 1;
    rig.targetHood = next;
    const prev = this.vehicleOpenStates.get(vehicleId) ?? {
      leftDoor: 0,
      rightDoor: 0,
      hood: 0,
      trunk: 0,
    };
    this.vehicleOpenStates.set(vehicleId, { ...prev, hood: next });
    return next === 1;
  }

  toggleVehicleTrunk(vehicleId: string): boolean {
    const mesh = this.vehicleMeshesById.get(vehicleId);
    const rig = mesh?.userData.rig as VehiclePartsRig | undefined;
    if (!rig || !rig.hasTrunk) return false;

    const next = rig.targetTrunk > 0.5 ? 0 : 1;
    rig.targetTrunk = next;
    const prev = this.vehicleOpenStates.get(vehicleId) ?? {
      leftDoor: 0,
      rightDoor: 0,
      hood: 0,
      trunk: 0,
    };
    this.vehicleOpenStates.set(vehicleId, { ...prev, trunk: next });
    return next === 1;
  }

  setVehiclePartsOpen(
    vehicleId: string,
    opts: { doors?: boolean; hood?: boolean; trunk?: boolean },
  ): void {
    const mesh = this.vehicleMeshesById.get(vehicleId);
    const rig = mesh?.userData.rig as VehiclePartsRig | undefined;
    if (!rig) return;
    const prev = this.vehicleOpenStates.get(vehicleId) ?? {
      leftDoor: 0,
      rightDoor: 0,
      hood: 0,
      trunk: 0,
    };
    if (opts.doors !== undefined && rig.hasDoors) {
      const val = opts.doors ? 1 : 0;
      rig.targetDoorLeft = rig.leftDoorPivot ? val : 0;
      rig.targetDoorRight = rig.rightDoorPivot ? val : 0;
      prev.leftDoor = rig.targetDoorLeft;
      prev.rightDoor = rig.targetDoorRight;
    }
    if (opts.hood !== undefined && rig.hasHood) {
      const val = opts.hood ? 1 : 0;
      rig.targetHood = val;
      prev.hood = val;
    }
    if (opts.trunk !== undefined && rig.hasTrunk) {
      const val = opts.trunk ? 1 : 0;
      rig.targetTrunk = val;
      prev.trunk = val;
    }
    this.vehicleOpenStates.set(vehicleId, prev);
  }

  isInspectingInterior(): boolean {
    return this.interiorInspectVehicleId !== null;
  }

  enterInteriorInspect(vehicleId: string): boolean {
    const mesh = this.vehicleMeshesById.get(vehicleId);
    const rig = mesh?.userData.rig as VehiclePartsRig | undefined;
    if (!mesh || !rig) return false;

    this.interiorInspectVehicleId = vehicleId;
    if (rig.hasDoors) {
      rig.targetDoorRight = rig.rightDoorPivot ? 1 : 0;
      rig.targetDoorLeft = rig.leftDoorPivot && !rig.rightDoorPivot ? 1 : 0;
    }
    this.cameraRig.yaw = mesh.rotation.y + Math.PI;
    this.cameraRig.pitch = 0.2;
    this.player.setVisibleMesh(false);
    this.clearFloatingLabels();
    return true;
  }

  exitInteriorInspect(): void {
    if (!this.interiorInspectVehicleId) return;
    const prevId = this.interiorInspectVehicleId;
    this.interiorInspectVehicleId = null;
    const mesh = this.vehicleMeshesById.get(prevId);
    const rig = mesh?.userData.rig as VehiclePartsRig | undefined;
    if (rig) {
      rig.targetDoorLeft = 0;
      rig.targetDoorRight = 0;
    }
    this.vehicleOpenStates.set(prevId, {
      leftDoor: 0,
      rightDoor: 0,
      hood: rig?.targetHood ?? 0,
      trunk: rig?.targetTrunk ?? 0,
    });
    this.player.setVisibleMesh(
      this.exploreMode && this.cameraRig.mode === 'third_person',
    );
  }

  startTestDrive(vehicle: Vehicle): void {
    this.stopTestDrive();
    this.testDriveReturnPos = {
      x: this.player.position.x,
      z: this.player.position.z,
    };
    this.isTestDrivingFlag = true;

    const mesh = this.meshFactory.create(vehicle, false);
    mesh.position.set(0, 0.04, 4.2);
    mesh.rotation.y = Math.PI / 2;
    this.vehiclesGroup.add(mesh);
    this.testDriveMesh = mesh;

    this.drivenCategory = vehicle.category;
    this.drive.enterVehicle(vehicle, 0, 4.2, Math.PI / 2);
    this.player.setVisibleMesh(
      vehicle.category === 'moto' && this.cameraRig.mode === 'third_person',
    );
    this.clearFloatingLabels();
  }

  stopTestDrive(): void {
    if (!this.isTestDrivingFlag) return;
    this.drive.exitVehicle();
    this.drivenCategory = null;
    resetCharacterPose(this.player.rig);
    if (this.testDriveMesh) {
      this.vehiclesGroup.remove(this.testDriveMesh);
      disposeObject3D(this.testDriveMesh, this.meshFactory.sharedRegistry);
      this.testDriveMesh = null;
    }
    if (this.testDriveReturnPos) {
      this.player.position.set(
        this.testDriveReturnPos.x,
        0,
        this.testDriveReturnPos.z,
      );
      this.player.rig.root.position.copy(this.player.position);
      this.testDriveReturnPos = null;
    }
    this.isTestDrivingFlag = false;
    this.headlightSpot.intensity = 0;
    this.player.setVisibleMesh(
      this.exploreMode && this.cameraRig.mode === 'third_person',
    );
  }

  exitDrivenVehicle(): void {
    if (this.activeTowDelivery?.manualDrive && this.drive.activeVehicleId === TOW_TRUCK_PSEUDO_VEHICLE.id) {
      this.finishTowDelivery(false);
      return;
    }
    if (this.isTestDrivingFlag) {
      this.stopTestDrive();
      return;
    }
    const vid = this.drive.activeVehicleId;
    if (!vid) return;
    if (!this.isTestDrivingFlag) {
      this.onFuelUpdate?.(vid, Math.round(this.activeDriveFuel), false);
    }
    this.drive.setFuelEmpty(false);
    if (this.nearSpbuWhileDriving) {
      this.nearSpbuWhileDriving = false;
      this.onNearSpbuDuringDrive?.(false);
    }
    this.drivenCategory = null;
    resetCharacterPose(this.player.rig);

    const mesh =
      vid === TOW_TRUCK_PSEUDO_VEHICLE.id
        ? this.world.towTruckGroup
        : this.vehicleMeshesById.get(vid);
    if (mesh) {
      const px = this.drive.position.x;
      const pz = this.drive.position.z;
      const inWorkshopApron = px >= -24 && px <= 4.6 && pz >= -15.5 && pz <= 1.2;
      if (inWorkshopApron) {
        this.parkedOverrides.delete(vid);
        if (vid === TOW_TRUCK_PSEUDO_VEHICLE.id) {
          mesh.position.set(TOW_TRUCK_HOME_SPOT.x, 0, TOW_TRUCK_HOME_SPOT.z);
          mesh.rotation.set(0, TOW_TRUCK_HOME_SPOT.ry, 0);
        }
      } else {
        this.parkedOverrides.set(vid, {
          x: px,
          z: pz,
          ry: this.drive.heading,
        });
      }
      if (vid === TOW_TRUCK_PSEUDO_VEHICLE.id) {
        const cabDriver = mesh.userData.cabDriverGroup as THREE.Group | undefined;
        if (cabDriver) cabDriver.visible = false;
      }
      const rig = mesh.userData.rig as VehiclePartsRig | undefined;
      if (rig && rig.hasDoors) {
        if (rig.rightDoorPivot) {
          rig.doorOpenRight = 1.0;
          rig.targetDoorRight = 0;
        } else if (rig.leftDoorPivot) {
          rig.doorOpenLeft = 1.0;
          rig.targetDoorLeft = 0;
        }
      }
    }

    const parkedX = this.drive.position.x;
    const parkedZ = this.drive.position.z;
    const parkedHeading = this.drive.heading;
    const { exitX, exitZ } = this.drive.exitVehicle();
    const safePos = resolveCircleCollisions(
      exitX,
      exitZ,
      PLAYER_RADIUS,
      this.world.staticColliders,
      this.world.worldBounds,
    );
    this.player.position.set(safePos.x, 0, safePos.z);
    this.player.rig.root.position.copy(this.player.position);

    if (mesh && vid !== TOW_TRUCK_PSEUDO_VEHICLE.id) {
      mesh.position.set(parkedX, 0.04, parkedZ);
      mesh.rotation.y = parkedHeading;
      const vehicle = this.ownedVehiclesById.get(vid);
      const collider = this.vehicleCollidersById.get(vid);
      if (vehicle && collider) {
        const halfWidth = vehicle.category === 'moto' ? 0.55 : vehicle.category === 'bus' ? 1.2 : 1.15;
        const halfDepth =
          vehicle.category === 'moto'
            ? 1.1
            : vehicle.category === 'bus'
              ? 2.85
              : vehicle.category === 'truck'
                ? 2.6
                : 2.1;
        const rotated = Math.abs(Math.sin(parkedHeading)) > 0.6;
        const extentX = rotated ? halfDepth : halfWidth;
        const extentZ = rotated ? halfWidth : halfDepth;
        collider.minX = parkedX - extentX;
        collider.maxX = parkedX + extentX;
        collider.minZ = parkedZ - extentZ;
        collider.maxZ = parkedZ + extentZ;
      }
      const target = this.targets.find(
        (item) =>
          (item.kind === 'workshop_vehicle' || item.kind === 'showroom_vehicle') &&
          item.id === vid,
      );
      if (target) {
        target.x = parkedX;
        target.z = parkedZ;
      }
    }

    this.player.setVisibleMesh(
      this.exploreMode && this.cameraRig.mode === 'third_person',
    );
    this.headlightSpot.intensity = 0;
    this.evaluateProximity();
  }

  startNegotiationFocus(npcTargetId: string, mood: NpcAnimationMood = 'talking'): void {
    this.activeNegotiationNpcId = npcTargetId;
    this.negotiationMood = mood;
    this.clearFloatingLabels();
    const rig = this.negotiableNpcsById.get(npcTargetId);
    if (rig) {
      const npcPos = rig.root.position;
      const fwdX = Math.sin(rig.root.rotation.y);
      const fwdZ = Math.cos(rig.root.rotation.y);
      const rightX = fwdZ;
      const rightZ = -fwdX;
      // Frame NPC on the left third so the right-docked compact popup never covers the speaker or speech cloud
      this.negoCamPos.set(
        npcPos.x + fwdX * 2.9 + rightX * 0.65,
        1.82,
        npcPos.z + fwdZ * 2.9 + rightZ * 0.65,
      );
      this.negoCamLook.set(
        npcPos.x + rightX * 0.72,
        1.52,
        npcPos.z + rightZ * 0.72,
      );
    }
  }

  setNegotiationSpeech(
    npcTargetId: string,
    speakerName: string,
    message: string,
    mood: NpcAnimationMood = 'talking',
  ): void {
    this.negotiationMood = mood;
    this.activeSpeechState = {
      npcId: npcTargetId,
      speakerName,
      message,
      mood,
    };
    this.labelsLayer.classList.add('negotiating-front');
    if (this.speechBubbleEl && this.speechNameEl && this.speechTextEl) {
      this.speechBubbleEl.className = `npc-speech-cloud ${mood === 'happy' ? 'happy' : mood === 'annoyed' ? 'annoyed' : ''}`;
      this.speechNameEl.textContent = speakerName;
      this.speechTextEl.textContent = message;
    }
  }

  clearNegotiationSpeech(): void {
    this.activeSpeechState = null;
    this.labelsLayer.classList.remove('negotiating-front');
    if (this.speechBubbleEl) {
      this.speechBubbleEl.style.display = 'none';
    }
  }

  setNegotiationMood(mood: NpcAnimationMood): void {
    this.negotiationMood = mood;
    if (this.activeSpeechState) {
      this.activeSpeechState.mood = mood;
      if (this.speechBubbleEl) {
        this.speechBubbleEl.className = `npc-speech-cloud ${mood === 'happy' ? 'happy' : mood === 'annoyed' ? 'annoyed' : ''}`;
      }
    }
  }

  stopNegotiationFocus(): void {
    this.activeNegotiationNpcId = null;
    this.negotiationMood = 'idle';
    this.clearNegotiationSpeech();
  }

  startCustomerVehicleDeparture(
    offerId: string,
    vehicleId: string,
    customerName: string,
  ): void {
    const vehicle = this.ownedVehiclesById.get(vehicleId);
    const mesh = this.vehicleMeshesById.get(vehicleId);
    const customer = this.negotiableNpcsById.get(offerId);
    if (!vehicle || !mesh || !customer || vehicle.location !== 'showroom') return;

    const heading = mesh.rotation.y;
    const side = vehicle.category === 'bus' ? -1 : 1;
    const doorSide = vehicle.category === 'moto'
      ? null
      : vehicle.category === 'bus'
        ? 'left'
        : 'right';
    const sideX = Math.cos(heading) * side;
    const sideZ = -Math.sin(heading) * side;
    const forwardX = Math.sin(heading);
    const forwardZ = Math.cos(heading);
    const vehicleRig = mesh.userData.rig as VehiclePartsRig | undefined;
    const cameraFollow = this.activeNegotiationNpcId === offerId;
    const seatOffset = vehicle.category === 'moto' ? 0 : 0.38;
    const seatTarget = {
      x: mesh.position.x + sideX * seatOffset + forwardX * 0.1,
      y: vehicle.category === 'moto'
        ? Math.max(0.18, (vehicleRig?.motoSaddleY ?? 0.82) - 0.56)
        : 0,
      z: mesh.position.z + sideZ * seatOffset + forwardZ * 0.1,
    };
    const walkTarget = {
      x: mesh.position.x + sideX * 0.82,
      z: mesh.position.z + sideZ * 0.82,
    };
    const fallbackExitRoute = [
      { x: mesh.position.x + forwardX * 8, z: mesh.position.z + forwardZ * 8 },
      { x: mesh.position.x + forwardX * 16, z: mesh.position.z + forwardZ * 16 },
    ];

    customer.root.name = `${customerName} · Pembeli`;
    customer.root.visible = true;
    this.saleDepartureGroup.add(mesh, customer.root);
    this.walkingNpcs.delete(offerId);
    this.walkingNpcProgress.delete(offerId);
    this.arrivedBuyerOfferIds.delete(offerId);
    this.activeNegotiationNpcId = null;
    this.negotiableNpcsById.delete(offerId);
    this.vehicleMeshesById.delete(vehicleId);
    this.ownedVehiclesById.delete(vehicleId);

    this.saleDepartures.push({
      vehicle,
      mesh,
      customer,
      phase: 'approach',
      elapsed: 0,
      doorSide,
      cameraFollow,
      walkTarget,
      seatTarget,
      exitRoute: (this.buyerExitRoutesByOfferId.get(offerId) ?? fallbackExitRoute)
        .map((point) => ({ ...point })),
      exitIndex: 0,
    });
  }

  previewVehiclePaint(
    vehicleId: string,
    colorHex: string,
    finish: 'gloss' | 'matte',
  ): void {
    const mesh = this.vehicleMeshesById.get(vehicleId);
    const rig = mesh?.userData.rig as VehiclePartsRig | undefined;
    if (!rig?.paintMat) return;
    rig.paintMat.color.set(colorHex);
    rig.paintMat.roughness = finish === 'matte' ? 0.82 : 0.24;
    rig.paintMat.metalness = finish === 'matte' ? 0.15 : 0.55;
    rig.paintMat.needsUpdate = true;
  }

  clearVehiclePaintPreview(vehicleId: string): void {
    const v = this.ownedVehiclesById.get(vehicleId);
    const mesh = this.vehicleMeshesById.get(vehicleId);
    const rig = mesh?.userData.rig as VehiclePartsRig | undefined;
    if (!v || !rig?.paintMat) return;
    const paintScore = (v.cond.paint + v.cond.clean) / 200;
    rig.paintMat.color.set(v.color || '#dc2626');
    rig.paintMat.roughness =
      v.finish === 'matte' ? 0.82 : clamp(0.72 - paintScore * 0.52, 0.16, 0.78);
    rig.paintMat.metalness =
      v.finish === 'matte' ? 0.15 : clamp(0.15 + paintScore * 0.45, 0.12, 0.65);
    rig.paintMat.needsUpdate = true;
  }

  triggerWorkshopEffect(
    vehicleId: string,
    kind: 'repair' | 'paint' | 'clean',
    component: ComponentKey = kind === 'paint' ? 'paint' : kind === 'clean' ? 'clean' : 'engine',
  ): void {
    const mesh = this.vehicleMeshesById.get(vehicleId);
    if (!mesh) return;

    if (kind === 'repair') {
      this.workshopLiftTargets.set(vehicleId, 1.12);
      if (typeof window !== 'undefined') {
        window.setTimeout(() => {
          this.workshopLiftTargets.set(vehicleId, 0);
        }, 2100);
      }
    }

    const color =
      kind === 'paint' ? 0xf59e0b : kind === 'clean' ? 0x38bdf8 : 0xfbbf24;
    const group = new THREE.Group();
    const geo = new THREE.DodecahedronGeometry(0.16, 0);
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.85,
    });

    for (let i = 0; i < 10; i++) {
      const puff = new THREE.Mesh(geo, mat);
      const angle = (i / 10) * Math.PI * 2;
      puff.position.set(
        mesh.position.x + Math.cos(angle) * 1.4,
        0.7 + (i % 3) * 0.35,
        mesh.position.z + Math.sin(angle) * 1.4,
      );
      puff.userData.vx = Math.cos(angle) * 0.8;
      puff.userData.vz = Math.sin(angle) * 0.8;
      group.add(puff);
    }

    this.effectsGroup.add(group);
    this.particleBursts.push({ group, age: 0, maxAge: 1.05 });

    const workerId: StaffId | null =
      kind === 'clean' || kind === 'paint'
        ? this.staffRigsById.has('staff_detailer')
          ? 'staff_detailer'
          : this.staffRigsById.has('staff_mechanic')
            ? 'staff_mechanic'
            : null
        : this.staffRigsById.has('staff_mechanic')
          ? 'staff_mechanic'
          : null;
    if (workerId) this.enqueueStaffWork(workerId, vehicleId, component);
  }

  private enqueueStaffWork(
    staffId: StaffId,
    vehicleId: string,
    component: ComponentKey,
    action: 'repair' | 'delivery' = 'repair',
  ): void {
    const vehicleMesh = this.vehicleMeshesById.get(vehicleId);
    if (!vehicleMesh || !this.staffRigsById.has(staffId)) return;
    const statusEl = document.createElement('div');
    statusEl.className = 'staff-work-label';
    this.labelsLayer.appendChild(statusEl);
    const side = staffId === 'staff_detailer' ? -1 : 1;
    this.staffWorkQueue.push({
      staffId,
      vehicleId,
      component,
      action,
      stage: 'walk',
      stageElapsed: 0,
      targetX: vehicleMesh.position.x + side * 1.35,
      targetZ: vehicleMesh.position.z + 0.75,
      statusEl,
    });
    this.updateStaffWorkLabels();
  }

  private updateStaffWorkLabels(): void {
    const queuePositions = new Map<StaffWorkOrder, number>();
    const pendingCounts = new Map<StaffId, number>();
    for (const job of this.staffWorkQueue) {
      const position = (pendingCounts.get(job.staffId) ?? 0) + 1;
      pendingCounts.set(job.staffId, position);
      queuePositions.set(job, position);
    }

    for (const job of [...this.activeStaffWork.values(), ...this.staffWorkQueue]) {
      const mesh = this.vehicleMeshesById.get(job.vehicleId);
      if (!mesh) {
        job.statusEl.style.display = 'none';
        continue;
      }
      let stageText = '';
      if (this.activeStaffWork.get(job.staffId) !== job) {
        stageText = `Antrian bengkel · #${queuePositions.get(job) ?? 1}`;
      } else {
        const label = COMPONENT_LABELS[job.component];
        stageText = job.action === 'delivery'
          ? job.stage === 'walk' ? 'Sopir menuju kendaraan' :
            job.stage === 'inspect' ? 'Menyiapkan kendaraan' :
            job.stage === 'work' ? 'Pengantaran kendaraan' :
            job.stage === 'test' ? 'Serah terima kendaraan' :
            'Kembali ke pos'
          : job.stage === 'walk' ? 'Mekanik menuju kendaraan' :
            job.stage === 'inspect' ? `Memeriksa ${label}` :
            job.stage === 'work' ? `Mengerjakan ${label}` :
            job.stage === 'test' ? 'Tes hasil pekerjaan' :
            'Kembali ke pos';
      }
      this.scratchVec
        .set(mesh.position.x, mesh.position.y + 2.6, mesh.position.z)
        .project(this.cameraRig.camera);
      if (this.scratchVec.z > 1) {
        job.statusEl.style.display = 'none';
        continue;
      }
      const sx = (this.scratchVec.x * 0.5 + 0.5) * this.viewportW;
      const sy = (-this.scratchVec.y * 0.5 + 0.5) * this.viewportH;
      job.statusEl.style.display = 'block';
      job.statusEl.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
      job.statusEl.textContent = stageText;
    }
  }

  private buildStaffShiftRoute(staffId: StaffId): { x: number; z: number }[] {
    const home = { x: this.world.playerHomeSpot.x, z: this.world.playerHomeSpot.z };
    const work = this.staffHomePositions.get(staffId);
    if (!work) return [home];

    const route = [home, { x: 48, z: -37.1 }, { x: 48, z: -26 }, { x: 28, z: -26 }];
    if (staffId === 'staff_mechanic') {
      route.push({ x: -26.5, z: -26 }, { x: -26.5, z: -2.2 }, { x: -17, z: -2.2 }, { x: -17, z: -6.2 });
    } else if (staffId === 'staff_detailer') {
      route.push({ x: -26.5, z: -26 }, { x: -26.5, z: -2.2 }, { x: -13.7, z: -2.2 }, { x: -13.7, z: -6.2 });
    } else if (staffId === 'staff_accountant') {
      route.push({ x: -26.5, z: -26 }, { x: -26.5, z: 4.2 }, { x: -4.1, z: 4.2 }, { x: -4.1, z: -6.2 });
    } else if (staffId === 'staff_stock_manager') {
      route.push({ x: -26.5, z: -26 }, { x: -26.5, z: 27.5 }, { x: -19.7, z: 27.5 });
    } else if (staffId === 'staff_driver') {
      route.push({ x: 28, z: 27.5 }, { x: 10.8, z: 27.5 });
    } else if (staffId === 'staff_photographer') {
      route.push({ x: 28, z: 4.2 }, { x: 20, z: 4.2 }, { x: 20, z: -0.5 }, { x: 14.8, z: -0.5 });
    } else if (staffId === 'staff_security') {
      route.push({ x: 28, z: 4.2 }, { x: 16.8, z: 4.2 });
    } else {
      route.push({ x: 28, z: 4.2 }, { x: 7.2, z: 4.2 });
    }
    route.push({ x: work.x, z: work.z });
    return route;
  }

  private beginStaffShift(opening: boolean): void {
    if (this.staffShiftOpen === opening) return;
    this.staffShiftOpen = opening;

    if (!opening) {
      for (let index = this.staffWorkQueue.length - 1; index >= 0; index--) {
        const job = this.staffWorkQueue[index];
        if (!job) continue;
        if (this.activeStaffWork.has(job.staffId)) continue;
        this.staffWorkQueue.splice(index, 1);
        if (job.statusEl.parentElement === this.labelsLayer) {
          this.labelsLayer.removeChild(job.statusEl);
        }
      }
    }

    for (const [staffId, rig] of this.staffRigsById) {
      const route = this.buildStaffShiftRoute(staffId);
      if (!opening) route.reverse();
      if (opening && !rig.root.visible) {
        rig.root.position.set(this.world.playerHomeSpot.x, 0, this.world.playerHomeSpot.z);
      }
      route[0] = { x: rig.root.position.x, z: rig.root.position.z };
      rig.root.visible = true;
      this.staffCommutes.set(staffId, {
        destination: opening ? 'work' : 'home',
        waypoints: route,
        nextWaypoint: 1,
      });
    }
  }

  private stepStaffCommutes(dt: number, elapsed: number): void {
    for (const [staffId, commute] of this.staffCommutes) {
      if (this.activeStaffWork.has(staffId)) continue;
      const rig = this.staffRigsById.get(staffId);
      if (!rig) {
        this.staffCommutes.delete(staffId);
        continue;
      }
      const waypoint = commute.waypoints[commute.nextWaypoint];
      if (!waypoint) {
        this.staffCommutes.delete(staffId);
        resetCharacterPose(rig);
        if (commute.destination === 'home') {
          rig.root.position.set(this.world.playerHomeSpot.x, 0, this.world.playerHomeSpot.z);
          rig.root.visible = false;
        } else {
          const work = this.staffHomePositions.get(staffId);
          if (work) rig.root.position.set(work.x, 0, work.z);
        }
        this.staffLastPositions.set(staffId, {
          x: rig.root.position.x,
          z: rig.root.position.z,
          ry: rig.root.rotation.y,
        });
        continue;
      }

      const dx = waypoint.x - rig.root.position.x;
      const dz = waypoint.z - rig.root.position.z;
      const distance = Math.hypot(dx, dz);
      if (distance <= 0.2) {
        rig.root.position.set(waypoint.x, 0, waypoint.z);
        commute.nextWaypoint += 1;
        continue;
      }
      const step = Math.min(distance, 2.8 * dt);
      rig.root.position.x += (dx / distance) * step;
      rig.root.position.z += (dz / distance) * step;
      rig.root.rotation.y = Math.atan2(dx, dz);
      animateCharacterWalk(rig, 0.9, elapsed);
    }
  }

  private syncStaffInteractionTargets(): void {
    for (const [staffId, rig] of this.staffRigsById) {
      const targetId = `staff:${staffId}`;
      const targetIndex = this.targets.findIndex(
        (target) => target.kind === 'staff_npc' && target.staffId === staffId,
      );
      if (!rig.root.visible) {
        if (targetIndex >= 0) this.targets.splice(targetIndex, 1);
        continue;
      }
      const profile = STAFF_ROLES.find((item) => item.id === staffId);
      const label = profile ? `${profile.name} · ${profile.role}` : staffId;
      const target: InteractionTarget = {
        kind: 'staff_npc',
        id: targetId,
        staffId,
        label,
        actionText: profile ? `Tanya Saran ${profile.name}` : 'Konsultasi Staf',
        x: rig.root.position.x,
        z: rig.root.position.z,
        radius: 3.5,
      };
      if (targetIndex >= 0) this.targets[targetIndex] = target;
      else this.targets.push(target);
    }
  }

  private stepBusinessShutters(dt: number): void {
    const open =
      this.dayNight.hour >= BUSINESS_OPEN_HOUR &&
      this.dayNight.hour < BUSINESS_CLOSE_HOUR;
    for (const shutter of this.world.animatedShutters) {
      const closedY = Number(shutter.userData.closedY);
      const openY = Number(shutter.userData.openY);
      if (!Number.isFinite(closedY) || !Number.isFinite(openY)) continue;
      const targetY = open ? openY : closedY;
      const distance = targetY - shutter.position.y;
      const maxStep = dt * 1.8;
      if (Math.abs(distance) <= maxStep) {
        shutter.position.y = targetY;
      } else {
        shutter.position.y += Math.sign(distance) * maxStep;
      }
    }
  }

  private stepStaffWork(dt: number, elapsed: number): void {
    const shiftOpen =
      this.dayNight.hour >= BUSINESS_OPEN_HOUR &&
      this.dayNight.hour < BUSINESS_CLOSE_HOUR;
    this.beginStaffShift(shiftOpen);
    this.staffGreetingSeconds = Math.max(0, this.staffGreetingSeconds - dt);
    this.stepStaffCommutes(dt, elapsed);
    this.syncStaffInteractionTargets();
    for (const [staffId, rig] of this.staffRigsById) {
      if (this.activeStaffWork.has(staffId) || this.staffCommutes.has(staffId) || !this.staffShiftOpen) continue;
      if (!rig.root.visible) continue;
      if (staffId === 'staff_sales' && this.staffGreetingSeconds > 0) {
        animateCharacterStaffGreeting(rig, elapsed, this.staffGreetingSpeed);
      } else {
        animateCharacterStaffIdle(rig, staffId as StaffAnimationRole, elapsed, this.staffHomePositions.get(staffId)?.x);
      }
    }

    for (const staffId of this.staffRigsById.keys()) {
      if (!this.staffShiftOpen || this.activeStaffWork.has(staffId) || this.staffCommutes.has(staffId)) continue;
      const queuedIndex = this.staffWorkQueue.findIndex((job) => job.staffId === staffId);
      if (queuedIndex >= 0) {
        const [job] = this.staffWorkQueue.splice(queuedIndex, 1);
        if (job) this.activeStaffWork.set(staffId, job);
      }
    }

    for (const [staffId, job] of this.activeStaffWork) {
      const rig = this.staffRigsById.get(staffId);
      const vehicle = this.vehicleMeshesById.get(job.vehicleId);
      if (!rig || !vehicle) {
        this.finishStaffWork(job);
        continue;
      }
      job.stageElapsed += dt;

      if (job.stage === 'walk' || job.stage === 'return') {
        const home = this.staffHomePositions.get(staffId);
        const tx = job.stage === 'walk' ? job.targetX : home?.x ?? rig.root.position.x;
        const tz = job.stage === 'walk' ? job.targetZ : home?.z ?? rig.root.position.z;
        const dx = tx - rig.root.position.x;
        const dz = tz - rig.root.position.z;
        const distance = Math.hypot(dx, dz);
        if (distance < 0.18) {
          rig.root.position.x = tx;
          rig.root.position.z = tz;
          if (job.stage === 'walk') {
            job.stage = 'inspect';
            job.stageElapsed = 0;
            rig.root.rotation.y = Math.atan2(vehicle.position.x - tx, vehicle.position.z - tz);
            if (job.action === 'repair') {
              this.workshopLiftTargets.set(job.vehicleId, 1.12);
            }
            if (
              job.action === 'repair' &&
              (job.component === 'engine' || job.component === 'electrical')
            ) {
              this.setVehiclePartsOpen(job.vehicleId, { hood: true });
            }
          } else {
            this.finishStaffWork(job);
          }
        } else {
          const step = Math.min(distance, 3.4 * dt);
          rig.root.position.x += (dx / distance) * step;
          rig.root.position.z += (dz / distance) * step;
          rig.root.rotation.y = Math.atan2(dx, dz);
          rig.root.position.y = 0;
          animateCharacterWalk(rig, 0.82, elapsed);
        }
      } else if (job.stage === 'inspect') {
        rig.root.position.y = 0;
        rig.head.rotation.x = 0.2 + Math.sin(elapsed * 2.6) * 0.04;
        rig.leftArm.rotation.x = -0.35;
        rig.rightArm.rotation.x = -0.35;
        if (job.stageElapsed >= 0.55) {
          job.stage = 'work';
          job.stageElapsed = 0;
        }
      } else if (job.stage === 'work') {
        if (job.action === 'delivery') {
          animateCharacterStaffGreeting(rig, elapsed, 3.8);
        } else {
          animateCharacterRepair(rig, job.component, elapsed);
        }
        if (job.stageElapsed >= 1.35) {
          job.stage = 'test';
          job.stageElapsed = 0;
        }
      } else if (job.stage === 'test') {
        rig.root.position.y = 0;
        rig.head.rotation.x = Math.sin(elapsed * 5) * 0.08;
        rig.leftArm.rotation.x = -0.25;
        rig.rightArm.rotation.x = -0.25;
        if (job.stageElapsed >= 0.6) {
          if (job.action === 'repair') {
            this.workshopLiftTargets.set(job.vehicleId, 0);
          }
          if (
            job.action === 'repair' &&
            (job.component === 'engine' || job.component === 'electrical')
          ) {
            this.setVehiclePartsOpen(job.vehicleId, { hood: false });
          }
          job.stage = 'return';
          job.stageElapsed = 0;
        }
      }
    }

    this.updateStaffWorkLabels();
  }

  private finishStaffWork(job: StaffWorkOrder): void {
    if (job.action === 'repair') {
      this.workshopLiftTargets.set(job.vehicleId, 0);
    }
    this.activeStaffWork.delete(job.staffId);
    if (job.statusEl.parentElement === this.labelsLayer) {
      this.labelsLayer.removeChild(job.statusEl);
    }
    const rig = this.staffRigsById.get(job.staffId);
    if (rig) {
      resetCharacterPose(rig);
      rig.root.position.y = 0;
    }
  }

  teleportPlayerTo(
    zone:
      | 'workshop'
      | 'showroom'
      | 'market'
      | 'parts'
      | 'neighborhood'
      | 'auction'
      | 'dealer_moto'
      | 'dealer_truck'
      | 'dealer_bus'
      | 'downtown'
      | 'city_park'
      | 'south_plaza'
      | 'junkyard'
      | 'home',
  ): void {
    if (this.isDriving()) {
      this.exitDrivenVehicle();
    }
    if (zone === 'home') {
      this.player.position.set(
        this.world.playerHomeSpot.x,
        0,
        this.world.playerHomeSpot.z,
      );
      this.player.facingYaw = this.world.playerHomeSpot.ry;
      this.player.rig.root.rotation.y = this.world.playerHomeSpot.ry;
    } else if (zone === 'workshop') {
      this.player.position.set(-10.5, 0, -5.8);
    } else if (zone === 'showroom') {
      this.player.position.set(14.8, 0, 0.2);
    } else if (zone === 'market') {
      this.player.position.set(11.0, 0, 7.6);
    } else if (zone === 'parts') {
      this.player.position.set(-16.5, 0, 10.6);
    } else if (zone === 'neighborhood') {
      this.player.position.set(40.5, 0, 2.5);
    } else if (zone === 'dealer_moto') {
      this.player.position.set(-11.0, 0, 31.8);
    } else if (zone === 'dealer_truck') {
      this.player.position.set(-46.5, 0, 31.8);
    } else if (zone === 'dealer_bus') {
      this.player.position.set(47.0, 0, 31.8);
    } else if (zone === 'downtown') {
      this.player.position.set(12.0, 0, -56.2);
    } else if (zone === 'city_park') {
      this.player.position.set(-5.5, 0, -38.5);
    } else if (zone === 'south_plaza') {
      this.player.position.set(12.5, 0, 34.0);
    } else if (zone === 'junkyard') {
      this.player.position.set(-31.8, 0, 57.75);
      this.player.facingYaw = -Math.PI / 2;
      this.player.rig.root.rotation.y = -Math.PI / 2;
    } else {
      this.player.position.set(-38.0, 0, 2.5);
    }
    this.player.rig.root.position.copy(this.player.position);
  }

  getMinimapSnapshot(): MinimapSnapshot {
    const px = this.isDriving()
      ? this.drive.position.x
      : this.player.position.x;
    const pz = this.isDriving()
      ? this.drive.position.z
      : this.player.position.z;
    const yaw = this.isDriving()
      ? this.drive.heading
      : this.player.facingYaw;

    const ownedCars: MinimapSnapshot['ownedCars'] = [];
    for (const [id, v] of this.ownedVehiclesById.entries()) {
      const m = this.vehicleMeshesById.get(id);
      if (m && (v.location === 'workshop' || v.location === 'showroom')) {
        ownedCars.push({
          x: m.position.x,
          z: m.position.z,
          location: v.location,
        });
      }
    }

    return {
      playerX: px,
      playerZ: pz,
      playerYaw: yaw,
      isDriving: this.isDriving(),
      ownedCars,
      codSpots: this.targets
        .filter((t) => t.kind === 'cod_vehicle')
        .map((t) => ({ x: t.x, z: t.z })),
      marketCarsCount: this.targets.filter((t) => t.kind === 'market_vehicle')
        .length,
      offersCount: this.targets.filter((t) => t.kind === 'buyer_offer').length,
    };
  }

  private clearGroup(group: THREE.Group): void {
    while (group.children.length > 0) {
      const child = group.children[0];
      if (!child) break;
      group.remove(child);
      disposeObject3D(child, this.meshFactory.sharedRegistry);
    }
  }

  private lastShowroomKey = '';

  syncWorldState(state: GameState, reason?: string): void {
    this.player.setProfile(state.playerProfile);
    const showroomBuilt = state.upgrades.includes('showroom_2');
    const showroomVip = state.upgrades.includes('showroom_3');
    const motoBuilt = state.upgrades.includes('dealer_moto');
    const truckBuilt = state.upgrades.includes('dealer_truck');
    const busBuilt = state.upgrades.includes('dealer_bus');

    this.world.showroomEmptyLotGroup.visible = !showroomBuilt;
    this.world.showroomBuiltBuildingGroup.visible = showroomBuilt;
    this.world.showroomVipGroup.visible = showroomVip;
    this.world.motoDealerEmptyGroup.visible = !motoBuilt;
    this.world.motoDealerBuiltGroup.visible = motoBuilt;
    this.world.truckDealerEmptyGroup.visible = !truckBuilt;
    this.world.truckDealerBuiltGroup.visible = truckBuilt;
    this.world.busDealerEmptyGroup.visible = !busBuilt;
    this.world.busDealerBuiltGroup.visible = busBuilt;

    const signKey = `${state.showroomName}|${showroomVip}`;
    if (signKey !== this.lastShowroomKey) {
      this.lastShowroomKey = signKey;
      this.world.updateShowroomSign(state.showroomName, showroomVip);
    }

    for (const [staffId, rig] of this.staffRigsById) {
      this.staffLastPositions.set(staffId, {
        x: rig.root.position.x,
        z: rig.root.position.z,
        ry: rig.root.rotation.y,
      });
    }
    for (const [id, walk] of this.walkingNpcs.entries()) {
      this.walkingNpcProgress.set(id, {
        x: walk.rig.root.position.x,
        z: walk.rig.root.position.z,
        ry: walk.rig.root.rotation.y,
        waypoints: walk.waypoints.map((w) => ({ ...w })),
      });
    }
    this.lastTowTruckFuel = state.towTruckFuel ?? 100;
    this.world.towTruckGroup.visible =
      Boolean(this.activeTowDelivery) || state.upgrades.includes('tow_truck');
    const cabDriver = this.world.towTruckGroup.userData.cabDriverGroup as THREE.Group | undefined;
    if (cabDriver) {
      cabDriver.visible =
        Boolean(this.activeTowDelivery) ||
        this.drive.activeVehicleId === TOW_TRUCK_PSEUDO_VEHICLE.id;
    }
    this.clearGroup(this.vehiclesGroup);
    this.clearGroup(this.npcsGroup);
    this.vehicleMeshesById.clear();
    this.vehicleBaseY.clear();
    this.workshopLiftTargets.clear();
    this.ownedVehiclesById.clear();
    this.negotiableNpcsById.clear();
    this.npcNamesById.clear();
    this.walkingNpcs.clear();
    this.staffRigsById.clear();
    this.dynamicColliders.length = 0;
    this.vehicleCollidersById.clear();
    this.npcColliderBoxes.length = 0;
    this.targets = [];
    this.buyerExitRoutesByOfferId.clear();

    const pushNpcCollider = (nx: number, nz: number) => {
      const box: AABB2D = {
        minX: nx - 0.36,
        maxX: nx + 0.36,
        minZ: nz - 0.36,
        maxZ: nz + 0.36,
      };
      this.npcColliderBoxes.push(box);
      this.dynamicColliders.push(box);
    };

    const realShadows = this.quality === 'high';

    const driverDeliveries: string[] = [];
    const detailerWork: string[] = [];
    for (const v of state.vehicles) {
      const prevClean = this.lastVehicleClean.get(v.id);
      if (
        reason === 'staff:work_day' &&
        prevClean !== undefined &&
        v.location === 'showroom' &&
        v.cond.clean > prevClean &&
        state.staff.includes('staff_detailer')
      ) {
        detailerWork.push(v.id);
      }
      this.lastVehicleClean.set(v.id, v.cond.clean);
      const prevLoc = this.lastVehicleLocation.get(v.id);
      if (prevLoc && prevLoc !== v.location) {
        this.parkedOverrides.delete(v.id);
        if (state.staff.includes('staff_driver')) driverDeliveries.push(v.id);
      }
      this.lastVehicleLocation.set(v.id, v.location);
      const curWsZone = v.workshopZone ?? 'terrace';
      const prevWsZone = this.lastVehicleWorkshopZone.get(v.id);
      if (prevWsZone && prevWsZone !== curWsZone) {
        this.parkedOverrides.delete(v.id);
      }
      this.lastVehicleWorkshopZone.set(v.id, curWsZone);
    }

    const spawnVehicleAt = (
      v: Vehicle,
      x: number,
      z: number,
      ry: number,
      kind: 'market_vehicle' | 'workshop_vehicle' | 'showroom_vehicle',
      actionText: string,
      subtitle: string,
      spotY = 0,
    ) => {
      const mesh = this.meshFactory.create(v, realShadows);
      const baseY = spotY + 0.04;
      mesh.position.set(x, baseY, z);
      mesh.rotation.y = ry;
      this.vehicleBaseY.set(v.id, baseY);
      const savedOpen = this.vehicleOpenStates.get(v.id);
      const rig = mesh.userData.rig as VehiclePartsRig | undefined;
      if (savedOpen && rig) {
        rig.targetDoorLeft = savedOpen.leftDoor;
        rig.doorOpenLeft = savedOpen.leftDoor;
        rig.targetDoorRight = savedOpen.rightDoor;
        rig.doorOpenRight = savedOpen.rightDoor;
        rig.targetHood = savedOpen.hood;
        rig.hoodOpen = savedOpen.hood;
        rig.targetTrunk = savedOpen.trunk ?? 0;
        rig.trunkOpen = savedOpen.trunk ?? 0;
        if (rig.leftDoorPivot) rig.leftDoorPivot.rotation.y = -rig.doorOpenLeft * 1.05;
        if (rig.rightDoorPivot) rig.rightDoorPivot.rotation.y = rig.doorOpenRight * 1.05;
        if (rig.rearLeftDoorPivot) rig.rearLeftDoorPivot.rotation.y = -rig.doorOpenLeft * 1.05;
        if (rig.rearRightDoorPivot) rig.rearRightDoorPivot.rotation.y = rig.doorOpenRight * 1.05;
        if (rig.hoodPivot) rig.hoodPivot.rotation.x = -rig.hoodOpen * 0.92;
        if (rig.trunkPivot) {
          rig.trunkPivot.rotation.x = rig.trunkIsTailgate
            ? rig.trunkOpen * 1.45
            : -rig.trunkOpen * 1.15;
        }
      }
      this.vehiclesGroup.add(mesh);
      this.vehicleMeshesById.set(v.id, mesh);
      if (this.activeTowDelivery?.vehicleId === v.id) {
        mesh.visible = false;
      }

      const halfW = v.category === 'moto' ? 0.55 : v.category === 'bus' ? 1.2 : 1.15;
      const halfD =
        v.category === 'moto'
          ? 1.1
          : v.category === 'bus'
            ? 2.85
            : v.category === 'truck'
              ? 2.6
              : 2.1;
      const rotated = Math.abs(Math.sin(ry)) > 0.6;
      const colBox: AABB2D = {
        minX: x - (rotated ? halfD : halfW),
        maxX: x + (rotated ? halfD : halfW),
        minZ: z - (rotated ? halfW : halfD),
        maxZ: z + (rotated ? halfW : halfD),
      };
      this.dynamicColliders.push(colBox);
      this.vehicleCollidersById.set(v.id, colBox);

      this.targets.push({
        kind,
        id: v.id,
        label: subtitle,
        actionText,
        x,
        z,
        radius: v.category === 'truck' || v.category === 'bus' ? 4.3 : 3.4,
      });
    };

    // 1. Market vehicles + Seller NPCs
    const marketList = state.marketListings.slice(
      0,
      this.world.marketSpots.length,
    );
    marketList.forEach((v, idx) => {
      const spot = this.world.marketSpots[idx];
      if (!spot) return;
      spawnVehicleAt(
        v,
        spot.x,
        spot.z,
        spot.ry,
        'market_vehicle',
        `Inspeksi & Nego ${v.name}`,
        `${v.name} · ${formatIDR(v.askingPrice)}`,
      );

      const sellerX = spot.x + 1.65;
      const sellerZ = spot.z + (spot.z < 15 ? 0.9 : -0.9);
      const sellerName =
        v.marketNegotiation?.sellerName ??
        pickDeterministicMarketSeller(v.id).name;
      const sellerRig = createCharacterRig(
        resolveNpcAppearance(sellerName, NPC_COLORS[idx % NPC_COLORS.length]!),
      );
      sellerRig.root.position.set(sellerX, 0, sellerZ);
      sellerRig.root.rotation.y = Math.atan2(spot.x - sellerX, spot.z - sellerZ);
      this.npcsGroup.add(sellerRig.root);
      this.negotiableNpcsById.set(v.id, sellerRig);
      this.npcNamesById.set(v.id, `${sellerName} · Penjual`);
    });

    // 2. Workshop vehicles: 2 Indoor Lift Bays vs Expanded Open Terrace Queue
    const allWsList = state.vehicles.filter((v) => v.location === 'workshop');
    const bayVehicles = allWsList
      .filter((v) => v.workshopZone === 'bay')
      .slice(0, this.world.workshopLiftSpots.length);
    const terraceVehicles = allWsList.filter(
      (v) => !bayVehicles.some((b) => b.id === v.id),
    );

    bayVehicles.forEach((v, idx) => {
      this.ownedVehiclesById.set(v.id, v);
      const override = this.parkedOverrides.get(v.id);
      const spot = override ?? this.world.workshopLiftSpots[idx];
      if (!spot) return;
      const overall = calcOverallCondition(v.cond, v.category);
      const statusTag = overall >= 85 ? 'Siap Pajang' : `Lift Bay ${idx + 1}`;
      spawnVehicleAt(
        v,
        spot.x,
        spot.z,
        spot.ry,
        'workshop_vehicle',
        `Perbaiki ${v.name}`,
        `${v.name} · ${overall}% (${statusTag})`,
        override ? 0 : (spot.y ?? 0),
      );
    });

    terraceVehicles.forEach((v, idx) => {
      this.ownedVehiclesById.set(v.id, v);
      const override = this.parkedOverrides.get(v.id);
      const spot =
        override ??
        this.world.workshopTerraceSpots[
          idx % this.world.workshopTerraceSpots.length
        ];
      if (!spot) return;
      const overall = calcOverallCondition(v.cond, v.category);
      const statusTag = overall >= 85 ? 'Siap Pajang' : `Antrean Teras #${idx + 1}`;
      spawnVehicleAt(
        v,
        spot.x,
        spot.z,
        spot.ry,
        'workshop_vehicle',
        `Cek / Masukkan ${v.name}`,
        `${v.name} · ${overall}% (${statusTag})`,
        override ? 0 : (spot.y ?? 0),
      );
    });

    // 3. Showroom vehicles + Specialized Branch Dealerships + Buyer NPCs
    const srList = state.vehicles.filter((v) => v.location === 'showroom');
    let mainIdx = 0;
    let motoIdx = 0;
    let truckIdx = 0;
    let busIdx = 0;
    let newBuyerArrivals = 0;
    let greetingSpeed = 8;

    srList.forEach((v, idx) => {
      const override = this.parkedOverrides.get(v.id);
      let assignedSpot = override;
      let entryX = 14.5;
      let entryZ = 0.8;

      if (!assignedSpot) {
        if (v.category === 'moto' && motoBuilt && motoIdx < this.world.motoDealerSpots.length) {
          assignedSpot = this.world.motoDealerSpots[motoIdx++];
          entryX = -11.0;
          entryZ = 32.0;
        } else if (v.category === 'truck' && truckBuilt && truckIdx < this.world.truckDealerSpots.length) {
          assignedSpot = this.world.truckDealerSpots[truckIdx++];
          entryX = -46.5;
          entryZ = 32.0;
        } else if (v.category === 'bus' && busBuilt && busIdx < this.world.busDealerSpots.length) {
          assignedSpot = this.world.busDealerSpots[busIdx++];
          entryX = 47.0;
          entryZ = 32.0;
        } else if (mainIdx < this.world.showroomSpots.length) {
          assignedSpot = this.world.showroomSpots[mainIdx++];
        }
      }
      if (!assignedSpot) return;
      const spot = assignedSpot;

      this.ownedVehiclesById.set(v.id, v);
      const offers = state.offers.filter((o) => o.vehicleId === v.id);
      const statusTag =
        offers.length > 0
          ? `${offers.length} Penawar`
          : v.listed
            ? 'Dijual'
            : 'Belum Dipajang';
      spawnVehicleAt(
        v,
        spot.x,
        spot.z,
        spot.ry,
        'showroom_vehicle',
        `Kelola Harga ${v.name}`,
        `${v.name} · ${formatIDR(v.askingPrice)} · ${statusTag}`,
        override ? 0 : (spot.y ?? 0),
      );
      offers.forEach((off, oIdx) => {
        const isRaisedLift = !override && Boolean(spot.y && spot.y > 0);
        // Form an orderly spaced queue line for buyers approaching the same unit
        const npcX = isRaisedLift
          ? spot.x - 0.8 + oIdx * 1.45
          : spot.x + (oIdx === 0 ? -1.85 : -1.85 - oIdx * 1.25);
        const npcZ = isRaisedLift
          ? spot.z + 2.85 + oIdx * 0.9
          : spot.z + (spot.z > 25 ? -1.4 : 1.3) + (spot.z > 25 ? -oIdx * 0.85 : oIdx * 0.85);
        const npc: CharacterRig = createCharacterRig(
          resolveNpcAppearance(
            off.customerName,
            NPC_COLORS[(idx + oIdx) % NPC_COLORS.length]!,
          ),
        );
        const approachFromEast = Boolean(off.isOnlineOrder) || oIdx % 2 === 1;
        const streetSideX = approachFromEast
          ? entryX + 13.5 + oIdx * 1.5
          : entryX - 13.5 - oIdx * 1.5;
        const streetSideZ = entryZ > 20 ? 29.0 : 2.8;
        const entryPoint = {
          x: entryX + (approachFromEast ? 1.0 : -1.0) - oIdx * 0.45,
          z: entryZ + (entryZ > 20 ? -oIdx * 0.6 : oIdx * 0.6),
        };
        this.buyerExitRoutesByOfferId.set(off.id, [
          entryPoint,
          { x: streetSideX, z: streetSideZ },
        ]);
        const hasArrived = this.arrivedBuyerOfferIds.has(off.id);
        const inFlightWalk = this.walkingNpcProgress.get(off.id);

        if (!hasArrived) {
          const buyerStyle = off.customerType.toLowerCase();
          greetingSpeed = buyerStyle.includes('kolektor') ? 10 : buyerStyle.includes('pedagang') ? 7 : 8;
          if (inFlightWalk && inFlightWalk.waypoints.length > 0) {
            npc.root.position.set(inFlightWalk.x, 0, inFlightWalk.z);
            npc.root.rotation.y = inFlightWalk.ry;
            this.walkingNpcs.set(off.id, {
              rig: npc,
              waypoints: inFlightWalk.waypoints.map((w) => ({ ...w })),
              faceX: spot.x,
              faceZ: spot.z,
              name: `${off.customerName} · Pembeli`,
            });
          } else {
            newBuyerArrivals += 1;
            npc.root.position.set(streetSideX, 0, streetSideZ);
            this.walkingNpcs.set(off.id, {
              rig: npc,
              waypoints: [
                entryPoint,
                { x: npcX, z: npcZ },
              ],
              faceX: spot.x,
              faceZ: spot.z,
              name: `${off.customerName} · Pembeli`,
            });
          }
        } else {
          npc.root.position.set(npcX, 0, npcZ);
          npc.root.rotation.y = Math.atan2(
            spot.x - npcX,
            spot.z - npcZ,
          );
          pushNpcCollider(npcX, npcZ);
        }

        this.npcsGroup.add(npc.root);
        this.negotiableNpcsById.set(off.id, npc);
        this.npcNamesById.set(off.id, `${off.customerName} · Pembeli`);

        this.targets.push({
          kind: 'buyer_offer',
          id: off.id,
          vehicleId: v.id,
          label: `${off.customerName} (${formatIDR(off.offerPrice)})`,
          actionText: `Negosiasi: ${off.customerName}`,
          x: npcX,
          z: npcZ,
          radius: 2.9,
        });
      });
    });

    // 3B. Parked Mobil Derek (Freely Drivable anytime once purchased)
    if (state.upgrades.includes('tow_truck') && !this.activeTowDelivery) {
      const towSpot =
        this.parkedOverrides.get(TOW_TRUCK_PSEUDO_VEHICLE.id) ?? TOW_TRUCK_HOME_SPOT;
      if (this.drive.activeVehicleId !== TOW_TRUCK_PSEUDO_VEHICLE.id) {
        this.world.towTruckGroup.position.set(towSpot.x, 0, towSpot.z);
        this.world.towTruckGroup.rotation.set(0, towSpot.ry, 0);
      }
      this.ownedVehiclesById.set(
        TOW_TRUCK_PSEUDO_VEHICLE.id,
        TOW_TRUCK_PSEUDO_VEHICLE,
      );
      this.vehicleMeshesById.set(
        TOW_TRUCK_PSEUDO_VEHICLE.id,
        this.world.towTruckGroup,
      );

      const rotated = Math.abs(Math.sin(towSpot.ry)) > 0.6;
      const halfW = 1.25;
      const halfD = 2.95;
      const towBox: AABB2D = {
        minX: towSpot.x - (rotated ? halfD : halfW),
        maxX: towSpot.x + (rotated ? halfD : halfW),
        minZ: towSpot.z - (rotated ? halfW : halfD),
        maxZ: towSpot.z + (rotated ? halfW : halfD),
      };
      this.dynamicColliders.push(towBox);
      this.vehicleCollidersById.set(TOW_TRUCK_PSEUDO_VEHICLE.id, towBox);

      this.targets.push({
        kind: 'tow_truck_parked',
        id: TOW_TRUCK_PSEUDO_VEHICLE.id,
        label: 'Mobil Derek Bengkel',
        actionText: 'Kemudikan Mobil Derek',
        x: towSpot.x,
        z: towSpot.z,
        radius: 4.3,
      });
    }

    // 4. Static NPCs & Hired Staff
    const partsClerk = createCharacterRig({
      gender: 'male',
      ageGroup: 'adult',
      shirtColor: 0x2563eb,
      pantsColor: 0x1e293b,
      hairStyle: 'short',
      clothing: 'vest',
      glasses: true,
      hatColor: 0x1e293b,
      accessory: 'watch',
    });
    partsClerk.root.position.set(
      this.world.partsClerkSpot.x,
      0,
      this.world.partsClerkSpot.z,
    );
    partsClerk.root.rotation.y = this.world.partsClerkSpot.ry;
    this.npcsGroup.add(partsClerk.root);

    const marketDealer = createCharacterRig({
      gender: 'male',
      ageGroup: 'senior',
      shirtColor: 0x059669,
      pantsColor: 0x0f172a,
      hairStyle: 'bald_sides',
      hairColor: 0xcbd5e1,
      clothing: 'suit',
      tieColor: 0xf59e0b,
      glasses: true,
      beard: true,
      accessory: 'briefcase',
      hatColor: null,
    });
    marketDealer.root.position.set(
      this.world.marketDealerSpot.x,
      0,
      this.world.marketDealerSpot.z,
    );
    marketDealer.root.rotation.y = this.world.marketDealerSpot.ry;
    this.npcsGroup.add(marketDealer.root);

    const spbuClerk = createCharacterRig({
      gender: 'female',
      ageGroup: 'young',
      shirtColor: 0x10b981,
      pantsColor: 0x1e293b,
      hairStyle: 'hijab',
      hairColor: 0x064e3b,
      clothing: 'casual',
      hatColor: null,
      accessory: 'watch',
    });
    spbuClerk.root.position.set(
      this.world.spbuClerkSpot.x,
      0,
      this.world.spbuClerkSpot.z,
    );
    spbuClerk.root.rotation.y = this.world.spbuClerkSpot.ry;
    this.npcsGroup.add(spbuClerk.root);

    const staffDefinitions: {
      id: StaffId;
      appearance: CharacterAppearance;
      spot: WorldSpot;
    }[] = [
      {
        id: 'staff_mechanic',
        appearance: {
          gender: 'male', ageGroup: 'adult', shirtColor: 0xea580c,
          pantsColor: 0x1e293b, hairStyle: 'short', clothing: 'mechanic_overall',
          beard: true, hatColor: 0x1e293b, accessory: 'wrench',
        },
        spot: this.world.mechanicStaffSpot,
      },
      {
        id: 'staff_sales',
        appearance: {
          gender: 'female', ageGroup: 'young', shirtColor: 0xec4899,
          pantsColor: 0x0f172a, hairStyle: 'ponytail', hairColor: 0x3b2314,
          clothing: 'suit', tieColor: 0xfef3c7, accessory: 'headset', hatColor: null,
        },
        spot: this.world.salesStaffSpot,
      },
      {
        id: 'staff_detailer',
        appearance: {
          gender: 'female', ageGroup: 'adult', shirtColor: 0x0f766e,
          pantsColor: 0x1e293b, hairStyle: 'hijab', hairColor: 0x134e4a,
          clothing: 'vest', accessory: 'sponge', hatColor: null,
        },
        spot: { x: -10.8, z: -10.5, ry: -Math.PI / 2 },
      },
      {
        id: 'staff_accountant',
        appearance: {
          gender: 'male', ageGroup: 'adult', shirtColor: 0x334155,
          pantsColor: 0x0f172a, hairStyle: 'short', clothing: 'suit',
          tieColor: 0x38bdf8, glasses: true, accessory: 'clipboard', hatColor: null,
        },
        spot: { x: -4.8, z: -9.5, ry: 0.35 },
      },
      {
        id: 'staff_stock_manager',
        appearance: {
          gender: 'male', ageGroup: 'adult', shirtColor: 0x0369a1,
          pantsColor: 0x1e293b, hairStyle: 'short', clothing: 'vest',
          glasses: true, accessory: 'inventory_tablet', hatColor: null,
        },
        spot: { x: -19.7, z: 12.5, ry: Math.PI },
      },
      {
        id: 'staff_driver',
        appearance: {
          gender: 'male', ageGroup: 'adult', shirtColor: 0x15803d,
          pantsColor: 0x1e293b, hairStyle: 'pompadour', clothing: 'jacket',
          accessory: 'keys', hatColor: null,
        },
        spot: state.upgrades.includes('tow_truck')
          ? { x: 4.15, z: -2.4, ry: Math.PI }
          : { x: 10.8, z: 12.6, ry: Math.PI },
      },
      {
        id: 'staff_photographer',
        appearance: {
          gender: 'female', ageGroup: 'young', shirtColor: 0x7c3aed,
          pantsColor: 0x1e293b, hairStyle: 'ponytail', clothing: 'casual',
          accessory: 'camera', hatColor: null,
        },
        spot: { x: 11.2, z: -4.6, ry: Math.PI / 2 },
      },
      {
        id: 'staff_security',
        appearance: {
          gender: 'male', ageGroup: 'adult', shirtColor: 0x1e293b,
          pantsColor: 0x0f172a, hairStyle: 'short', clothing: 'vest',
          glasses: true, accessory: 'radio', hatColor: 0x0f172a,
        },
        spot: { x: 16.8, z: 7.2, ry: -Math.PI / 2 },
      },
    ];

    for (const profile of staffDefinitions) {
      if (!state.staff.includes(profile.id)) continue;
      const rig = createCharacterRig(profile.appearance);
      const saved = this.staffLastPositions.get(profile.id);
      const home = this.world.playerHomeSpot;
      rig.root.position.set(saved?.x ?? home.x, 0, saved?.z ?? home.z);
      rig.root.rotation.y = saved?.ry ?? profile.spot.ry;
      rig.root.visible = this.staffShiftOpen || this.staffCommutes.has(profile.id);
      this.npcsGroup.add(rig.root);
      this.staffRigsById.set(profile.id, rig);
      this.staffHomePositions.set(profile.id, profile.spot);
      this.staffLastPositions.set(profile.id, {
        x: rig.root.position.x,
        z: rig.root.position.z,
        ry: rig.root.rotation.y,
      });
      if (this.staffShiftOpen && !saved) {
        rig.root.visible = true;
        this.staffCommutes.set(profile.id, {
          destination: 'work',
          waypoints: this.buildStaffShiftRoute(profile.id),
          nextWaypoint: 1,
        });
      }

      const roleCfg = STAFF_ROLES.find((r) => r.id === profile.id);
      const targetId = `staff:${profile.id}`;
      const displayName = roleCfg ? `${roleCfg.name} · ${roleCfg.role}` : profile.id;
      this.negotiableNpcsById.set(targetId, rig);
      this.npcNamesById.set(targetId, displayName);
      if (rig.root.visible) {
        pushNpcCollider(rig.root.position.x, rig.root.position.z);
      }
      if (rig.root.visible) this.targets.push({
        kind: 'staff_npc',
        id: targetId,
        staffId: profile.id,
        label: displayName,
        actionText: roleCfg ? `Tanya Saran ${roleCfg.name}` : 'Konsultasi Staf',
        x: rig.root.position.x,
        z: rig.root.position.z,
        radius: 3.5,
      });
    }

    if (newBuyerArrivals > 0 && this.staffRigsById.has('staff_sales')) {
      this.staffGreetingSeconds = 1.8;
      this.staffGreetingSpeed = newBuyerArrivals > 1 ? Math.max(9, greetingSpeed) : greetingSpeed;
    }
    for (const vehicleId of driverDeliveries) {
      this.enqueueStaffWork('staff_driver', vehicleId, 'engine', 'delivery');
    }
    for (const vehicleId of detailerWork) {
      this.enqueueStaffWork('staff_detailer', vehicleId, 'clean');
    }

    // 5. Residential Neighborhood parked cars + Homeowners
    const nbrList = state.neighborhoodListings.slice(
      0,
      this.world.neighborhoodCarSpots.length,
    );
    nbrList.forEach((item) => {
      const spot =
        this.world.neighborhoodCarSpots[item.houseIndex] ??
        this.world.neighborhoodCarSpots[0];
      if (!spot) return;

      const mesh = this.meshFactory.create(item.vehicle, realShadows);
      mesh.position.set(spot.x, 0.04, spot.z);
      mesh.rotation.y = spot.ry;
      this.vehiclesGroup.add(mesh);
      this.vehicleMeshesById.set(item.vehicle.id, mesh);

      this.dynamicColliders.push({
        minX: spot.x - 1.15,
        maxX: spot.x + 1.15,
        minZ: spot.z - 2.1,
        maxZ: spot.z + 2.1,
      });

      const ownerX = spot.x - 1.85;
      const ownerZ = spot.z + (spot.z < 0 ? 1.0 : -1.0);
      const ownerRig = createCharacterRig(
        resolveNpcAppearance(item.ownerName, 0x0d9488),
      );
      ownerRig.root.position.set(ownerX, 0, ownerZ);
      ownerRig.root.rotation.y = Math.atan2(spot.x - ownerX, spot.z - ownerZ);
      this.npcsGroup.add(ownerRig.root);
      this.negotiableNpcsById.set(item.id, ownerRig);
      this.npcNamesById.set(item.id, `${item.ownerName} · Pemilik`);

      this.targets.push({
        kind: 'neighborhood_owner',
        id: item.id,
        vehicleId: item.vehicle.id,
        label: `Rumah ${item.ownerName}: ${item.vehicle.name} (${formatIDR(item.askingPrice)})`,
        actionText: `Tawar Mobil ${item.ownerName}`,
        x: (spot.x + ownerX) / 2,
        z: (spot.z + ownerZ) / 2,
        radius: 4.2,
      });
    });

    // 6. Seized-Asset Auction Yard
    const aucList = state.auctionLots
      .filter((a) => !a.sold)
      .slice(0, this.world.auctionCarSpots.length);
    aucList.forEach((lot, idx) => {
      const spot = this.world.auctionCarSpots[idx];
      if (!spot) return;
      const mesh = this.meshFactory.create(lot.vehicle, realShadows);
      mesh.position.set(spot.x, 0.3, spot.z);
      mesh.rotation.y = spot.ry;
      this.vehiclesGroup.add(mesh);
      this.vehicleMeshesById.set(lot.vehicle.id, mesh);

      this.dynamicColliders.push({
        minX: spot.x - 1.4,
        maxX: spot.x + 1.4,
        minZ: spot.z - 2.2,
        maxZ: spot.z + 2.2,
      });

      this.targets.push({
        kind: 'auction_lot',
        id: lot.id,
        vehicleId: lot.vehicle.id,
        label: `LELANG SITAAN: ${lot.vehicle.name} (${formatIDR(lot.currentBid)})`,
        actionText: `Ikut Lelang ${lot.vehicle.name}`,
        x: spot.x,
        z: spot.z,
        radius: 4.5,
      });
    });

    const auctioneer = createCharacterRig({
      gender: 'male',
      ageGroup: 'senior',
      shirtColor: 0x7f1d1d,
      pantsColor: 0x0f172a,
      hairStyle: 'short',
      hairColor: 0xe2e8f0,
      clothing: 'suit',
      tieColor: 0xfbbf24,
      glasses: true,
      beard: true,
      hatColor: 0x0f172a,
      accessory: 'briefcase',
    });
    auctioneer.root.position.set(
      this.world.auctioneerSpot.x,
      0.45,
      this.world.auctioneerSpot.z,
    );
    auctioneer.root.rotation.y = this.world.auctioneerSpot.ry;
    this.npcsGroup.add(auctioneer.root);

    // 6B. Scheduled Medsos COD Meetup Vehicles & Sellers
    const scheduledCod = (state.socialListings ?? []).filter((s) => s.codScheduled);
    scheduledCod.forEach((listing) => {
      const spot =
        this.world.codSpots[listing.locationIndex % this.world.codSpots.length] ??
        this.world.codSpots[0];
      if (!spot) return;

      const mesh = this.meshFactory.create(listing.vehicle, realShadows);
      mesh.position.set(spot.x, 0.04, spot.z);
      mesh.rotation.y = spot.ry;
      this.vehiclesGroup.add(mesh);
      this.vehicleMeshesById.set(listing.vehicle.id, mesh);

      const box: AABB2D = {
        minX: spot.x - 1.4,
        maxX: spot.x + 1.4,
        minZ: spot.z - 2.2,
        maxZ: spot.z + 2.2,
      };
      this.dynamicColliders.push(box);
      this.vehicleCollidersById.set(listing.vehicle.id, box);

      const sellerRig = createCharacterRig(
        resolveNpcAppearance(listing.sellerName, 0x059669),
      );
      const sx = spot.x + 2.2;
      const sz = spot.z + 0.4;
      sellerRig.root.position.set(sx, 0.02, sz);
      sellerRig.root.rotation.y = -Math.PI / 2;
      this.npcsGroup.add(sellerRig.root);
      this.negotiableNpcsById.set(listing.id, sellerRig);
      this.npcNamesById.set(listing.id, listing.sellerName);
      pushNpcCollider(sx, sz);

      this.targets.push({
        kind: 'cod_vehicle',
        id: listing.id,
        listingId: listing.id,
        vehicleId: listing.vehicle.id,
        label: `COD MEDSOS: ${listing.vehicle.name} (${formatIDR(listing.agreedPrice ?? listing.askingPrice)})`,
        actionText: `Temui ${listing.sellerName} (COD)`,
        x: (spot.x + sx) / 2,
        z: (spot.z + sz) / 2,
        radius: 4.6,
      });
    });

    // 6C. Scrapyard / Lapak Mobil Rongsok Lots & Attendant
    const junkLots = (state.junkyardListings ?? []).slice(
      0,
      this.world.junkyardSpots.length,
    );
    junkLots.forEach((lot, idx) => {
      const spot = this.world.junkyardSpots[idx];
      if (!spot) return;

      const mesh = this.meshFactory.create(lot.vehicle, realShadows);
      mesh.position.set(spot.x, 0.04, spot.z);
      mesh.rotation.y = spot.ry;
      this.vehiclesGroup.add(mesh);
      this.vehicleMeshesById.set(lot.vehicle.id, mesh);

      const box: AABB2D = {
        minX: spot.x - 1.4,
        maxX: spot.x + 1.4,
        minZ: spot.z - 2.2,
        maxZ: spot.z + 2.2,
      };
      this.dynamicColliders.push(box);
      this.vehicleCollidersById.set(lot.vehicle.id, box);

      this.targets.push({
        kind: 'junkyard_vehicle',
        id: lot.id,
        listingId: lot.id,
        vehicleId: lot.vehicle.id,
        label: `RONGSOK: ${lot.vehicle.name} (${formatIDR(lot.price)})`,
        actionText: `Cek Rongsok ${lot.vehicle.name}`,
        x: spot.x,
        z: spot.z,
        radius: 4.2,
      });
    });

    const junkClerk = createCharacterRig(
      resolveNpcAppearance('Bang Ujang', 0x78350f),
    );
    junkClerk.root.position.set(
      this.world.junkyardClerkSpot.x,
      0.02,
      this.world.junkyardClerkSpot.z,
    );
    junkClerk.root.rotation.y = this.world.junkyardClerkSpot.ry;
    this.npcsGroup.add(junkClerk.root);
    pushNpcCollider(this.world.junkyardClerkSpot.x, this.world.junkyardClerkSpot.z);

    // 7. World anchors
    for (const anchor of this.world.anchors) {
      if (anchor.id === 'build_showroom' && showroomVip) continue;
      if (anchor.id === 'build_dealer_moto' && motoBuilt) continue;
      if (anchor.id === 'build_dealer_truck' && truckBuilt) continue;
      if (anchor.id === 'build_dealer_bus' && busBuilt) continue;

      let label = anchor.label;
      let actionText = '';
      if (anchor.id === 'parts_counter') {
        actionText = 'Buka Toko Sparepart';
      } else if (anchor.id === 'office_desk') {
        actionText = 'Buka Kantor & Keuangan';
      } else if (anchor.id === 'market_booth') {
        actionText = 'Buka Daftar Bursa Pasar';
      } else if (anchor.id === 'spbu_wash') {
        actionText = 'SPBU Cuci & Cek Cepat';
      } else if (anchor.id === 'bank_lobby') {
        actionText = 'Masuk Bank · Ajukan atau Bayar Pinjaman';
      } else if (anchor.id === 'home_bed') {
        label = 'Rumah Pemilik · Tempat Tidur';
        actionText = 'Tidur & Lanjut Hari Berikutnya';
      } else if (anchor.id === 'build_dealer_moto') {
        label = state.businessLevel >= 2 ? 'Lahan Dealer Motor (Siap Bangun)' : 'Lahan Dealer Motor (Butuh Lv.2)';
        actionText = 'Dirikan Dealer Motor';
      } else if (anchor.id === 'build_dealer_truck') {
        label = 'Lahan Dealer Truk (Siap Bangun)';
        actionText = 'Dirikan Dealer Truk';
      } else if (anchor.id === 'build_dealer_bus') {
        label = state.businessLevel >= 4 ? 'Lahan Dealer Bus (Siap Bangun)' : 'Lahan Dealer Bus (Butuh Lv.4)';
        actionText = 'Dirikan Dealer Bus';
      } else {
        label = showroomBuilt ? 'Papan Upgrade Showroom VIP' : anchor.label;
        actionText = showroomBuilt ? 'Upgrade Showroom VIP' : 'Dirikan Gedung Showroom';
      }

      this.targets.push({
        kind: 'anchor',
        id: anchor.id,
        label,
        actionText,
        x: anchor.x,
        z: anchor.z,
        radius: anchor.radius,
      });
    }

    this.combinedColliders.length = 0;
    this.combinedColliders.push(
      ...this.world.staticColliders,
      ...this.dynamicColliders,
    );
  }

  private evaluateProximity(): void {
    const px = this.player.position.x;
    const pz = this.player.position.z;
    let best: InteractionTarget | null = null;
    let bestDistSq = Infinity;

    for (const t of this.targets) {
      const dx = px - t.x;
      const dz = pz - t.z;
      const distSq = dx * dx + dz * dz;
      const priorityBias = t.kind === 'buyer_offer' ? 0.65 : 1.0;
      if (distSq <= t.radius * t.radius && distSq * priorityBias < bestDistSq) {
        bestDistSq = distSq * priorityBias;
        best = t;
      }
    }

    const prevKey = this.activeTarget
      ? `${this.activeTarget.kind}:${this.activeTarget.id}`
      : '';
    const nextKey = best ? `${best.kind}:${best.id}` : '';
    if (prevKey !== nextKey) {
      this.activeTarget = best;
      this.onTargetChange?.(best);
    }
  }

  private clearFloatingLabels(): void {
    for (const el of this.labelPool) {
      el.style.display = 'none';
    }
  }

  private updateSpeechBubble(): void {
    const bubble = this.speechBubbleEl;
    if (!bubble) return;
    if (!this.exploreMode || !this.activeSpeechState) {
      bubble.style.display = 'none';
      return;
    }

    const rig = this.negotiableNpcsById.get(this.activeSpeechState.npcId);
    if (!rig) {
      bubble.style.display = 'none';
      return;
    }

    this.scratchVec
      .set(rig.root.position.x, rig.root.position.y + 2.02, rig.root.position.z)
      .project(this.cameraRig.camera);

    if (this.scratchVec.z > 1) {
      bubble.style.display = 'none';
      return;
    }

    const rawX = (this.scratchVec.x * 0.5 + 0.5) * this.viewportW;
    const rawY = (-this.scratchVec.y * 0.5 + 0.5) * this.viewportH;
    const clampedX = clamp(rawX, 95, Math.max(100, this.viewportW * 0.52));
    const clampedY = clamp(rawY, 68, Math.max(80, this.viewportH - 52));

    bubble.style.display = 'block';
    bubble.style.transform = `translate3d(${clampedX.toFixed(1)}px, ${clampedY.toFixed(1)}px, 0) translate(-50%, -100%)`;
  }

  private updateFloatingLabels(): void {
    if (!this.exploreMode || this.isDriving() || this.activeNegotiationNpcId) {
      this.clearFloatingLabels();
      return;
    }

    const px = this.player.position.x;
    const pz = this.player.position.z;
    const nearby: {
      x: number;
      z: number;
      y: number;
      label: string;
      active: boolean;
      distSq: number;
    }[] = [];

    for (const [id, walk] of this.walkingNpcs.entries()) {
      const wx = walk.rig.root.position.x;
      const wz = walk.rig.root.position.z;
      const distSq = (px - wx) ** 2 + (pz - wz) ** 2;
      if (distSq <= 420) {
        nearby.push({
          x: wx,
          z: wz,
          y: 2.08,
          label: `${walk.name} · Masuk Toko`,
          active: true,
          distSq: Math.max(1, distSq * 0.5),
        });
      }
      void id;
    }

    for (const t of this.targets) {
      if (t.kind === 'buyer_offer' && this.walkingNpcs.has(t.id)) continue;
      const distSq = (px - t.x) ** 2 + (pz - t.z) ** 2;
      if (distSq <= 170) {
        const isActive =
          this.activeTarget?.kind === t.kind && this.activeTarget?.id === t.id;
        const npcKey =
          t.kind === 'market_vehicle' ||
          t.kind === 'buyer_offer' ||
          t.kind === 'neighborhood_owner'
            ? t.id
            : null;
        const npcRig = npcKey ? this.negotiableNpcsById.get(npcKey) : undefined;
        const npcTag = npcKey ? this.npcNamesById.get(npcKey) : undefined;
        const lx = npcRig ? npcRig.root.position.x : t.x;
        const lz = npcRig ? npcRig.root.position.z : t.z;
        const ly = npcRig ? 2.08 : t.kind === 'anchor' ? 2.15 : 2.3;
        const label = npcTag ? `${npcTag} · ${t.label}` : t.label;
        nearby.push({ x: lx, z: lz, y: ly, label, active: isActive, distSq });
      }
    }
    nearby.sort((a, b) => a.distSq - b.distSq);
    const maxLabels = Math.min(5, nearby.length);

    while (this.labelPool.length < maxLabels) {
      const el = document.createElement('div');
      el.className = 'world-label';
      this.labelsLayer.appendChild(el);
      this.labelPool.push(el);
    }

    for (let i = 0; i < this.labelPool.length; i++) {
      const el = this.labelPool[i]!;
      const item = nearby[i];
      if (!item) {
        el.style.display = 'none';
        continue;
      }

      this.scratchVec
        .set(item.x, item.y, item.z)
        .project(this.cameraRig.camera);

      if (this.scratchVec.z > 1) {
        el.style.display = 'none';
        continue;
      }

      const sx = (this.scratchVec.x * 0.5 + 0.5) * this.viewportW;
      const sy = (-this.scratchVec.y * 0.5 + 0.5) * this.viewportH;

      el.style.display = 'block';
      el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
      el.classList.toggle('active', item.active);
      el.textContent = item.label;
    }
  }

  private buildAmbientLife(): void {
    const makeSynthCar = (id: string, type: Vehicle['type'], color: string): Vehicle => ({
      id,
      type,
      category: 'car',
      label: 'Traffic',
      brand: 'City',
      name: id,
      year: 2021,
      mileage: 30000,
      baseValue: 100_000_000,
      color,
      finish: 'gloss',
      cond: { engine: 95, tires: 95, body: 95, paint: 95, clean: 95 },
      inspectedComponents: ['engine'],
      location: 'market',
      purchasePrice: 0,
      invested: 0,
      askingPrice: 100_000_000,
      listed: false,
    });

    const carConfigs: {
      v: Vehicle;
      waypoints: readonly { x: number; z: number }[];
      speed: number;
    }[] = [
      {
        v: makeSynthCar('amb_taxi', 'sedan', '#f59e0b'),
        waypoints: [
          { x: -24.8, z: -24.6 },
          { x: 26.4, z: -24.6 },
          { x: 26.4, z: 26.1 },
          { x: -24.8, z: 26.1 },
        ],
        speed: 7.4,
      },
      {
        v: makeSynthCar('amb_blue', 'hatchback', '#3b82f6'),
        waypoints: [
          { x: 29.5, z: 28.9 },
          { x: 29.5, z: -27.4 },
          { x: -28.0, z: -27.4 },
          { x: -28.0, z: 28.9 },
        ],
        speed: 8.2,
      },
      {
        v: makeSynthCar('amb_silver', 'pickup', '#cbd5e1'),
        waypoints: [
          { x: -54.0, z: 5.7 },
          { x: 29.5, z: 5.7 },
          { x: 29.5, z: 28.9 },
          { x: -28.0, z: 28.9 },
          { x: -28.0, z: 5.7 },
        ],
        speed: 6.8,
      },
    ];

    for (const cfg of carConfigs) {
      const mesh = this.meshFactory.create(cfg.v, false);
      const start = cfg.waypoints[0]!;
      mesh.position.set(start.x, 0.04, start.z);
      this.ambientGroup.add(mesh);
      this.ambientCars.push({
        mesh,
        waypoints: cfg.waypoints,
        segIdx: 0,
        speed: cfg.speed,
      });
    }

    const walkerPaths: {
      appearance: CharacterAppearance;
      x1: number;
      z1: number;
      x2: number;
      z2: number;
      speed: number;
    }[] = [
      {
        appearance: {
          gender: 'male',
          ageGroup: 'young',
          shirtColor: 0x0ea5e9,
          clothing: 'jacket',
          hairStyle: 'short',
          accessory: 'backpack',
          hatColor: null,
        },
        x1: -20, z1: 0.35, x2: 20, z2: 0.35, speed: 1.45,
      },
      {
        appearance: {
          gender: 'female',
          ageGroup: 'adult',
          shirtColor: 0xf43f5e,
          clothing: 'dress_skirt',
          hairStyle: 'hijab',
          hairColor: 0xfde68a,
          accessory: 'watch',
          hatColor: null,
        },
        x1: 18, z1: 8.05, x2: -18, z2: 8.05, speed: 1.35,
      },
      {
        appearance: {
          gender: 'male',
          ageGroup: 'senior',
          shirtColor: 0x10b981,
          clothing: 'vest',
          hairStyle: 'bald_sides',
          hairColor: 0xcbd5e1,
          glasses: true,
          beard: true,
          hatColor: null,
        },
        x1: 32.5, z1: -18, x2: 32.5, z2: 18, speed: 1.3,
      },
      {
        appearance: {
          gender: 'female',
          ageGroup: 'young',
          shirtColor: 0xa855f7,
          clothing: 'casual',
          hairStyle: 'ponytail',
          hairColor: 0x3b2314,
          glasses: true,
          accessory: 'backpack',
          hatColor: null,
        },
        x1: -14, z1: -33.2, x2: 16, z2: -33.2, speed: 1.25,
      },
    ];

    for (const wp of walkerPaths) {
      const rig = createCharacterRig(wp.appearance);
      rig.root.position.set(wp.x1, 0, wp.z1);
      this.ambientGroup.add(rig.root);
      this.ambientWalkers.push({
        rig,
        x1: wp.x1,
        z1: wp.z1,
        x2: wp.x2,
        z2: wp.z2,
        t: Math.random(),
        dir: 1,
        speed: wp.speed,
      });
    }

    // Downtown boulevard pedestrians
    const cityWalkers: Array<{ x1: number; z1: number; x2: number; z2: number; female: boolean; suit: boolean }> = [
      { x1: -20, z1: -59.8, x2: 18, z2: -59.8, female: false, suit: true },
      { x1: 35, z1: -59.8, x2: 58, z2: -59.8, female: true, suit: false },
      { x1: -54, z1: -59.8, x2: -32, z2: -59.8, female: false, suit: false },
    ];
    cityWalkers.forEach((cw, idx) => {
      const app = resolveNpcAppearance(
        `Citizen_${idx}`,
        cw.suit ? 0x1e293b : 0x3b82f6,
      );
      app.gender = cw.female ? 'female' : 'male';
      const rig = createCharacterRig(app);
      rig.root.position.set(cw.x1, 0, cw.z1);
      this.ambientGroup.add(rig.root);
      this.ambientWalkers.push({
        rig,
        x1: cw.x1,
        z1: cw.z1,
        x2: cw.x2,
        z2: cw.z2,
        t: idx * 0.3,
        dir: 1,
        speed: 1.35,
      });
    });

    // Roaming urban & park animals (cats, dogs, birds)
    const animalDefs: Array<{
      species: AnimalSpecies;
      color: number;
      accent: number;
      x1: number;
      z1: number;
      x2: number;
      z2: number;
      speed: number;
    }> = [
      { species: 'dog', color: 0xd97706, accent: 0xfef3c7, x1: -6, z1: -36, x2: 8, z2: -36, speed: 1.7 },
      { species: 'dog', color: 0x475569, accent: 0xf8fafc, x1: 36, z1: 8, x2: 54, z2: 8, speed: 1.6 },
      { species: 'cat', color: 0xf97316, accent: 0xffffff, x1: 37, z1: -4, x2: 46, z2: -10, speed: 1.25 },
      { species: 'cat', color: 0x1e293b, accent: 0xe2e8f0, x1: 3, z1: 38, x2: 18, z2: 42, speed: 1.2 },
      { species: 'cat', color: 0xe2e8f0, accent: 0xfb923c, x1: -18, z1: 1.2, x2: -6, z2: 1.2, speed: 1.15 },
      { species: 'bird', color: 0x38bdf8, accent: 0xf8fafc, x1: -12, z1: -44, x2: 4, z2: -39, speed: 2.1 },
      { species: 'bird', color: 0x64748b, accent: 0xf1f5f9, x1: 6, z1: 35, x2: 19, z2: 35, speed: 2.0 },
      { species: 'bird', color: 0xfbbf24, accent: 0x0f172a, x1: -4, z1: -59, x2: 14, z2: -59, speed: 2.2 },
    ];
    for (const def of animalDefs) {
      const rig = createAnimalRig(def.species, def.color, def.accent);
      rig.root.position.set(def.x1, 0, def.z1);
      this.ambientGroup.add(rig.root);
      this.ambientAnimals.push({
        rig,
        x1: def.x1,
        z1: def.z1,
        x2: def.x2,
        z2: def.z2,
        t: Math.random(),
        dir: 1,
        speed: def.speed,
      });
    }
  }

  private stepAmbientLife(dt: number, elapsed: number): void {
    const actorX = this.isDriving() ? this.drive.position.x : this.player.position.x;
    const actorZ = this.isDriving() ? this.drive.position.z : this.player.position.z;
    const isNight = this.dayNight.getSnapshot().isNight;

    for (const car of this.ambientCars) {
      const rig = car.mesh.userData.rig as VehiclePartsRig | undefined;
      if (rig) {
        rig.lights.headlights.emissiveIntensity = isNight ? 1.35 : 0.04;
        rig.lights.brake.emissiveIntensity = 0.04;
      }
      const nextIdx = (car.segIdx + 1) % car.waypoints.length;
      const target = car.waypoints[nextIdx]!;
      const dx = target.x - car.mesh.position.x;
      const dz = target.z - car.mesh.position.z;
      const dist = Math.hypot(dx, dz);

      const playerDist = Math.hypot(
        actorX - car.mesh.position.x,
        actorZ - car.mesh.position.z,
      );
      if (playerDist < 4.8) {
        if (rig) rig.lights.brake.emissiveIntensity = 1.25;
        continue;
      }

      if (dist <= 0.4) {
        car.segIdx = nextIdx;
        continue;
      }

      // Queue cleanly behind other traffic cars or walking buyers ahead so cars never ghost through each other
      const dirX = dx / dist;
      const dirZ = dz / dist;
      let blockedAhead = false;
      for (const otherCar of this.ambientCars) {
        if (otherCar === car) continue;
        const odx = otherCar.mesh.position.x - car.mesh.position.x;
        const odz = otherCar.mesh.position.z - car.mesh.position.z;
        const forwardProj = odx * dirX + odz * dirZ;
        const sideDist = Math.abs(odx * -dirZ + odz * dirX);
        if (forwardProj > 0 && forwardProj < 5.6 && sideDist < 2.2) {
          blockedAhead = true;
          break;
        }
      }
      if (!blockedAhead) {
        for (const wNpc of this.walkingNpcs.values()) {
          const ndx = wNpc.rig.root.position.x - car.mesh.position.x;
          const ndz = wNpc.rig.root.position.z - car.mesh.position.z;
          const forwardProj = ndx * dirX + ndz * dirZ;
          const sideDist = Math.abs(ndx * -dirZ + ndz * dirX);
          if (forwardProj > 0 && forwardProj < 3.6 && sideDist < 1.8) {
            blockedAhead = true;
            break;
          }
        }
      }
      if (blockedAhead) {
        if (rig) rig.lights.brake.emissiveIntensity = 1.25;
        continue;
      }

      const step = Math.min(dist, car.speed * dt);
      car.mesh.position.x += dirX * step;
      car.mesh.position.z += dirZ * step;
      car.mesh.rotation.y = Math.atan2(dx, dz);

      for (const child of car.mesh.children) {
        if (child.name === 'wheel_mesh') {
          child.rotation.x += car.speed * dt * 2.2;
        }
      }
    }

    for (const w of this.ambientWalkers) {
      const totalLen = Math.max(1, Math.hypot(w.x2 - w.x1, w.z2 - w.z1));
      const pDist = Math.hypot(
        actorX - w.rig.root.position.x,
        actorZ - w.rig.root.position.z,
      );
      if (pDist < 1.25) {
        animateCharacterWalk(w.rig, 0, elapsed);
        continue;
      }
      w.t += (w.dir * w.speed * dt) / totalLen;
      if (w.t >= 1) {
        w.t = 1;
        w.dir = -1;
      } else if (w.t <= 0) {
        w.t = 0;
        w.dir = 1;
      }
      const nx = w.x1 + (w.x2 - w.x1) * w.t;
      const nz = w.z1 + (w.z2 - w.z1) * w.t;
      w.rig.root.position.set(nx, 0, nz);
      const yawDx = (w.x2 - w.x1) * w.dir;
      const yawDz = (w.z2 - w.z1) * w.dir;
      w.rig.root.rotation.y = Math.atan2(yawDx, yawDz);
      animateCharacterWalk(w.rig, 0.78, elapsed);
    }

    // Separate walkers slightly from one another if crossing paths
    for (let i = 0; i < this.ambientWalkers.length; i++) {
      for (let j = i + 1; j < this.ambientWalkers.length; j++) {
        const a = this.ambientWalkers[i]!;
        const b = this.ambientWalkers[j]!;
        const sdx = b.rig.root.position.x - a.rig.root.position.x;
        const sdz = b.rig.root.position.z - a.rig.root.position.z;
        const sdist = Math.hypot(sdx, sdz);
        if (sdist > 0.001 && sdist < 0.9) {
          const push = (0.9 - sdist) * 0.5;
          a.rig.root.position.x -= (sdx / sdist) * push;
          a.rig.root.position.z -= (sdz / sdist) * push;
          b.rig.root.position.x += (sdx / sdist) * push;
          b.rig.root.position.z += (sdz / sdist) * push;
        }
      }
    }

    for (const a of this.ambientAnimals) {
      const totalLen = Math.max(1, Math.hypot(a.x2 - a.x1, a.z2 - a.z1));
      a.t += (a.dir * a.speed * dt) / totalLen;
      if (a.t >= 1) {
        a.t = 1;
        a.dir = -1;
      } else if (a.t <= 0) {
        a.t = 0;
        a.dir = 1;
      }
      const nx = a.x1 + (a.x2 - a.x1) * a.t;
      const nz = a.z1 + (a.z2 - a.z1) * a.t;
      a.rig.root.position.x = nx;
      a.rig.root.position.z = nz;
      const yawDx = (a.x2 - a.x1) * a.dir;
      const yawDz = (a.z2 - a.z1) * a.dir;
      a.rig.root.rotation.y = Math.atan2(yawDx, yawDz);
      animateAnimal(a.rig, 0.85, elapsed);
    }
  }

  private stepTrafficSignals(elapsed: number): void {
    for (const signal of this.world.trafficSignals) {
      const phase = (elapsed + signal.offset) % 24;
      const active = phase < 10 ? 'red' : phase < 20 ? 'green' : 'amber';
      signal.red.emissiveIntensity = active === 'red' ? 1.2 : 0.04;
      signal.amber.emissiveIntensity = active === 'amber' ? 1.2 : 0.04;
      signal.green.emissiveIntensity = active === 'green' ? 1.2 : 0.04;
    }

  }

  private updateVehicleLights(
    rig: VehiclePartsRig,
    isNight: boolean,
    elapsed: number,
  ): void {
    rig.lights.headlights.emissiveIntensity = isNight ? 1.5 : 0.04;
    rig.lights.brake.emissiveIntensity = this.drive.braking ? 1.6 : 0.04;
    rig.lights.reverse.emissiveIntensity = this.drive.reversing ? 1.25 : 0.03;
    const blinking = Math.sin(elapsed * 9) > 0 ? 1.4 : 0.03;
    rig.lights.leftSignal.emissiveIntensity =
      this.drive.currentSteer > 0.42 ? blinking : 0.03;
    rig.lights.rightSignal.emissiveIntensity =
      this.drive.currentSteer < -0.42 ? blinking : 0.03;
  }

  private stepVehicleArticulation(dt: number): void {
    const factor = 1 - Math.exp(-dt * 9.5);
    const updateMeshRig = (mesh: THREE.Group) => {
      const rig = mesh.userData.rig as VehiclePartsRig | undefined;
      if (!rig) return;
      if (rig.leftDoorPivot) {
        rig.doorOpenLeft += (rig.targetDoorLeft - rig.doorOpenLeft) * factor;
        rig.leftDoorPivot.rotation.y = -rig.doorOpenLeft * 1.05;
      }
      if (rig.rightDoorPivot) {
        rig.doorOpenRight += (rig.targetDoorRight - rig.doorOpenRight) * factor;
        rig.rightDoorPivot.rotation.y = rig.doorOpenRight * 1.05;
      }
      if (rig.rearLeftDoorPivot) {
        rig.rearLeftDoorPivot.rotation.y = -rig.doorOpenLeft * 1.05;
      }
      if (rig.rearRightDoorPivot) {
        rig.rearRightDoorPivot.rotation.y = rig.doorOpenRight * 1.05;
      }
      if (rig.hoodPivot) {
        rig.hoodOpen += (rig.targetHood - rig.hoodOpen) * factor;
        rig.hoodPivot.rotation.x = -rig.hoodOpen * 0.92;
      }
      if (rig.trunkPivot) {
        rig.trunkOpen += (rig.targetTrunk - rig.trunkOpen) * factor;
        rig.trunkPivot.rotation.x = rig.trunkIsTailgate
          ? rig.trunkOpen * 1.45
          : -rig.trunkOpen * 1.15;
      }
    };

    for (const mesh of this.vehicleMeshesById.values()) {
      updateMeshRig(mesh);
    }
    for (const departure of this.saleDepartures) {
      updateMeshRig(departure.mesh);
    }
    if (this.testDriveMesh) {
      updateMeshRig(this.testDriveMesh);
    }
  }

  private stepCustomerVehicleDepartures(dt: number, elapsed: number): void {
    for (let index = this.saleDepartures.length - 1; index >= 0; index--) {
      const departure = this.saleDepartures[index];
      if (!departure) continue;

      const { mesh, customer, vehicle } = departure;
      const vehicleRig = mesh.userData.rig as VehiclePartsRig | undefined;
      if (departure.phase === 'approach') {
        const dx = departure.walkTarget.x - customer.root.position.x;
        const dz = departure.walkTarget.z - customer.root.position.z;
        const distance = Math.hypot(dx, dz);
        if (distance > 0.16) {
          const step = Math.min(distance, 2.2 * dt);
          customer.root.position.x += (dx / distance) * step;
          customer.root.position.z += (dz / distance) * step;
          customer.root.rotation.y = Math.atan2(dx, dz);
          animateCharacterWalk(customer, 0.8, elapsed);
          continue;
        }

        customer.root.position.set(departure.walkTarget.x, 0, departure.walkTarget.z);
        customer.root.rotation.y = mesh.rotation.y;
        animateCharacterWalk(customer, 0, elapsed);
        departure.elapsed = 0;
        if (vehicle.category === 'moto') {
          departure.phase = 'mount';
        } else if (departure.doorSide && vehicleRig?.hasDoors) {
          if (departure.doorSide === 'left') vehicleRig.targetDoorLeft = 1;
          else vehicleRig.targetDoorRight = 1;
          departure.phase = 'door-open';
        } else {
          departure.phase = 'enter';
        }
        continue;
      }

      if (departure.phase === 'door-open') {
        departure.elapsed += dt;
        animateCharacterNegotiation(customer, 'happy', elapsed);
        if (departure.elapsed >= 0.6) {
          departure.elapsed = 0;
          departure.phase = 'enter';
        }
        continue;
      }

      if (departure.phase === 'enter') {
        departure.elapsed += dt;
        const progress = Math.min(1, departure.elapsed / 0.42);
        customer.root.position.set(
          departure.walkTarget.x + (departure.seatTarget.x - departure.walkTarget.x) * progress,
          departure.seatTarget.y * progress,
          departure.walkTarget.z + (departure.seatTarget.z - departure.walkTarget.z) * progress,
        );
        customer.root.rotation.y = mesh.rotation.y;
        if (departure.elapsed >= 0.42) {
          customer.root.visible = false;
          if (departure.doorSide === 'left' && vehicleRig) vehicleRig.targetDoorLeft = 0;
          if (departure.doorSide === 'right' && vehicleRig) vehicleRig.targetDoorRight = 0;
          departure.elapsed = 0;
          departure.phase = 'drive';
        }
        continue;
      }

      if (departure.phase === 'mount') {
        departure.elapsed += dt;
        const progress = Math.min(1, departure.elapsed / 0.72);
        customer.root.position.set(
          departure.seatTarget.x,
          departure.seatTarget.y * progress,
          departure.seatTarget.z,
        );
        customer.root.rotation.y = mesh.rotation.y;
        animateCharacterMotoMount(customer, progress);
        if (progress >= 1) {
          departure.elapsed = 0;
          departure.phase = 'drive';
        }
        continue;
      }

      const target = departure.exitRoute[departure.exitIndex];
      if (!target) {
        this.finishCustomerVehicleDeparture(index);
        continue;
      }

      const dx = target.x - mesh.position.x;
      const dz = target.z - mesh.position.z;
      const distance = Math.hypot(dx, dz);
      if (distance <= 0.28) {
        mesh.position.x = target.x;
        mesh.position.z = target.z;
        departure.exitIndex += 1;
        continue;
      }

      const speed = vehicle.category === 'bus' || vehicle.category === 'truck' ? 4.2 : 6.2;
      const step = Math.min(distance, speed * dt);
      const directionX = dx / distance;
      const directionZ = dz / distance;
      mesh.position.x += directionX * step;
      mesh.position.z += directionZ * step;
      mesh.rotation.y = Math.atan2(directionX, directionZ);
      for (const wheel of vehicleRig?.wheelMeshes ?? []) {
        wheel.rotation.x += step * 1.8;
      }

      if (vehicle.category === 'moto') {
        const heading = mesh.rotation.y;
        customer.root.position.set(
          mesh.position.x + Math.sin(heading) * 0.08,
          departure.seatTarget.y,
          mesh.position.z + Math.cos(heading) * 0.08,
        );
        customer.root.rotation.y = heading;
        animateCharacterMotoRide(customer, 0);
      }
    }
  }

  private finishCustomerVehicleDeparture(index: number): void {
    const [departure] = this.saleDepartures.splice(index, 1);
    if (!departure) return;
    this.saleDepartureGroup.remove(departure.mesh, departure.customer.root);
    disposeObject3D(departure.mesh, this.meshFactory.sharedRegistry);
    disposeObject3D(departure.customer.root);
  }

  private stepParticles(dt: number): void {
    for (let i = this.particleBursts.length - 1; i >= 0; i--) {
      const burst = this.particleBursts[i]!;
      burst.age += dt;
      if (burst.age >= burst.maxAge) {
        this.effectsGroup.remove(burst.group);
        disposeObject3D(burst.group);
        this.particleBursts.splice(i, 1);
        continue;
      }
      const progress = burst.age / burst.maxAge;
      for (const child of burst.group.children) {
        const vx = Number(child.userData.vx) || 0;
        const vz = Number(child.userData.vz) || 0;
        child.position.x += vx * dt;
        child.position.y += dt * 1.1;
        child.position.z += vz * dt;
        const s = 1 - progress * 0.7;
        child.scale.set(s, s, s);
      }
    }
  }

  resize(): void {
    this.viewportW = this.container.clientWidth || window.innerWidth;
    this.viewportH = this.container.clientHeight || window.innerHeight;
    this.cameraRig.camera.aspect = this.viewportW / Math.max(1, this.viewportH);
    this.cameraRig.camera.updateProjectionMatrix();
    this.renderer.setSize(this.viewportW, this.viewportH);
  }

  start(): void {
    if (this.rafId !== null) return;
    this.paused = false;
    this.clock.getDelta();

    const tick = () => {
      if (this.paused) return;
      this.rafId = requestAnimationFrame(tick);
      const dt = Math.min(this.clock.getDelta(), 0.05);
      const elapsed = this.clock.elapsedTime;

      const snap = this.dayNight.step(
        dt,
        this.scene,
        this.sunLight,
        this.hemiLight,
        this.world.nightLampMats,
        this.isDriving() ? this.headlightSpot : undefined,
      );

      if (snap.formattedTime !== this.lastTimeText) {
        this.lastTimeText = snap.formattedTime;
        this.onTimeUpdate?.(snap);
      }

      this.stepParticles(dt);
      this.stepVehicleArticulation(dt);
      this.stepTrafficSignals(elapsed);
      this.stepAmbientLife(dt, elapsed);
      this.stepBusinessShutters(dt);
      this.stepStaffWork(dt, elapsed);
      this.stepActiveTowDelivery(dt, elapsed);
      this.stepCustomerVehicleDepartures(dt, elapsed);

      // Animate 2-post hydraulic workshop service lifts (vehicle + lift arms together)
      for (const [vid, liftOffset] of this.workshopLiftTargets.entries()) {
        const mesh = this.vehicleMeshesById.get(vid);
        const baseY = this.vehicleBaseY.get(vid) ?? 0.04;
        if (mesh && this.drive.activeVehicleId !== vid) {
          const targetY = baseY + liftOffset;
          mesh.position.y += (targetY - mesh.position.y) * Math.min(1, dt * 5.2);
        }
      }
      for (const liftArm of this.world.workshopLiftArms) {
        let bayLiftY = 0;
        for (const [vid, liftOffset] of this.workshopLiftTargets.entries()) {
          const mesh = this.vehicleMeshesById.get(vid);
          if (
            mesh &&
            Math.hypot(mesh.position.x - liftArm.bayX, mesh.position.z - liftArm.bayZ) < 1.8
          ) {
            bayLiftY = Math.max(bayLiftY, liftOffset);
          }
        }
        liftArm.group.position.y +=
          (bayLiftY - liftArm.group.position.y) * Math.min(1, dt * 5.2);
      }

      // Step walk-in buyers in orderly queue along street sidewalk -> entrance -> vehicle
      for (const [id, walk] of this.walkingNpcs.entries()) {
        const wp = walk.waypoints[0];
        if (!wp) {
          animateCharacterWalk(walk.rig, 0, elapsed);
          this.arrivedBuyerOfferIds.add(id);
          this.walkingNpcProgress.delete(id);
          this.walkingNpcs.delete(id);
          continue;
        }
        const dx = wp.x - walk.rig.root.position.x;
        const dz = wp.z - walk.rig.root.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist <= 0.14) {
          walk.rig.root.position.set(wp.x, 0, wp.z);
          walk.waypoints.shift();
          if (walk.waypoints.length === 0) {
            walk.rig.root.rotation.y = Math.atan2(
              walk.faceX - wp.x,
              walk.faceZ - wp.z,
            );
            animateCharacterWalk(walk.rig, 0, elapsed);
            this.arrivedBuyerOfferIds.add(id);
            this.walkingNpcProgress.delete(id);
            this.walkingNpcs.delete(id);
          }
        } else {
          // Check queue clearance behind other walking or seated NPCs & player
          const dirX = dx / dist;
          const dirZ = dz / dist;
          let holdInQueue = false;
          for (const [otherId, otherWalk] of this.walkingNpcs.entries()) {
            if (otherId === id) continue;
            const qdx = otherWalk.rig.root.position.x - walk.rig.root.position.x;
            const qdz = otherWalk.rig.root.position.z - walk.rig.root.position.z;
            const proj = qdx * dirX + qdz * dirZ;
            const lat = Math.abs(qdx * -dirZ + qdz * dirX);
            if (proj > 0 && proj < 1.25 && lat < 0.75) {
              holdInQueue = true;
              break;
            }
          }
          if (!holdInQueue) {
            for (const [npcId, npcRig] of this.negotiableNpcsById.entries()) {
              if (npcId === id || this.walkingNpcs.has(npcId)) continue;
              const qdx = npcRig.root.position.x - walk.rig.root.position.x;
              const qdz = npcRig.root.position.z - walk.rig.root.position.z;
              const proj = qdx * dirX + qdz * dirZ;
              const lat = Math.abs(qdx * -dirZ + qdz * dirX);
              if (proj > 0 && proj < 1.15 && lat < 0.72) {
                holdInQueue = true;
                break;
              }
            }
          }
          if (holdInQueue) {
            animateCharacterWalk(walk.rig, 0, elapsed);
            continue;
          }
          const stepDist = Math.min(dist, 2.7 * dt);
          walk.rig.root.position.x += dirX * stepDist;
          walk.rig.root.position.z += dirZ * stepDist;
          walk.rig.root.rotation.y = Math.atan2(dx, dz);
          animateCharacterWalk(walk.rig, 0.9, elapsed);
        }
      }

      // Animate negotiable NPCs (idle or active talking/happy/annoyed during negotiation!)
      for (const [npcId, rig] of this.negotiableNpcsById.entries()) {
        if (this.walkingNpcs.has(npcId)) continue;
        const mood: NpcAnimationMood =
          this.activeNegotiationNpcId === npcId ? this.negotiationMood : 'idle';
        animateCharacterNegotiation(rig, mood, elapsed);
      }

      if (this.exploreMode) {
        const drivenId = this.drive.activeVehicleId;
        if (this.pendingEnter) {
          this.pendingEnter.elapsed += dt;
          const mesh = this.vehicleMeshesById.get(this.pendingEnter.vehicleId);
          const rig = mesh?.userData.rig as VehiclePartsRig | undefined;
          if (mesh && rig) {
            const cosH = Math.cos(mesh.rotation.y);
            const sinH = Math.sin(mesh.rotation.y);

            if (this.pendingEnter.category === 'moto') {
              const sideX = mesh.position.x + cosH * 0.65;
              const sideZ = mesh.position.z - sinH * 0.65;
              const saddleY = Math.max(0.18, rig.motoSaddleY - 0.56);

              if (this.pendingEnter.elapsed < 0.24) {
                this.player.position.lerp(
                  this.scratchVec.set(sideX, 0, sideZ),
                  1 - Math.exp(-dt * 10),
                );
                this.player.rig.root.position.copy(this.player.position);
                this.player.rig.root.rotation.y = mesh.rotation.y;
                animateCharacterWalk(this.player.rig, 0.85, elapsed);
              } else {
                const mountT = clamp((this.pendingEnter.elapsed - 0.24) / 0.3, 0, 1);
                this.player.rig.root.position.set(
                  sideX + (mesh.position.x - sinH * 0.22 - sideX) * mountT,
                  saddleY * mountT,
                  sideZ + (mesh.position.z - cosH * 0.22 - sideZ) * mountT,
                );
                this.player.rig.root.rotation.y = mesh.rotation.y;
                animateCharacterMotoMount(this.player.rig, mountT);
              }
              this.cameraRig.step(dt, this.player.rig.root.position);
            } else {
              const lx = rig.cockpitViewOffset.x;
              const ly = rig.cockpitViewOffset.y;
              const lz = rig.cockpitViewOffset.z;
              const seatX = mesh.position.x + lx * cosH + lz * sinH;
              const seatZ = mesh.position.z - lx * sinH + lz * cosH;

              if (this.pendingEnter.elapsed < 0.28) {
                this.player.position.lerp(
                  this.scratchVec.set(seatX, 0, seatZ),
                  1 - Math.exp(-dt * 9),
                );
                this.player.rig.root.position.copy(this.player.position);
                animateCharacterWalk(this.player.rig, 0.8, elapsed);
              } else {
                rig.targetDoorLeft = 0;
                rig.targetDoorRight = 0;
                this.player.setVisibleMesh(false);
              }
              this.cameraRig.camera.position.lerp(
                this.scratchVec.set(seatX - cosH * 1.4, ly + 0.55, seatZ + sinH * 1.4),
                1 - Math.exp(-dt * 8),
              );
              this.cameraRig.camera.lookAt(seatX, ly - 0.1, seatZ);
            }
          }

          if (this.pendingEnter.elapsed >= 0.54) {
            const job = this.pendingEnter;
            this.pendingEnter = null;
            const entered = this.enterOwnedVehicle(job.vehicleId);
            if (entered) job.onComplete(entered);
          }
        } else if (drivenId) {
          this.driveCollidersScratch.length = 0;
          this.driveCollidersScratch.push(...this.world.staticColliders, ...this.npcColliderBoxes);
          for (const [cid, cbox] of this.vehicleCollidersById.entries()) {
            if (cid !== drivenId) this.driveCollidersScratch.push(cbox);
          }
          for (const acar of this.ambientCars) {
            this.driveCollidersScratch.push({
              minX: acar.mesh.position.x - 1.25,
              maxX: acar.mesh.position.x + 1.25,
              minZ: acar.mesh.position.z - 2.0,
              maxZ: acar.mesh.position.z + 2.0,
            });
          }
          for (const aw of this.ambientWalkers) {
            this.driveCollidersScratch.push({
              minX: aw.rig.root.position.x - 0.4,
              maxX: aw.rig.root.position.x + 0.4,
              minZ: aw.rig.root.position.z - 0.4,
              maxZ: aw.rig.root.position.z + 0.4,
            });
          }
          this.drive.step(
            dt,
            this.driveCollidersScratch,
            this.world.worldBounds,
          );
          if (!this.isTestDrivingFlag) {
            if (Math.abs(this.drive.speed) > 0.45) {
              const throttleRatio = Math.abs(this.drive.speed) / Math.max(1, this.drive.maxSpeed);
              this.activeDriveFuel = Math.max(
                0,
                this.activeDriveFuel - throttleRatio * 0.65 * dt,
              );
              if (this.activeDriveFuel <= 0) {
                this.drive.setFuelEmpty(true);
                if (!this.emptyFuelNotified) {
                  this.emptyFuelNotified = true;
                  this.onFuelUpdate?.(drivenId, 0, true);
                }
              }
              this.fuelDrainSyncTimer += dt;
              if (this.fuelDrainSyncTimer >= 0.45) {
                this.fuelDrainSyncTimer = 0;
                this.onFuelUpdate?.(drivenId, Math.round(this.activeDriveFuel), false);
              }
            }
            const spbuAnchor = this.world.anchors.find((a) => a.id === 'spbu_wash');
            const nearSpbu = Boolean(
              spbuAnchor &&
                Math.hypot(
                  this.drive.position.x - spbuAnchor.x,
                  this.drive.position.z - spbuAnchor.z,
                ) <= 7.2,
            );
            if (nearSpbu !== this.nearSpbuWhileDriving) {
              this.nearSpbuWhileDriving = nearSpbu;
              this.onNearSpbuDuringDrive?.(nearSpbu);
            }
          }
          const isTowTruck = drivenId === TOW_TRUCK_PSEUDO_VEHICLE.id;
          const mesh = isTowTruck
            ? this.world.towTruckGroup
            : this.isTestDrivingFlag
              ? this.testDriveMesh
              : this.vehicleMeshesById.get(drivenId);
          const rig = mesh?.userData.rig as VehiclePartsRig | undefined;
          if (isTowTruck && mesh) {
            const cabDriver = mesh.userData.cabDriverGroup as THREE.Group | undefined;
            if (cabDriver) {
              cabDriver.visible = this.cameraRig.mode === 'third_person';
            }
          }
          const speedRatio = clamp(
            Math.abs(this.drive.speed) / Math.max(1, this.drive.maxSpeed),
            0,
            1,
          );
          if (mesh) {
            mesh.position.copy(this.drive.position);
            if (isTowTruck) {
              mesh.position.y = 0;
            } else {
              mesh.position.y += Math.sin(elapsed * 18) * speedRatio * 0.018;
            }
            mesh.rotation.y = this.drive.heading;
            for (const wheel of rig?.wheelMeshes ?? []) {
              wheel.rotation.x += this.drive.speed * dt * 2.4;
              wheel.position.y =
                (wheel.userData.baseY as number) +
                Math.sin(elapsed * 18 + wheel.position.z * 2) * speedRatio * 0.018;
              if (wheel.userData.steerable) {
                wheel.rotation.y = this.drive.currentSteer * 0.3;
              }
            }
          }
          if (rig) {
            this.updateVehicleLights(rig, snap.isNight, elapsed);
            if (rig.speedNeedlePivot) {
              rig.speedNeedlePivot.rotation.z = -1.9 + speedRatio * 3.8;
            }
            if (rig.steerWheelPivot) {
              rig.steerWheelPivot.rotation.z = this.drive.currentSteer * 1.15;
            }
            if (rig.motoHandlePivot) {
              rig.motoHandlePivot.rotation.y = -this.drive.currentSteer * 0.32;
            }
          }
          if (this.drivenCategory === 'moto' && rig) {
            const sinH = Math.sin(this.drive.heading);
            const cosH = Math.cos(this.drive.heading);
            const saddleY = Math.max(0.18, rig.motoSaddleY - 0.56);
            this.player.rig.root.position.set(
              this.drive.position.x - sinH * 0.22,
              saddleY,
              this.drive.position.z - cosH * 0.22,
            );
            this.player.rig.root.rotation.y = this.drive.heading;
            animateCharacterMotoRide(this.player.rig, this.drive.currentSteer);
          }
          const fwdX = Math.sin(this.drive.heading);
          const fwdZ = Math.cos(this.drive.heading);
          this.headlightSpot.position.set(
            this.drive.position.x + fwdX * 1.9,
            0.95,
            this.drive.position.z + fwdZ * 1.9,
          );
          this.headlightTarget.position.set(
            this.drive.position.x + fwdX * 14,
            0.2,
            this.drive.position.z + fwdZ * 14,
          );
          this.cameraRig.stepDriving(
            dt,
            this.drive.position,
            this.drive.heading,
            isTowTruck ? TOW_TRUCK_COCKPIT_OFFSET : rig?.cockpitViewOffset,
          );
        } else if (this.interiorInspectVehicleId) {
          const mesh = this.vehicleMeshesById.get(this.interiorInspectVehicleId);
          const rig = mesh?.userData.rig as VehiclePartsRig | undefined;
          if (!mesh || !rig) {
            this.exitInteriorInspect();
          } else {
            const cosH = Math.cos(mesh.rotation.y);
            const sinH = Math.sin(mesh.rotation.y);
            const lx = rig.cockpitViewOffset.x;
            const ly = rig.cockpitViewOffset.y;
            const lz = rig.cockpitViewOffset.z;
            const wx = mesh.position.x + lx * cosH + lz * sinH;
            const wz = mesh.position.z - lx * sinH + lz * cosH;
            const camFwdX = -Math.sin(this.cameraRig.yaw);
            const camFwdZ = -Math.cos(this.cameraRig.yaw);
            this.cameraRig.camera.position.lerp(
              this.scratchVec.set(wx, mesh.position.y + ly, wz),
              1 - Math.exp(-dt * 12),
            );
            this.cameraRig.camera.lookAt(
              wx + camFwdX * 3.5,
              mesh.position.y + ly - 0.35 - Math.sin(this.cameraRig.pitch) * 2.5,
              wz + camFwdZ * 3.5,
            );
          }
        } else if (this.activeTowDelivery && !this.activeTowDelivery.manualDrive) {
          this.clearFloatingLabels();
          const tow = this.activeTowDelivery;
          const sinY = Math.sin(tow.truckYaw);
          const cosY = Math.cos(tow.truckYaw);
          const camX = tow.truckX - sinY * 12.2 - cosY * 5.2;
          const camZ = tow.truckZ - cosY * 12.2 + sinY * 5.2;
          this.cameraRig.camera.position.lerp(
            this.scratchVec.set(camX, 5.8, camZ),
            1 - Math.exp(-dt * 5.5),
          );
          this.cameraRig.camera.lookAt(
            (tow.truckX + tow.towedX) * 0.5,
            1.1,
            (tow.truckZ + tow.towedZ) * 0.5,
          );
        } else if (this.activeNegotiationNpcId) {
          this.clearFloatingLabels();
          this.cameraRig.camera.position.lerp(
            this.negoCamPos,
            1 - Math.exp(-dt * 8),
          );
          this.cameraRig.camera.lookAt(this.negoCamLook);
          this.updateSpeechBubble();
        } else if (this.saleDepartures.some((departure) => departure.cameraFollow)) {
          this.clearFloatingLabels();
          const departure = this.saleDepartures.find((item) => item.cameraFollow)!;
          const heading = departure.mesh.rotation.y;
          const sinH = Math.sin(heading);
          const cosH = Math.cos(heading);
          const rightX = cosH;
          const rightZ = -sinH;
          this.cameraRig.camera.position.lerp(
            this.scratchVec.set(
              departure.mesh.position.x - sinH * 6 + rightX * 2.5,
              3.2,
              departure.mesh.position.z - cosH * 6 + rightZ * 2.5,
            ),
            1 - Math.exp(-dt * 3.5),
          );
          this.cameraRig.camera.lookAt(
            departure.mesh.position.x,
            1.0,
            departure.mesh.position.z,
          );
          this.updateSpeechBubble();
        } else {
          this.headlightSpot.intensity = 0;
          this.player.step(
            dt,
            this.cameraRig.yaw,
            this.combinedColliders,
            this.world.worldBounds,
          );
          this.cameraRig.step(dt, this.player.position);
          this.evaluateProximity();
          this.updateFloatingLabels();
          this.updateSpeechBubble();
        }
      } else {
        this.menuOrbitAngle += dt * 0.14;
        this.cameraRig.camera.position.set(
          Math.sin(this.menuOrbitAngle) * 20,
          9.5,
          Math.cos(this.menuOrbitAngle) * 18,
        );
        this.cameraRig.camera.lookAt(0, 1.0, -2);
      }

      this.renderer.render(this.scene, this.cameraRig.camera);
    };

    tick();
  }

  pause(): void {
    this.paused = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  resume(): void {
    if (!this.paused) return;
    this.start();
  }

  dispose(): void {
    this.finishTowDelivery(true);
    this.pause();
    this.resizeObserver.disconnect();
    for (const job of [...this.staffWorkQueue, ...this.activeStaffWork.values()]) {
      if (job.statusEl.parentElement === this.labelsLayer) {
        this.labelsLayer.removeChild(job.statusEl);
      }
    }
    this.staffWorkQueue.length = 0;
    this.activeStaffWork.clear();
    this.staffCommutes.clear();
    document.removeEventListener('visibilitychange', this.onVisibilityBound);
    this.renderer.domElement.removeEventListener(
      'webglcontextlost',
      this.onContextLostBound,
    );
    this.clearGroup(this.vehiclesGroup);
    this.clearGroup(this.npcsGroup);
    this.clearGroup(this.saleDepartureGroup);
    this.saleDepartures.length = 0;
    this.clearGroup(this.effectsGroup);
    this.clearGroup(this.ambientGroup);
    disposeObject3D(this.world.root);
    disposeObject3D(this.player.rig.root);
    this.meshFactory.disposeShared();
    this.cameraRig.dispose();
    this.player.dispose();
    this.drive.dispose();
    this.renderer.dispose();
  }
}
