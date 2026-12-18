import * as THREE from 'three';
import type { VehiclePartsRig } from '@/scenes/VehicleMeshFactory';

export interface AABB2D {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface WorldSpot {
  x: number;
  z: number;
  ry: number;
  y?: number;
}

export interface WorldAnchor {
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
  x: number;
  z: number;
  radius: number;
}

export interface BuiltWorldHub {
  root: THREE.Group;
  trafficSignals: {
    red: THREE.MeshStandardMaterial;
    amber: THREE.MeshStandardMaterial;
    green: THREE.MeshStandardMaterial;
    offset: number;
  }[];
  animatedShutters: THREE.Group[];
  showroomEmptyLotGroup: THREE.Group;
  showroomBuiltBuildingGroup: THREE.Group;
  showroomVipGroup: THREE.Group;
  motoDealerEmptyGroup: THREE.Group;
  motoDealerBuiltGroup: THREE.Group;
  truckDealerEmptyGroup: THREE.Group;
  truckDealerBuiltGroup: THREE.Group;
  busDealerEmptyGroup: THREE.Group;
  busDealerBuiltGroup: THREE.Group;
  workshopLiftArms: { bayX: number; bayZ: number; group: THREE.Group }[];
  towTruckGroup: THREE.Group;
  updateShowroomSign: (name: string, isVip: boolean) => void;
  nightLampMats: THREE.MeshStandardMaterial[];
  staticColliders: AABB2D[];
  worldBounds: AABB2D;
  workshopSpots: readonly WorldSpot[];
  workshopLiftSpots: readonly WorldSpot[];
  workshopTerraceSpots: readonly WorldSpot[];
  showroomSpots: readonly WorldSpot[];
  motoDealerSpots: readonly WorldSpot[];
  truckDealerSpots: readonly WorldSpot[];
  busDealerSpots: readonly WorldSpot[];
  marketSpots: readonly WorldSpot[];
  neighborhoodCarSpots: readonly WorldSpot[];
  auctionCarSpots: readonly WorldSpot[];
  codSpots: readonly WorldSpot[];
  junkyardSpots: readonly WorldSpot[];
  playerHomeSpot: WorldSpot;
  anchors: readonly WorldAnchor[];
  partsClerkSpot: WorldSpot;
  spbuClerkSpot: WorldSpot;
  marketDealerSpot: WorldSpot;
  auctioneerSpot: WorldSpot;
  junkyardClerkSpot: WorldSpot;
  mechanicStaffSpot: WorldSpot;
  salesStaffSpot: WorldSpot;
}

export const WORLD_BOUNDS: AABB2D = {
  minX: -90,
  maxX: 92,
  minZ: -80,
  maxZ: 78,
};

export const WORKSHOP_LIFT_SPOTS: readonly WorldSpot[] = [
  { x: -13.5, z: -11.0, ry: 0 },
  { x: -7.5, z: -11.0, ry: 0 },
];

export const WORKSHOP_TERRACE_SPOTS: readonly WorldSpot[] = [
  { x: -12.3, z: -3.3, ry: 0 },
  { x: -8.7, z: -3.3, ry: 0 },
  { x: -15.9, z: -3.3, ry: 0 },
  { x: -5.1, z: -3.3, ry: 0 },
  { x: -19.5, z: -3.3, ry: 0 },
  { x: -1.5, z: -3.3, ry: 0 },
];

export const TOW_TRUCK_HOME_SPOT: WorldSpot = {
  x: 2.8,
  z: -3.5,
  ry: 0,
};

export const WORKSHOP_PARKING_SPOTS: readonly WorldSpot[] = [
  ...WORKSHOP_LIFT_SPOTS,
  ...WORKSHOP_TERRACE_SPOTS.slice(0, 4),
];

export const SHOWROOM_PARKING_SPOTS: readonly WorldSpot[] = [
  { x: 9.0, z: -11.0, ry: -0.35, y: 0.92 },
  { x: 15.0, z: -11.0, ry: -0.35, y: 0.92 },
  { x: 20.6, z: -11.0, ry: -0.35, y: 0.92 },
  { x: 9.0, z: -4.2, ry: 0.35 },
  { x: 15.0, z: -4.2, ry: 0.35 },
  { x: 20.6, z: -4.2, ry: 0.35 },
];

export const MOTO_DEALER_SPOTS: readonly WorldSpot[] = [
  { x: -17.0, z: 36.8, ry: 0.35 },
  { x: -13.0, z: 36.8, ry: 0.35 },
  { x: -9.0, z: 36.8, ry: -0.35 },
  { x: -5.0, z: 36.8, ry: -0.35 },
];

export const TRUCK_DEALER_SPOTS: readonly WorldSpot[] = [
  { x: -52.0, z: 37.5, ry: 0.2 },
  { x: -46.5, z: 37.5, ry: 0.2 },
  { x: -41.0, z: 37.5, ry: 0.2 },
];

export const BUS_DEALER_SPOTS: readonly WorldSpot[] = [
  { x: 40.5, z: 37.8, ry: 0.15 },
  { x: 47.0, z: 37.8, ry: 0.15 },
  { x: 53.5, z: 37.8, ry: 0.15 },
];

export const MARKET_PARKING_SPOTS: readonly WorldSpot[] = [
  { x: 3.5, z: 12.0, ry: Math.PI },
  { x: 9.0, z: 12.0, ry: Math.PI },
  { x: 14.5, z: 12.0, ry: Math.PI },
  { x: 20.0, z: 12.0, ry: Math.PI },
  { x: 3.5, z: 18.8, ry: 0 },
  { x: 9.0, z: 18.8, ry: 0 },
  { x: 14.5, z: 18.8, ry: 0 },
  { x: 20.0, z: 18.8, ry: 0 },
];

export const NEIGHBORHOOD_CAR_SPOTS: readonly WorldSpot[] = [
  { x: 38.5, z: -6.5, ry: 0 },
  { x: 54.0, z: -6.5, ry: 0 },
  { x: 42.0, z: 12.2, ry: Math.PI },
];

export const AUCTION_CAR_SPOTS: readonly WorldSpot[] = [
  { x: -45.5, z: -7.5, ry: 0.35 },
  { x: -45.5, z: 11.2, ry: 2.6 },
];

export const COD_MEETUP_SPOTS: readonly WorldSpot[] = [
  { x: 12.0, z: -61.2, ry: 0 },
  { x: -11.5, z: -42.5, ry: 0.25 },
  { x: 12.5, z: 40.5, ry: Math.PI },
];

export const JUNKYARD_CAR_SPOTS: readonly WorldSpot[] = [
  { x: -57.5, z: 54.8, ry: 0.2 },
  { x: -50.0, z: 54.8, ry: -0.15 },
  { x: -42.5, z: 54.8, ry: 0.18 },
  { x: -55.0, z: 65.5, ry: Math.PI / 2 },
];

export const PLAYER_HOME_SPOT: WorldSpot = {
  x: 47.0,
  z: -41.2,
  ry: 0,
};

/**
 * Builds an expansive 2D multi-block automotive district with intersecting roads,
 * detailed dealership architecture (framed glass portals, doors, rolling shutters,
 * interior/exterior night lights, window mullions, awnings, props), expanded
 * suburbs, SPBU fuel station, City Park, and Seized-Asset Auction Plaza.
 */
export function buildCompactDealershipWorld(): BuiltWorldHub {
  const root = new THREE.Group();
  const staticColliders: AABB2D[] = [];
  const animatedShutters: THREE.Group[] = [];
  const unitBox = new THREE.BoxGeometry(1, 1, 1);

  const addBlock = (
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    collider = false,
  ) => {
    const m = new THREE.Mesh(unitBox, mat);
    m.scale.set(w, h, d);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    m.castShadow = collider;
    parent.add(m);
    if (collider) {
      staticColliders.push({
        minX: x - w / 2,
        maxX: x + w / 2,
        minZ: z - d / 2,
        maxZ: z + d / 2,
      });
    }
    return m;
  };

  // Shared Architectural & Street Materials
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x1e3a2f, roughness: 0.95 });
  const parkGrassMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.9 });
  const asphaltMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.9 });
  const asphaltSize = 128;
  const asphaltPixels = new Uint8Array(asphaltSize * asphaltSize * 4);
  let asphaltSeed = 0x5eed1234;
  for (let i = 0; i < asphaltSize * asphaltSize; i++) {
    asphaltSeed = (Math.imul(asphaltSeed, 1664525) + 1013904223) >>> 0;
    const grain = 164 + ((asphaltSeed >>> 24) % 45);
    const offset = i * 4;
    asphaltPixels[offset] = grain;
    asphaltPixels[offset + 1] = grain;
    asphaltPixels[offset + 2] = grain;
    asphaltPixels[offset + 3] = 255;
  }
  const asphaltTexture = new THREE.DataTexture(
    asphaltPixels,
    asphaltSize,
    asphaltSize,
    THREE.RGBAFormat,
  );
  asphaltTexture.wrapS = THREE.RepeatWrapping;
  asphaltTexture.wrapT = THREE.RepeatWrapping;
  asphaltTexture.minFilter = THREE.LinearMipmapLinearFilter;
  asphaltTexture.magFilter = THREE.LinearFilter;
  asphaltTexture.generateMipmaps = true;
  asphaltTexture.colorSpace = THREE.SRGBColorSpace;
  asphaltTexture.needsUpdate = true;
  const roadSurfaceMat = new THREE.MeshStandardMaterial({
    color: 0x2c333b,
    map: asphaltTexture,
    roughness: 0.96,
  });
  const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 });
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 });
  const darkTrimMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55, metalness: 0.35 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.25, metalness: 0.85 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.5 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
  const wallAccentMat = new THREE.MeshStandardMaterial({ color: 0x293548, roughness: 0.78 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 });
  const woodDoorMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.7 });
  const blueMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.45, metalness: 0.4 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 });
  const emeraldMat = new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.55 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
  const canopyMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 });
  const houseWallMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.85 });
  const housePlinthMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 });
  const houseRoofA = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.75 });
  const houseRoofB = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.75 });
  const houseRoofC = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.75 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    roughness: 0.12,
    metalness: 0.35,
    transparent: true,
    opacity: 0.36,
  });
  const marbleMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.3, metalness: 0.35 });
  const roadPatchMat = new THREE.MeshStandardMaterial({ color: 0x303840, roughness: 0.98 });
  const utilityMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.75, metalness: 0.35 });
  const manholeMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.82, metalness: 0.55 });

  // Emissive Lighting Materials driven by DayNightCycle
  const lampBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfbbf24,
    emissiveIntensity: 0.15,
  });
  const coolLedMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0xbae6fd,
    emissiveIntensity: 0.2,
  });
  const warmWindowMat = new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.12,
    roughness: 0.35,
  });
  const nightLampMats = [lampBulbMat, coolLedMat, warmWindowMat];

  // Reusable Architectural Helpers (zero extra colliders where open doorways exist)
  const addFramedWindow = (
    parent: THREE.Object3D,
    w: number,
    h: number,
    cx: number,
    cy: number,
    cz: number,
    alongZ = false,
    glowing = true,
  ) => {
    const paneMat = glowing ? warmWindowMat : glassMat;
    if (!alongZ) {
      addBlock(parent, w + 0.18, h + 0.18, 0.14, whiteMat, cx, cy, cz);
      addBlock(parent, w, h, 0.18, paneMat, cx, cy, cz);
      addBlock(parent, 0.08, h, 0.2, darkTrimMat, cx, cy, cz);
      addBlock(parent, w + 0.24, 0.1, 0.28, housePlinthMat, cx, cy - h / 2 - 0.06, cz);
    } else {
      addBlock(parent, 0.14, h + 0.18, w + 0.18, whiteMat, cx, cy, cz);
      addBlock(parent, 0.18, h, w, paneMat, cx, cy, cz);
      addBlock(parent, 0.2, h, 0.08, darkTrimMat, cx, cy, cz);
      addBlock(parent, 0.28, 0.1, w + 0.24, housePlinthMat, cx, cy - h / 2 - 0.06, cz);
    }
  };

  const addDetailedDoor = (
    parent: THREE.Object3D,
    cx: number,
    cz: number,
    facingDir: 1 | -1,
    isGlassDoor = false,
    withPorchLamp = true,
  ) => {
    const frameD = 0.22;
    const leafMat = isGlassDoor ? glassMat : woodDoorMat;
    // Outer doorway frame posts & lintel
    addBlock(parent, 0.12, 2.35, frameD, whiteMat, cx - 0.62, 1.18, cz);
    addBlock(parent, 0.12, 2.35, frameD, whiteMat, cx + 0.62, 1.18, cz);
    addBlock(parent, 1.36, 0.14, frameD + 0.04, whiteMat, cx, 2.38, cz);
    // Door leaf + upper glass transom window + chrome handle
    addBlock(parent, 1.12, 2.24, 0.12, leafMat, cx, 1.12, cz);
    if (!isGlassDoor) {
      addBlock(parent, 0.68, 0.56, 0.15, warmWindowMat, cx, 1.72, cz);
    }
    addBlock(parent, 0.08, 0.28, 0.1, chromeMat, cx + 0.42, 1.08, cz + facingDir * 0.09);
    // Doorstep threshold
    addBlock(parent, 1.6, 0.12, 0.72, housePlinthMat, cx, 0.06, cz + facingDir * 0.34);
    if (withPorchLamp) {
      addBlock(parent, 0.16, 0.16, 0.18, darkTrimMat, cx - 0.85, 2.05, cz + facingDir * 0.1);
      addBlock(parent, 0.18, 0.22, 0.18, lampBulbMat, cx - 0.85, 1.9, cz + facingDir * 0.16);
    }
  };

  const addRollUpShutter = (
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    width: number,
    slatCount: number,
    openOffset: number,
  ) => {
    const shutter = new THREE.Group();
    shutter.position.set(x, y, z);
    for (let slat = 0; slat < slatCount; slat++) {
      addBlock(shutter, width, 0.12, 0.08, utilityMat, 0, slat * 0.18, 0);
    }
    shutter.userData.closedY = y;
    shutter.userData.openY = y + openOffset;
    parent.add(shutter);
    animatedShutters.push(shutter);
    return shutter;
  };

  const addWallSconce = (parent: THREE.Object3D, x: number, y: number, z: number, nz = 1) => {
    addBlock(parent, 0.22, 0.14, 0.16, darkTrimMat, x, y, z);
    addBlock(parent, 0.28, 0.12, 0.2, lampBulbMat, x, y - 0.1, z + nz * 0.05);
  };

  // Ground Plane (210m x 190m expanded metropolitan district)
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(210, 190), grassMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(1, -0.03, -1);
  root.add(ground);

  // === EXPANDED 2D METROPOLITAN ROAD GRID ===
  addBlock(root, 162, 0.04, 6.2, asphaltMat, 0, 0, 4.2); // Main Ave
  addBlock(root, 162, 0.04, 6.0, asphaltMat, 0, 0, -26.0); // North Ave
  addBlock(root, 162, 0.04, 6.0, asphaltMat, 0, 0, 27.5); // South Ave
  addBlock(root, 162, 0.04, 6.2, asphaltMat, 0, 0, -56.0); // Grand Downtown Ave
  addBlock(root, 6.0, 0.04, 138, asphaltMat, -26.5, 0, -5.0); // West Blvd
  addBlock(root, 6.0, 0.04, 138, asphaltMat, 28.0, 0, -5.0); // East Blvd
  addBlock(root, 5.8, 0.04, 132, asphaltMat, -69.0, 0, -5.0); // West Ring Ave
  addBlock(root, 5.8, 0.04, 132, asphaltMat, 71.0, 0, -5.0); // East Ring Ave

  const addRoadSurface = (width: number, depth: number, x: number, z: number) => {
    const geometry = new THREE.PlaneGeometry(width, depth);
    const uv = geometry.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, (uv.getX(i) * width) / 5, (uv.getY(i) * depth) / 5);
    }
    uv.needsUpdate = true;
    const surface = new THREE.Mesh(geometry, roadSurfaceMat);
    surface.rotation.x = -Math.PI / 2;
    surface.position.set(x, 0.023, z);
    surface.receiveShadow = true;
    root.add(surface);
  };
  addRoadSurface(162, 6.2, 0, 4.2);
  addRoadSurface(162, 6.0, 0, -26.0);
  addRoadSurface(162, 6.0, 0, 27.5);
  addRoadSurface(162, 6.2, 0, -56.0);
  addRoadSurface(6.0, 138, -26.5, -5.0);
  addRoadSurface(6.0, 138, 28.0, -5.0);
  addRoadSurface(5.8, 132, -69.0, -5.0);
  addRoadSurface(5.8, 132, 71.0, -5.0);

  const isAxisIntersection = (x: number, z: number) =>
    Math.abs(x - -26.5) < 3.6 ||
    Math.abs(x - 28.0) < 3.6 ||
    Math.abs(x - -69.0) < 3.5 ||
    Math.abs(x - 71.0) < 3.5 ||
    Math.abs(z - 4.2) < 3.8 ||
    Math.abs(z - -26.0) < 3.8 ||
    Math.abs(z - 27.5) < 3.8 ||
    Math.abs(z - -56.0) < 3.8;

  const horizontalRoads = [4.2, -26.0, 27.5, -56.0];
  const verticalRoads = [-26.5, 28.0, -69.0, 71.0];
  for (const z of horizontalRoads) {
    for (let x = -78; x <= 78; x += 4.2) {
      if (verticalRoads.some((axisX) => Math.abs(x - axisX) < 4.0)) continue;
      addBlock(root, 4.15, 0.035, 0.08, whiteMat, x, 0.027, z - 2.7);
      addBlock(root, 4.15, 0.035, 0.08, whiteMat, x, 0.027, z + 2.7);
    }
  }
  for (const x of verticalRoads) {
    for (let z = -68; z <= 56; z += 4.2) {
      if (horizontalRoads.some((axisZ) => Math.abs(z - axisZ) < 4.0)) continue;
      addBlock(root, 0.08, 0.035, 4.15, whiteMat, x - 2.7, 0.027, z);
      addBlock(root, 0.08, 0.035, 4.15, whiteMat, x + 2.7, 0.027, z);
    }
  }
  for (const x of [-26.5, 28.0]) {
    for (const z of [4.2, -26.0]) {
      for (const side of [-1, 1]) {
        for (let i = -2; i <= 2; i++) {
          addBlock(
            root,
            0.36,
            0.04,
            4.5,
            whiteMat,
            x + side * 4.2 + i * 0.66,
            0.03,
            z,
          );
          addBlock(
            root,
            4.5,
            0.04,
            0.36,
            whiteMat,
            x,
            0.03,
            z + side * 4.2 + i * 0.66,
          );
        }
      }
    }
  }

  const roadPatches: [number, number, number, number][] = [
    [-55, 4.2, 2.4, 0.75],
    [-8, -26.0, 1.8, 0.65],
    [52, 27.5, 2.1, 0.8],
    [42, -56.0, 2.6, 0.7],
  ];
  for (const [x, z, w, d] of roadPatches) {
    addBlock(root, w, 0.018, d, roadPatchMat, x, 0.032, z + 1.4);
  }
  const manholeGeometry = new THREE.CylinderGeometry(0.42, 0.42, 0.035, 16);
  const manholeSpots: [number, number][] = [
    [-31.5, 4.2],
    [33.0, -26.0],
    [-64.0, 27.5],
    [66.0, -56.0],
  ];
  for (const [x, z] of manholeSpots) {
    const cover = new THREE.Mesh(manholeGeometry, manholeMat);
    cover.position.set(x, 0.045, z);
    root.add(cover);
    for (let slot = -1; slot <= 1; slot++) {
      addBlock(root, 0.42, 0.012, 0.035, darkTrimMat, x, 0.069, z + slot * 0.12);
    }
  }

  for (let x = -78; x <= 78; x += 5.0) {
    if (!isAxisIntersection(x, 1000)) {
      addBlock(root, 2.3, 0.05, 0.18, whiteMat, x, 0.005, 4.2);
      addBlock(root, 2.3, 0.05, 0.18, whiteMat, x, 0.005, -26.0);
      addBlock(root, 2.3, 0.05, 0.18, whiteMat, x, 0.005, 27.5);
      addBlock(root, 2.3, 0.05, 0.18, whiteMat, x, 0.005, -56.0);
    }
  }
  for (let z = -68; z <= 56; z += 5.0) {
    if (!isAxisIntersection(1000, z)) {
      addBlock(root, 0.18, 0.05, 2.3, whiteMat, -26.5, 0.005, z);
      addBlock(root, 0.18, 0.05, 2.3, whiteMat, 28.0, 0.005, z);
      addBlock(root, 0.18, 0.05, 2.3, whiteMat, -69.0, 0.005, z);
      addBlock(root, 0.18, 0.05, 2.3, whiteMat, 71.0, 0.005, z);
    }
  }
  for (let z = 1.8; z <= 6.6; z += 0.95) {
    addBlock(root, 2.6, 0.05, 0.4, whiteMat, -22.2, 0.006, z);
    addBlock(root, 2.6, 0.05, 0.4, whiteMat, 23.6, 0.006, z);
    addBlock(root, 2.6, 0.05, 0.4, whiteMat, 32.4, 0.006, z);
    addBlock(root, 2.6, 0.05, 0.4, whiteMat, -22.2, 0.006, z - 60.2);
    addBlock(root, 2.6, 0.05, 0.4, whiteMat, 23.6, 0.006, z - 60.2);
  }

  // Sidewalks
  addBlock(root, 44, 0.08, 1.5, sidewalkMat, 1.0, 0.02, 0.35);
  addBlock(root, 44, 0.08, 1.5, sidewalkMat, 1.0, 0.02, 8.05);
  addBlock(root, 44, 0.08, 1.4, sidewalkMat, 1.0, 0.02, -22.2);
  addBlock(root, 44, 0.08, 1.4, sidewalkMat, 1.0, 0.02, 23.8);
  addBlock(root, 128, 0.08, 1.6, sidewalkMat, 1.0, 0.02, -59.8);
  for (let x = -20; x <= 22; x += 3.5) {
    for (const z of [0.35, 8.05, -22.2, 23.8]) {
      addBlock(root, 0.035, 0.012, 1.32, concreteMat, x, 0.068, z);
    }
  }

  // === ZONE 1: DETAILED HD WORKSHOP / RESTORATION GARAGE (Solid Enclosed Walls + 2 Indoor Hydraulic Lift Bays) ===
  addBlock(root, 19.4, 0.08, 8.4, concreteMat, -12.5, 0.02, -10.9);
  // Structural concrete back wall (z = -15.0), west wall (x = -22.0), & solid east partition wall (x = -3.0)
  addBlock(root, 19.6, 4.9, 0.52, wallMat, -12.5, 2.45, -15.0, true);
  addBlock(root, 19.2, 1.15, 0.58, wallAccentMat, -12.5, 0.58, -14.95);
  addBlock(root, 0.52, 4.9, 8.6, wallMat, -22.0, 2.45, -10.9, true);
  addBlock(root, 0.52, 4.9, 8.6, wallMat, -3.0, 2.45, -10.9, true);
  addBlock(root, 0.58, 1.15, 8.0, wallAccentMat, -3.05, 0.58, -10.9);
  // Roof slab + solid front upper lintel wall (zero gaps above gates!) + vent fan + exhaust pipe
  addBlock(root, 19.8, 0.36, 8.8, roofMat, -12.5, 4.98, -10.9);
  addBlock(root, 19.6, 1.25, 0.44, wallMat, -12.5, 4.28, -6.8);
  addBlock(root, 19.8, 0.24, 0.3, stripeMat, -12.5, 5.02, -6.52);
  addBlock(root, 1.5, 0.45, 1.5, chromeMat, -15.5, 5.32, -12.0);
  addBlock(root, 0.4, 1.4, 0.4, darkTrimMat, -19.5, 5.72, -13.5);
  // Front structural columns & 2 Dedicated Car Entry Bay Gates (Bay 1: x=-13.5, Bay 2: x=-7.5 at z=-6.8)
  addBlock(root, 0.56, 4.9, 0.56, stripeMat, -3.1, 2.45, -6.8, true);
  addBlock(root, 0.56, 4.9, 0.56, stripeMat, -10.6, 2.45, -6.8, true);
  addBlock(root, 0.56, 4.9, 0.56, stripeMat, -16.8, 2.45, -6.8, true);
  addBlock(root, 0.56, 4.9, 0.56, stripeMat, -21.9, 2.45, -6.8, true);
  // Solid wall infill at far west workshop bay & office corner so zero wall holes exist
  addBlock(root, 4.8, 4.9, 0.42, wallMat, -19.4, 2.45, -6.8, true);
  for (const bx of [-13.7, -7.5]) {
    // Dedicated Car Entry Portal Header LED + Overhead Roll-Up Shutter + Threshold Ramp + Corner Bollards
    addBlock(root, 5.4, 0.14, 0.34, coolLedMat, bx, 3.62, -6.7);
    addBlock(root, 5.0, 0.08, 1.1, sidewalkMat, bx, 0.04, -6.35);
    addBlock(root, 4.6, 0.05, 0.14, stripeMat, bx, 0.06, -6.8);
    addRollUpShutter(root, bx, 0.12, -6.42, 4.5, 14, 3.05);
    for (let s = 0; s < 3; s++) {
      addBlock(root, 5.2, 0.22, 0.16, chromeMat, bx, 4.45 - s * 0.26, -6.82);
    }
    addBlock(root, 0.2, 0.85, 0.2, stripeMat, bx - 2.45, 0.42, -6.25, true);
    addBlock(root, 0.2, 0.85, 0.2, stripeMat, bx + 2.45, 0.42, -6.25, true);
  }
  // Workshop side office room door (east corner) & clerestory side windows
  addBlock(root, 2.0, 3.7, 0.36, wallMat, -4.1, 1.85, -6.8);
  addDetailedDoor(root, -4.1, -6.64, 1, true, true);
  addFramedWindow(root, 2.8, 1.25, -21.72, 2.75, -12.4, true, true);
  addFramedWindow(root, 2.8, 1.25, -21.72, 2.75, -8.8, true, true);

  // === ZONE 1B: TERAS DEPAN BENGKEL TERBUKA (Expanded Open-Air Terrace Queue + Front Tow Truck Pad WITHOUT Canopy) ===
  addBlock(root, 26.8, 0.08, 7.3, concreteMat, -8.8, 0.025, -3.25);
  addBlock(root, 26.8, 0.05, 0.16, stripeMat, -8.8, 0.055, -0.05);
  addBlock(root, 0.16, 0.05, 7.3, stripeMat, 4.52, 0.055, -3.25);
  // 6 Open-Air Parking Queue Slot Markings on the expanded Workshop Terrace
  for (const spot of WORKSHOP_TERRACE_SPOTS) {
    addBlock(root, 2.85, 0.02, 4.7, asphaltMat, spot.x, 0.045, spot.z);
    addBlock(root, 0.08, 0.025, 4.7, whiteMat, spot.x - 1.45, 0.058, spot.z);
    addBlock(root, 0.08, 0.025, 4.7, whiteMat, spot.x + 1.45, 0.058, spot.z);
    addBlock(root, 2.1, 0.08, 0.18, stripeMat, spot.x, 0.075, spot.z - 2.15);
  }
  // Dedicated Front Service Pad for Mobil Derek right in front of Bengkel (x=2.8, z=-3.5)
  addBlock(root, 3.0, 0.022, 6.2, asphaltMat, TOW_TRUCK_HOME_SPOT.x, 0.045, TOW_TRUCK_HOME_SPOT.z);
  addBlock(root, 0.1, 0.025, 6.2, stripeMat, TOW_TRUCK_HOME_SPOT.x - 1.5, 0.058, TOW_TRUCK_HOME_SPOT.z);
  addBlock(root, 0.1, 0.025, 6.2, stripeMat, TOW_TRUCK_HOME_SPOT.x + 1.5, 0.058, TOW_TRUCK_HOME_SPOT.z);
  // Customer outdoor bench tucked clear of parking lanes + corner planters
  addBlock(root, 2.0, 0.44, 0.6, woodDoorMat, -19.6, 0.26, -6.15, true);
  addBlock(root, 0.55, 0.48, 0.55, canopyMat, -21.7, 0.26, -0.35, true);
  addBlock(root, 0.55, 0.48, 0.55, canopyMat, 4.15, 0.26, -0.35, true);

  // Overhead bright LED shop light fixtures + front exterior sconces
  for (const lx of [-16.5, -10.5]) {
    for (const lz of [-8.8, -12.8]) {
      addBlock(root, 2.4, 0.12, 0.36, darkTrimMat, lx, 4.72, lz);
      addBlock(root, 2.2, 0.08, 0.26, coolLedMat, lx, 4.65, lz);
    }
  }
  addWallSconce(root, -17.0, 4.8, -6.5, 1);
  addWallSconce(root, -8.0, 4.8, -6.5, 1);
  // Hydraulic 2-Post Heavy Car Lifts + Animated Lift Arms inside Bay 1 (-13.5, -11.0) & Bay 2 (-7.5, -11.0)
  const workshopLiftArms: { bayX: number; bayZ: number; group: THREE.Group }[] = [];
  for (const lx of [-13.5, -7.5]) {
    addBlock(root, 2.2, 0.08, 4.2, darkTrimMat, lx, 0.04, -11.0);
    // Twin heavy blue 2-post hydraulic columns flanking each bay
    addBlock(root, 0.32, 3.85, 0.34, blueMat, lx - 1.55, 1.92, -11.0, true);
    addBlock(root, 0.32, 3.85, 0.34, blueMat, lx + 1.55, 1.92, -11.0, true);
    addBlock(root, 0.72, 0.12, 0.72, chromeMat, lx - 1.55, 0.07, -11.0);
    addBlock(root, 0.72, 0.12, 0.72, chromeMat, lx + 1.55, 0.07, -11.0);
    addBlock(root, 3.4, 0.2, 0.28, blueMat, lx, 3.85, -11.0); // Top hydraulic equalizer crossbar

    const armGroup = new THREE.Group();
    addBlock(armGroup, 0.26, 0.22, 0.44, stripeMat, lx - 1.38, 0.14, -11.0);
    addBlock(armGroup, 0.26, 0.22, 0.44, stripeMat, lx + 1.38, 0.14, -11.0);
    // Extending support arms & rubber lift pads underneath chassis frame
    addBlock(armGroup, 2.55, 0.09, 0.16, stripeMat, lx, 0.1, -10.05);
    addBlock(armGroup, 2.55, 0.09, 0.16, stripeMat, lx, 0.1, -11.95);
    root.add(armGroup);
    workshopLiftArms.push({ bayX: lx, bayZ: -11.0, group: armGroup });
  }
  addBlock(root, 2.4, 1.25, 0.9, redMat, -18.5, 0.62, -14.2, true); // tool chest
  addBlock(root, 2.1, 0.1, 0.08, chromeMat, -18.5, 0.92, -13.72);
  addBlock(root, 0.55, 1.05, 0.55, blueMat, -16.2, 0.52, -14.1, true); // air compressor tank
  addBlock(root, 3.6, 1.0, 1.0, sidewalkMat, -6.5, 0.5, -14.2, true); // workbench
  addBlock(root, 0.8, 0.45, 0.5, redMat, -5.8, 1.22, -14.2); // bench grinder

  // === ZONE 1C: MOBIL DEREK HD (Articulated Doors, Hood, Crane Boom, Winch, Hook, Headlights/Taillights & Interior) ===
  const towTruckGroup = new THREE.Group();
  towTruckGroup.position.set(TOW_TRUCK_HOME_SPOT.x, 0, TOW_TRUCK_HOME_SPOT.z);

  const towPaintMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.28,
    metalness: 0.35,
  });
  const towBedMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.48,
    metalness: 0.6,
  });
  const towHeadlightMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfef08a,
    emissiveIntensity: 0.42,
    roughness: 0.15,
  });
  const towBrakeMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.32,
    roughness: 0.25,
  });
  const towReverseMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xffffff,
    emissiveIntensity: 0.18,
    roughness: 0.25,
  });
  const towLeftSignalMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.22,
    roughness: 0.28,
  });
  const towRightSignalMat = towLeftSignalMat.clone();

  // Chassis frame rails, side toolboxes, fuel tank & heavy front/rear bumpers
  addBlock(towTruckGroup, 1.92, 0.22, 5.45, darkTrimMat, 0, 0.54, -0.05);
  addBlock(towTruckGroup, 2.26, 0.28, 0.34, darkTrimMat, 0, 0.54, 2.72); // Heavy front steel bumper
  addBlock(towTruckGroup, 0.65, 0.18, 0.05, whiteMat, 0, 0.5, 2.9); // Front license plate
  addBlock(towTruckGroup, 2.22, 0.26, 0.3, darkTrimMat, 0, 0.52, -2.72); // Rear steel bumper
  addBlock(towTruckGroup, 0.34, 0.26, 0.92, chromeMat, 0.88, 0.46, 0.35); // Side chrome fuel tank
  addBlock(towTruckGroup, 0.34, 0.3, 0.98, towPaintMat, -0.88, 0.46, 0.35); // Diamond side toolbox
  addBlock(towTruckGroup, 0.18, 0.08, 0.82, chromeMat, 1.12, 0.38, 1.48); // Cab side step L
  addBlock(towTruckGroup, 0.18, 0.08, 0.82, chromeMat, -1.12, 0.38, 1.48); // Cab side step R

  // Headlights, front amber turn signals, fog lights, grille & rear brake/reverse clusters
  addBlock(towTruckGroup, 0.36, 0.18, 0.08, towHeadlightMat, -0.78, 0.82, 2.68);
  addBlock(towTruckGroup, 0.36, 0.18, 0.08, towHeadlightMat, 0.78, 0.82, 2.68);
  addBlock(towTruckGroup, 0.18, 0.14, 0.08, towRightSignalMat, -0.98, 0.82, 2.66);
  addBlock(towTruckGroup, 0.18, 0.14, 0.08, towLeftSignalMat, 0.98, 0.82, 2.66);
  addBlock(towTruckGroup, 0.22, 0.1, 0.06, towHeadlightMat, -0.68, 0.52, 2.9); // Bumper fog L
  addBlock(towTruckGroup, 0.22, 0.1, 0.06, towHeadlightMat, 0.68, 0.52, 2.9); // Bumper fog R
  addBlock(towTruckGroup, 0.98, 0.38, 0.08, darkTrimMat, 0, 0.84, 2.68); // Front radiator grille
  for (let gx = -0.36; gx <= 0.36; gx += 0.18) {
    addBlock(towTruckGroup, 0.05, 0.34, 0.1, chromeMat, gx, 0.84, 2.7);
  }
  addBlock(towTruckGroup, 0.34, 0.14, 0.07, towBrakeMat, -0.82, 0.66, -2.86); // Rear taillight R
  addBlock(towTruckGroup, 0.34, 0.14, 0.07, towBrakeMat, 0.82, 0.66, -2.86); // Rear taillight L
  addBlock(towTruckGroup, 0.18, 0.12, 0.07, towReverseMat, -0.52, 0.66, -2.86);
  addBlock(towTruckGroup, 0.18, 0.12, 0.07, towReverseMat, 0.52, 0.66, -2.86);

  // Engine Bay + Hinged Snout Hood (`hoodPivot` opens upward for inspection)
  addBlock(towTruckGroup, 2.12, 0.42, 0.68, towPaintMat, 0, 0.86, 2.3);
  addBlock(towTruckGroup, 0.72, 0.36, 0.48, darkTrimMat, 0, 0.96, 2.28); // Engine block
  addBlock(towTruckGroup, 0.46, 0.12, 0.34, chromeMat, 0, 1.14, 2.28); // Chrome valve cover
  addBlock(towTruckGroup, 0.16, 0.14, 0.16, blueMat, -0.45, 1.05, 2.26); // Coolant tank
  const towHoodPivot = new THREE.Group();
  towHoodPivot.position.set(0, 1.18, 1.98);
  addBlock(towHoodPivot, 2.04, 0.1, 0.68, towPaintMat, 0, 0.02, 0.32);
  addBlock(towHoodPivot, 0.75, 0.04, 0.46, darkTrimMat, 0, 0.07, 0.32); // Hood vent scoop
  towTruckGroup.add(towHoodPivot);

  // HD Cab Structure + Interior Seats, Dashboard, Speedometer & Steering Wheel + Roof Strobes
  addBlock(towTruckGroup, 2.1, 0.1, 1.12, darkTrimMat, 0, 0.68, 1.44); // Cab floor
  addBlock(towTruckGroup, 2.12, 1.32, 0.12, towPaintMat, 0, 1.34, 0.9); // Rear bulkhead
  addBlock(towTruckGroup, 1.65, 0.46, 0.06, glassMat, 0, 1.56, 0.91); // Rear cab window
  addBlock(towTruckGroup, 2.14, 0.12, 1.18, towPaintMat, 0, 2.04, 1.46); // Cab roof
  addBlock(towTruckGroup, 0.14, 0.74, 0.14, towPaintMat, -1.0, 1.64, 1.96); // A-pillar R
  addBlock(towTruckGroup, 0.14, 0.74, 0.14, towPaintMat, 1.0, 1.64, 1.96); // A-pillar L
  addBlock(towTruckGroup, 1.88, 0.64, 0.07, glassMat, 0, 1.62, 1.98); // Front windshield
  addBlock(towTruckGroup, 1.96, 0.32, 0.36, darkTrimMat, 0, 1.08, 1.78); // Interior dashboard
  addBlock(towTruckGroup, 0.56, 0.34, 0.46, darkTrimMat, 0.42, 0.92, 1.34); // Driver seat base
  addBlock(towTruckGroup, 0.52, 0.56, 0.14, darkTrimMat, 0.42, 1.24, 1.14); // Driver backrest
  addBlock(towTruckGroup, 0.56, 0.34, 0.46, darkTrimMat, -0.42, 0.92, 1.34); // Passenger seat
  addBlock(towTruckGroup, 0.52, 0.56, 0.14, darkTrimMat, -0.42, 1.24, 1.14);

  const towGaugeDial = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 0.04, 14),
    darkTrimMat,
  );
  towGaugeDial.rotation.x = Math.PI / 2;
  towGaugeDial.position.set(0.36, 1.24, 1.6);
  towTruckGroup.add(towGaugeDial);
  const towSpeedNeedlePivot = new THREE.Group();
  towSpeedNeedlePivot.position.set(0.36, 1.24, 1.57);
  addBlock(towSpeedNeedlePivot, 0.02, 0.08, 0.02, redMat, 0, 0.035, 0);
  towTruckGroup.add(towSpeedNeedlePivot);

  const towSteerWheelPivot = new THREE.Group();
  towSteerWheelPivot.position.set(0.38, 1.2, 1.52);
  towSteerWheelPivot.rotation.x = -0.35;
  const towWheelRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.14, 0.022, 8, 16),
    darkTrimMat,
  );
  towSteerWheelPivot.add(towWheelRim);
  addBlock(towSteerWheelPivot, 0.24, 0.03, 0.03, chromeMat, 0, 0, 0);
  towTruckGroup.add(towSteerWheelPivot);

  // Articulated Left & Right Cab Doors with glass windows, chrome handles & side wing mirrors
  const buildTowCabDoor = (side: 1 | -1) => {
    const doorPivot = new THREE.Group();
    doorPivot.position.set(side * 1.04, 0.72, 1.94);
    const doorCenterZ = -0.48;
    addBlock(doorPivot, 0.08, 0.62, 0.96, towPaintMat, 0, 0.31, doorCenterZ);
    addBlock(doorPivot, 0.09, 0.08, 0.94, darkTrimMat, side * 0.01, 0.28, doorCenterZ); // Side trim strip
    addBlock(doorPivot, 0.06, 0.05, 0.16, chromeMat, side * 0.04, 0.48, doorCenterZ - 0.28); // Chrome handle
    addBlock(doorPivot, 0.04, 0.46, 0.8, glassMat, 0, 0.85, doorCenterZ); // Door window glass
    addBlock(doorPivot, 0.08, 0.09, 0.96, towPaintMat, 0, 1.12, doorCenterZ); // Upper window frame
    addBlock(doorPivot, 0.08, 0.48, 0.09, towPaintMat, 0, 0.86, doorCenterZ - 0.43); // B-pillar edge
    addBlock(doorPivot, 0.22, 0.05, 0.05, darkTrimMat, side * 0.12, 0.64, doorCenterZ + 0.34); // Mirror arm
    addBlock(doorPivot, 0.08, 0.22, 0.12, darkTrimMat, side * 0.23, 0.72, doorCenterZ + 0.34); // Side mirror housing
    addBlock(doorPivot, 0.03, 0.18, 0.09, chromeMat, side * 0.22, 0.72, doorCenterZ + 0.3); // Mirror glass
    towTruckGroup.add(doorPivot);
    return doorPivot;
  };
  const towLeftDoorPivot = buildTowCabDoor(1);
  const towRightDoorPivot = buildTowCabDoor(-1);

  const cabDriverGroup = new THREE.Group();
  const cabDriverSkin = new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.75 });
  addBlock(cabDriverGroup, 0.44, 0.42, 0.3, emeraldMat, 0.38, 1.15, 1.38); // Seated driver torso behind steering wheel
  addBlock(cabDriverGroup, 0.32, 0.32, 0.32, cabDriverSkin, 0.38, 1.52, 1.38);
  addBlock(cabDriverGroup, 0.36, 0.12, 0.36, darkTrimMat, 0.38, 1.7, 1.38);
  cabDriverGroup.visible = false;
  towTruckGroup.add(cabDriverGroup);

  // Dual Roof Lightbar Strobe Beacons
  addBlock(towTruckGroup, 1.35, 0.1, 0.28, chromeMat, 0, 2.13, 1.52);
  const strobeGeo = new THREE.BoxGeometry(0.36, 0.18, 0.24);
  const strobeL = new THREE.Mesh(
    strobeGeo,
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 0.4 }),
  );
  strobeL.position.set(-0.42, 2.24, 1.52);
  const strobeR = new THREE.Mesh(
    strobeGeo,
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 0.4 }),
  );
  strobeR.position.set(0.42, 2.24, 1.52);
  towTruckGroup.add(strobeL, strobeR);

  // Rear Flatbed Deck + Safety Rails + Heavy Winch Gantry + Telescoping Hydraulic Crane Boom + Steel Cable & J-Hook
  addBlock(towTruckGroup, 2.18, 0.16, 3.6, towBedMat, 0, 0.74, -0.96);
  addBlock(towTruckGroup, 0.1, 0.18, 3.45, towPaintMat, -1.04, 0.9, -0.96); // Deck side rail R
  addBlock(towTruckGroup, 0.1, 0.18, 3.45, towPaintMat, 1.04, 0.9, -0.96); // Deck side rail L
  addBlock(towTruckGroup, 0.14, 0.92, 0.14, towPaintMat, -0.92, 1.24, 0.74); // Headache gantry post R
  addBlock(towTruckGroup, 0.14, 0.92, 0.14, towPaintMat, 0.92, 1.24, 0.74); // Headache gantry post L
  addBlock(towTruckGroup, 1.98, 0.16, 0.16, towPaintMat, 0, 1.66, 0.74);
  const winchDrum = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.18, 0.76, 14),
    chromeMat,
  );
  winchDrum.rotation.z = Math.PI / 2;
  winchDrum.position.set(0, 0.98, 0.56);
  towTruckGroup.add(winchDrum);

  // Hydraulic Crane Boom + Lift Cylinder + Top Pulley + Hanging Cable + Forged Tow Hook
  const craneBase = new THREE.Group();
  craneBase.position.set(0, 0.84, 0.35);
  const mainBoom = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 2.9), towPaintMat);
  mainBoom.position.set(0, 0.76, -1.18);
  mainBoom.rotation.x = -0.56;
  const innerBoom = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.18, 1.45), chromeMat);
  innerBoom.position.set(0, 1.38, -2.14);
  innerBoom.rotation.x = -0.56;
  const hydCylinder = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.45, 10), chromeMat);
  hydCylinder.position.set(0, 0.42, -0.92);
  hydCylinder.rotation.x = -0.95;
  const boomPulley = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.1, 14), darkTrimMat);
  boomPulley.rotation.z = Math.PI / 2;
  boomPulley.position.set(0, 1.72, -2.68);
  const dropCable = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.15, 8), chromeMat);
  dropCable.position.set(0, 1.14, -2.74);
  const hookBlock = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.14), redMat);
  hookBlock.position.set(0, 0.52, -2.74);
  const hookTip = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.028, 8, 14, Math.PI * 1.35), chromeMat);
  hookTip.position.set(0, 0.36, -2.74);
  craneBase.add(mainBoom, innerBoom, hydCylinder, boomPulley, dropCable, hookBlock, hookTip);
  towTruckGroup.add(craneBase);

  // Rear Underlift Wheel-Lift Stinger & Cradle Forks
  addBlock(towTruckGroup, 0.26, 0.14, 1.45, chromeMat, 0, 0.34, -2.95);
  addBlock(towTruckGroup, 1.68, 0.12, 0.2, towPaintMat, 0, 0.34, -3.62);
  addBlock(towTruckGroup, 0.16, 0.12, 0.48, towPaintMat, -0.76, 0.34, -3.45);
  addBlock(towTruckGroup, 0.16, 0.12, 0.48, towPaintMat, 0.76, 0.34, -3.45);

  // 6 HD Wheels with deep-dish chrome rims & center hubs (steerable front pair + dual rear axle)
  const towWheelGroups: THREE.Group[] = [];
  const wheelConfigs: Array<{ wx: number; wz: number; steerable: boolean; dual: boolean }> = [
    { wx: -1.04, wz: 2.08, steerable: true, dual: false },
    { wx: 1.04, wz: 2.08, steerable: true, dual: false },
    { wx: -1.0, wz: -1.62, steerable: false, dual: true },
    { wx: 1.0, wz: -1.62, steerable: false, dual: true },
  ];
  for (const cfg of wheelConfigs) {
    const wg = new THREE.Group();
    wg.position.set(cfg.wx, 0.42, cfg.wz);
    wg.userData.baseY = 0.42;
    wg.userData.steerable = cfg.steerable;

    const addSingleTire = (xOff: number, showHub: boolean) => {
      const tire = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.42, 0.26, 16),
        darkTrimMat,
      );
      tire.rotation.z = Math.PI / 2;
      tire.position.x = xOff;
      wg.add(tire);
      if (showHub) {
        const rim = new THREE.Mesh(
          new THREE.CylinderGeometry(0.24, 0.24, 0.28, 12),
          chromeMat,
        );
        rim.rotation.z = Math.PI / 2;
        rim.position.x = xOff;
        const hub = new THREE.Mesh(
          new THREE.CylinderGeometry(0.1, 0.1, 0.3, 10),
          darkTrimMat,
        );
        hub.rotation.z = Math.PI / 2;
        hub.position.x = xOff;
        wg.add(rim, hub);
      }
    };
    if (cfg.dual) {
      const sign = Math.sign(cfg.wx);
      addSingleTire(-sign * 0.14, false);
      addSingleTire(sign * 0.14, true);
    } else {
      addSingleTire(0, true);
    }
    towTruckGroup.add(wg);
    towWheelGroups.push(wg);
  }

  const towRig: VehiclePartsRig = {
    wheelMeshes: towWheelGroups,
    lights: {
      headlights: towHeadlightMat,
      brake: towBrakeMat,
      reverse: towReverseMat,
      leftSignal: towLeftSignalMat,
      rightSignal: towRightSignalMat,
    },
    leftDoorPivot: towLeftDoorPivot,
    rightDoorPivot: towRightDoorPivot,
    rearLeftDoorPivot: null,
    rearRightDoorPivot: null,
    hoodPivot: towHoodPivot,
    trunkPivot: null,
    speedNeedlePivot: towSpeedNeedlePivot,
    steerWheelPivot: towSteerWheelPivot,
    motoHandlePivot: null,
    motoSaddleY: 0.72,
    doorOpenLeft: 0,
    doorOpenRight: 0,
    hoodOpen: 0,
    trunkOpen: 0,
    targetDoorLeft: 0,
    targetDoorRight: 0,
    targetHood: 0,
    targetTrunk: 0,
    cockpitViewOffset: new THREE.Vector3(0.38, 1.48, 1.38),
    hasDoors: true,
    hasRearDoors: false,
    hasHood: true,
    hasTrunk: false,
    trunkIsTailgate: false,
    paintMat: towPaintMat,
  };
  towTruckGroup.userData.rig = towRig;
  towTruckGroup.userData.towWheels = towWheelGroups;
  towTruckGroup.userData.towStrobes = [strobeL, strobeR];
  towTruckGroup.userData.cabDriverGroup = cabDriverGroup;
  root.add(towTruckGroup);
  // Oil drums & spare tire stack
  for (let d = 0; d < 3; d++) {
    const drum = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 0.92, 12),
      d === 0 ? blueMat : d === 1 ? redMat : stripeMat,
    );
    drum.position.set(-20.9, 0.46, -13.8 + d * 0.8);
    root.add(drum);
  }
  for (let t = 0; t < 4; t++) {
    const tire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.38, 0.24, 14),
      darkTrimMat,
    );
    tire.position.set(-20.9, 0.14 + t * 0.24, -10.0);
    root.add(tire);
  }
  // Office desk with PC monitor
  addBlock(root, 2.0, 0.95, 1.1, stripeMat, -4.2, 0.48, -11.5, true);
  addBlock(root, 0.72, 0.48, 0.08, coolLedMat, -4.2, 1.25, -11.65);
  addBlock(root, 0.14, 0.22, 0.14, darkTrimMat, -4.2, 1.02, -11.65);

  // === ZONE 2: HD SHOWROOM DEALERSHIP (Enclosed Glass Building + Car Entry Gate + 4-Post Display Lifts) ===
  addBlock(root, 19.4, 0.08, 14.2, marbleMat, 14.8, 0.02, -8.0);

  // Reusable 4-Post Hydraulic Display Lift helper for upper showroom display bays (y = 0.92 deck height)
  const addFourPostCarLift = (parent: THREE.Object3D, cx: number, cz: number, withColsColliders = false) => {
    const postOffsets: [number, number][] = [
      [-1.45, -2.25],
      [1.45, -2.25],
      [-1.45, 2.25],
      [1.45, 2.25],
    ];
    for (const [ox, oz] of postOffsets) {
      addBlock(parent, 0.2, 2.35, 0.2, blueMat, cx + ox, 1.18, cz + oz, withColsColliders);
      addBlock(parent, 0.38, 0.1, 0.38, stripeMat, cx + ox, 0.05, cz + oz);
    }
    // Raised steel display deck top at y = 0.92 + side safety trim & under-deck hydraulic scissor + LED bar
    addBlock(parent, 2.85, 0.14, 4.7, darkTrimMat, cx, 0.85, cz);
    addBlock(parent, 2.95, 0.08, 0.14, stripeMat, cx, 0.89, cz + 2.32);
    addBlock(parent, 2.95, 0.08, 0.14, stripeMat, cx, 0.89, cz - 2.32);
    addBlock(parent, 0.14, 0.14, 4.7, stripeMat, cx - 1.44, 0.94, cz);
    addBlock(parent, 0.14, 0.14, 4.7, stripeMat, cx + 1.44, 0.94, cz);
    // Hydraulic cylinder piston & cross-support under deck
    addBlock(parent, 0.42, 0.78, 0.42, chromeMat, cx, 0.39, cz);
    addBlock(parent, 2.4, 0.16, 0.22, darkTrimMat, cx, 0.42, cz - 1.2);
    addBlock(parent, 2.4, 0.16, 0.22, darkTrimMat, cx, 0.42, cz + 1.2);
    addBlock(parent, 2.2, 0.07, 0.18, coolLedMat, cx, 0.76, cz + 2.15);
    // Sloped steel drive-on ramp leading down toward front floor
    const ramp = addBlock(parent, 2.5, 0.1, 1.9, sidewalkMat, cx, 0.44, cz + 3.2);
    ramp.rotation.x = 0.46;
  };

  // Curb wheel-stops on ground spots + 4-Post Lifts underneath raised rear bays (z = -11.0)
  for (const s of SHOWROOM_PARKING_SPOTS) {
    if (s.y && s.y > 0) {
      addFourPostCarLift(root, s.x, s.z, false);
    } else {
      addBlock(root, 1.8, 0.09, 0.18, stripeMat, s.x, 0.06, s.z - 1.9);
    }
  }
  for (const s of MARKET_PARKING_SPOTS) {
    addBlock(root, 0.08, 0.035, 5.2, whiteMat, s.x - 2.4, 0.055, s.z);
    addBlock(root, 0.08, 0.035, 5.2, whiteMat, s.x + 2.4, 0.055, s.z);
    addBlock(root, 4.8, 0.035, 0.08, stripeMat, s.x, 0.055, s.z - 2.6);
  }

  // Tier 1: Detailed Canopy Lot with Steel Columns, Plinths, & Vehicle Entry Ramp
  const showroomEmptyLotGroup = new THREE.Group();
  addBlock(showroomEmptyLotGroup, 1.8, 1.2, 0.35, stripeMat, 4.6, 0.6, -2.5, true);
  for (const px of [6.2, 14.8, 23.4]) {
    addBlock(showroomEmptyLotGroup, 0.65, 0.38, 0.65, concreteMat, px, 0.19, -14.2);
    addBlock(showroomEmptyLotGroup, 0.28, 3.6, 0.28, stripeMat, px, 1.8, -14.2, true);
    addBlock(showroomEmptyLotGroup, 0.26, 3.6, 0.26, whiteMat, px, 1.8, -9.4);
  }
  addBlock(showroomEmptyLotGroup, 18.4, 0.24, 5.8, roofMat, 14.8, 3.62, -11.8);
  addBlock(showroomEmptyLotGroup, 18.4, 0.14, 0.24, coolLedMat, 14.8, 3.45, -9.1);
  // Open front entry portal pillars + canopy lights
  addBlock(showroomEmptyLotGroup, 0.42, 3.4, 0.42, whiteMat, 12.6, 1.7, -1.2);
  addBlock(showroomEmptyLotGroup, 0.42, 3.4, 0.42, whiteMat, 17.0, 1.7, -1.2);
  addBlock(showroomEmptyLotGroup, 5.2, 0.36, 1.1, darkTrimMat, 14.8, 3.48, -1.2);
  addBlock(showroomEmptyLotGroup, 4.4, 0.1, 0.4, coolLedMat, 14.8, 3.28, -1.2);
  addRollUpShutter(showroomEmptyLotGroup, 14.8, 0.1, -1.0, 5.0, 14, 3.05);
  root.add(showroomEmptyLotGroup);

  // Tier 2: Fully Enclosed HD Glass Dealership Building (Zero Wall Holes + Dedicated Car Entry Gate)
  const showroomBuiltBuildingGroup = new THREE.Group();
  // Roof slab, upper fascia cornice & rooftop HVAC units
  addBlock(showroomBuiltBuildingGroup, 19.8, 0.38, 14.6, roofMat, 14.8, 5.12, -8.0);
  addBlock(showroomBuiltBuildingGroup, 20.0, 0.28, 0.34, stripeMat, 14.8, 4.92, -0.9);
  addBlock(showroomBuiltBuildingGroup, 1.6, 0.55, 1.4, chromeMat, 10.5, 5.55, -12.5);
  addBlock(showroomBuiltBuildingGroup, 1.6, 0.55, 1.4, chromeMat, 19.0, 5.55, -12.5);
  // Solid Back Wall (z = -15.0) & Solid West Wall (x = 5.2, closing previous gap!)
  addBlock(showroomBuiltBuildingGroup, 19.6, 4.95, 0.5, wallMat, 14.8, 2.48, -15.0, true);
  addBlock(showroomBuiltBuildingGroup, 19.0, 1.2, 0.54, wallAccentMat, 14.8, 0.6, -14.95);
  addBlock(showroomBuiltBuildingGroup, 0.48, 4.95, 14.2, wallMat, 5.2, 2.48, -8.0, true);
  addBlock(showroomBuiltBuildingGroup, 0.54, 1.2, 13.6, wallAccentMat, 5.24, 0.6, -8.0);
  addFramedWindow(showroomBuiltBuildingGroup, 4.2, 1.6, 5.45, 2.7, -8.0, true, true);
  // Solid East Curtain Wall (x = 24.4): solid corner columns, bottom masonry wall, upper header beam, full glass
  addBlock(showroomBuiltBuildingGroup, 0.48, 1.15, 14.2, wallMat, 24.4, 0.58, -8.0, true);
  addBlock(showroomBuiltBuildingGroup, 0.48, 0.8, 14.2, wallMat, 24.4, 4.6, -8.0);
  addBlock(showroomBuiltBuildingGroup, 0.16, 3.2, 13.6, glassMat, 24.4, 2.65, -8.0);
  for (const wz of [-14.8, -10.2, -5.6, -1.2]) {
    addBlock(showroomBuiltBuildingGroup, 0.48, 4.95, 0.48, whiteMat, 24.4, 2.48, wz, true);
  }
  // Solid Front Header Beam spanning entire 19.6m facade (no gaps above doors or glass!)
  addBlock(showroomBuiltBuildingGroup, 19.6, 1.25, 0.36, wallMat, 14.8, 4.38, -1.2);
  // Left Front Glass Bay (x = 5.2..13.2): sealed knee wall + full glass pane + mullions
  addBlock(showroomBuiltBuildingGroup, 8.1, 0.65, 0.36, wallAccentMat, 9.25, 0.32, -1.2, true);
  addBlock(showroomBuiltBuildingGroup, 7.9, 3.3, 0.14, glassMat, 9.25, 2.25, -1.2);
  for (const mx of [5.3, 7.8, 10.4, 13.0]) {
    addBlock(showroomBuiltBuildingGroup, 0.26, 4.95, 0.3, whiteMat, mx, 2.48, -1.2, mx === 5.3 || mx === 13.0);
  }
  // Pedestrian Glass Entrance Portal (center x = 14.8, 3.2m wide walk-in)
  addBlock(showroomBuiltBuildingGroup, 0.9, 3.4, 0.1, glassMat, 13.45, 1.7, -1.04);
  addBlock(showroomBuiltBuildingGroup, 0.9, 3.4, 0.1, glassMat, 16.15, 1.7, -1.04);
  addBlock(showroomBuiltBuildingGroup, 0.08, 0.55, 0.14, chromeMat, 13.8, 1.35, -0.94);
  addBlock(showroomBuiltBuildingGroup, 0.08, 0.55, 0.14, chromeMat, 15.8, 1.35, -0.94);
  addBlock(showroomBuiltBuildingGroup, 4.8, 0.22, 2.1, darkTrimMat, 14.8, 3.72, -0.35);
  addBlock(showroomBuiltBuildingGroup, 4.4, 0.08, 1.6, coolLedMat, 14.8, 3.59, -0.35);
  addBlock(showroomBuiltBuildingGroup, 3.4, 0.06, 1.5, stripeMat, 14.8, 0.05, -0.35);
  // Divider between Pedestrian Door & Car Entry Gate (x = 16.6..18.5)
  addBlock(showroomBuiltBuildingGroup, 1.9, 0.65, 0.36, wallAccentMat, 17.55, 0.32, -1.2, true);
  addBlock(showroomBuiltBuildingGroup, 1.8, 3.3, 0.14, glassMat, 17.55, 2.25, -1.2);
  addBlock(showroomBuiltBuildingGroup, 0.28, 4.95, 0.32, stripeMat, 18.55, 2.48, -1.2, true);
  // Dedicated Showroom Vehicle Entry Gate (x = 18.7..22.5, open bay at x = 20.6 for driving cars right inside!)
  addBlock(showroomBuiltBuildingGroup, 0.28, 4.95, 0.32, stripeMat, 22.65, 2.48, -1.2, true);
  addBlock(showroomBuiltBuildingGroup, 1.8, 0.65, 0.36, wallAccentMat, 23.5, 0.32, -1.2, true);
  addBlock(showroomBuiltBuildingGroup, 1.7, 3.3, 0.14, glassMat, 23.5, 2.25, -1.2);
  addBlock(showroomBuiltBuildingGroup, 3.9, 0.14, 0.26, coolLedMat, 20.6, 3.68, -1.1);
  addRollUpShutter(showroomBuiltBuildingGroup, 20.6, 0.1, -0.98, 3.5, 14, 3.05);
  addBlock(showroomBuiltBuildingGroup, 3.6, 0.06, 1.2, sidewalkMat, 20.6, 0.04, -0.75);
  addBlock(showroomBuiltBuildingGroup, 3.5, 0.07, 0.14, stripeMat, 20.6, 0.06, -1.2);
  for (let s = 0; s < 3; s++) {
    addBlock(showroomBuiltBuildingGroup, 3.8, 0.2, 0.14, chromeMat, 20.6, 4.5 - s * 0.24, -1.22);
  }
  addBlock(showroomBuiltBuildingGroup, 0.2, 0.85, 0.2, stripeMat, 18.75, 0.42, -0.65, true);
  addBlock(showroomBuiltBuildingGroup, 0.2, 0.85, 0.2, stripeMat, 22.45, 0.42, -0.65, true);
  // Interior Showroom Ceiling LED Light Strips + Rear Wall Sconces
  for (const lz of [-11.5, -6.5, -3.2]) {
    addBlock(showroomBuiltBuildingGroup, 14.0, 0.1, 0.34, darkTrimMat, 14.8, 4.88, lz);
    addBlock(showroomBuiltBuildingGroup, 13.6, 0.06, 0.24, coolLedMat, 14.8, 4.82, lz);
  }
  for (const sx of [8.5, 12.5, 17.0, 21.0]) {
    addWallSconce(showroomBuiltBuildingGroup, sx, 3.1, -14.65, 1);
  }
  // Interior Reception Counter
  addBlock(showroomBuiltBuildingGroup, 2.8, 1.05, 0.85, whiteMat, 7.6, 0.52, -13.2, true);
  addBlock(showroomBuiltBuildingGroup, 2.9, 0.12, 0.95, stripeMat, 7.6, 1.06, -13.2);
  showroomBuiltBuildingGroup.visible = false;
  root.add(showroomBuiltBuildingGroup);

  // Tier 3: Luxury VIP Showroom additions (gold trim, spotlight pads, VIP carpet, chandeliers)
  const showroomVipGroup = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xd97706,
    emissiveIntensity: 0.45,
    metalness: 0.75,
    roughness: 0.25,
  });
  const vipCarpetMat = new THREE.MeshStandardMaterial({
    color: 0x7f1d1d,
    roughness: 0.85,
  });
  addBlock(showroomVipGroup, 3.0, 0.09, 13.6, vipCarpetMat, 14.8, 0.03, -8.0);
  addBlock(showroomVipGroup, 19.6, 0.14, 0.36, goldMat, 14.8, 5.15, -0.88);
  for (const spot of SHOWROOM_PARKING_SPOTS) {
    const isLift = Boolean(spot.y && spot.y > 0);
    const r = isLift ? 1.25 : 2.05;
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(r, r + 0.08, 0.05, 24),
      goldMat,
    );
    pad.position.set(spot.x, (spot.y ?? 0) + 0.04, spot.z);
    showroomVipGroup.add(pad);
  }
  showroomVipGroup.visible = false;
  root.add(showroomVipGroup);

  // === ZONE 3: DETAILED SPAREPART KIOSK ===
  addBlock(root, 12.5, 0.08, 10.5, concreteMat, -16.2, 0.02, 15.2);
  addBlock(root, 9.6, 3.7, 4.6, wallMat, -16.5, 1.85, 17.5, true);
  addBlock(root, 9.8, 0.6, 4.7, wallAccentMat, -16.5, 0.3, 17.5);
  addBlock(root, 10.6, 0.28, 6.4, blueMat, -16.5, 3.75, 16.4);
  // Sloped front awning + under-awning glowing light + storefront glass windows + door
  addBlock(root, 9.4, 0.14, 1.8, stripeMat, -16.5, 3.15, 14.3);
  addBlock(root, 8.8, 0.08, 0.3, coolLedMat, -16.5, 3.05, 14.1);
  addFramedWindow(root, 2.8, 1.45, -18.5, 1.95, 15.18, false, true);
  addDetailedDoor(root, -14.2, 15.18, -1, true, true);
  // Sales service counter + tire/part display rack
  addBlock(root, 4.4, 1.05, 0.9, stripeMat, -17.2, 0.52, 13.6, true);
  addBlock(root, 4.5, 0.1, 1.0, whiteMat, -17.2, 1.06, 13.6);
  addBlock(root, 0.65, 0.42, 0.12, coolLedMat, -17.2, 1.32, 13.6); // POS screen
  addRollUpShutter(root, -16.5, 0.1, 14.15, 8.8, 14, 3.05);
  addBlock(root, 1.6, 1.6, 0.6, darkTrimMat, -12.8, 0.8, 14.4, true); // oil bottle display shelf
  addBlock(root, 1.4, 0.28, 0.45, redMat, -12.8, 1.25, 14.35);
  addBlock(root, 1.4, 0.28, 0.45, blueMat, -12.8, 0.78, 14.35);

  // === ZONE 4: USED VEHICLE MARKET YARD & DETAILED BROKER BOOTH ===
  addBlock(root, 24.0, 0.06, 13.8, asphaltMat, 11.2, 0.01, 15.6);
  // Broker Booth (-1.8, 13.8): foundation, walls, roof eaves, teller window, side door, lights
  addBlock(root, 3.2, 0.14, 3.0, concreteMat, -1.8, 0.07, 13.8);
  addBlock(root, 2.8, 2.7, 2.5, wallMat, -1.8, 1.35, 13.8, true);
  addBlock(root, 3.5, 0.22, 3.3, stripeMat, -1.8, 2.78, 13.8);
  addBlock(root, 2.9, 0.12, 2.6, roofMat, -1.8, 2.92, 13.8);
  addFramedWindow(root, 1.6, 1.05, -1.8, 1.65, 12.53, false, true); // teller window facing North
  addBlock(root, 1.9, 0.1, 0.38, whiteMat, -1.8, 1.08, 12.42); // teller counter ledge
  addDetailedDoor(root, -0.36, 13.8, 1, false, true);
  addWallSconce(root, -1.8, 2.45, 12.5, -1);

  // === ZONE 5: DETAILED RESIDENTIAL NEIGHBORHOOD HOUSES ===
  const buildHouse = (cx: number, cz: number, roofMatPicked: THREE.Material, doorSouth = true) => {
    const dir: 1 | -1 = doorSouth ? 1 : -1;
    const frontZ = cz + dir * 2.9;
    // Plinth + main walls + stepped roof + chimney
    addBlock(root, 7.1, 0.24, 6.1, housePlinthMat, cx, 0.12, cz);
    addBlock(root, 6.8, 3.3, 5.8, houseWallMat, cx, 1.75, cz, true);
    addBlock(root, 7.8, 0.45, 6.8, roofMatPicked, cx, 3.55, cz);
    addBlock(root, 6.0, 0.42, 5.0, roofMatPicked, cx, 3.98, cz);
    addBlock(root, 4.0, 0.35, 3.0, roofMatPicked, cx, 4.35, cz);
    addBlock(root, 7.3, 0.12, 0.16, housePlinthMat, cx, 3.27, frontZ);
    addBlock(root, 0.2, 3.1, 0.2, whiteMat, cx - 3.28, 1.7, frontZ);
    addBlock(root, 0.2, 3.1, 0.2, whiteMat, cx + 3.28, 1.7, frontZ);
    addBlock(root, 4.3, 0.12, 0.18, housePlinthMat, cx, 4.54, cz);
    addBlock(root, 0.72, 1.1, 0.72, wallAccentMat, cx + 1.9, 4.5, cz - dir * 1.1);
    addBlock(root, 0.12, 1.5, 0.12, chromeMat, cx - 3.3, 0.75, frontZ + dir * 0.8);
    addBlock(root, 0.12, 1.5, 0.12, chromeMat, cx + 3.3, 0.75, frontZ + dir * 0.8);
    addBlock(root, 1.1, 0.12, 0.12, chromeMat, cx - 2.65, 0.95, frontZ + dir * 1.4);
    addBlock(root, 1.1, 0.12, 0.12, chromeMat, cx + 2.65, 0.95, frontZ + dir * 1.4);
    addBlock(root, 1.2, 0.52, 0.36, canopyMat, cx - 3.15, 0.26, frontZ + dir * 1.4);
    addBlock(root, 1.2, 0.52, 0.36, canopyMat, cx + 3.15, 0.26, frontZ + dir * 1.4);
    addBlock(root, 0.34, 0.6, 0.16, blueMat, cx + 4.1, 0.5, frontZ + dir * 1.2);
    addBlock(root, 0.22, 0.28, 0.22, emeraldMat, cx - 1.8, 0.14, frontZ + dir * 1.7);
    addBlock(root, 0.22, 0.28, 0.22, emeraldMat, cx + 1.8, 0.14, frontZ + dir * 1.7);
    addBlock(root, 0.08, 2.7, 0.08, utilityMat, cx - 3.25, 1.45, cz - dir * 1.2);
    addBlock(root, 0.52, 0.42, 0.34, utilityMat, cx - 3.55, 0.52, cz - dir * 1.2);
    // Covered Front Porch Canopy + Twin Porch Pillars + Porch Steps
    addBlock(root, 3.2, 0.16, 1.45, roofMatPicked, cx, 2.65, frontZ + dir * 0.7);
    addBlock(root, 0.18, 2.55, 0.18, whiteMat, cx - 1.35, 1.35, frontZ + dir * 1.25);
    addBlock(root, 0.18, 2.55, 0.18, whiteMat, cx + 1.35, 1.35, frontZ + dir * 1.25);
    addBlock(root, 2.8, 0.14, 1.4, sidewalkMat, cx, 0.08, frontZ + dir * 0.65);
    // Detailed Front Door (with frame, window, handle & warm porch lamp)
    addDetailedDoor(root, cx, frontZ, dir, false, true);
    // Warm Glowing Framed Windows on front & sides
    addFramedWindow(root, 1.35, 1.15, cx - 2.15, 1.75, frontZ, false, true);
    addFramedWindow(root, 1.35, 1.15, cx + 2.15, 1.75, frontZ, false, true);
    addFramedWindow(root, 1.5, 1.1, cx - 3.42, 1.8, cz, true, true);
    addFramedWindow(root, 1.5, 1.1, cx + 3.42, 1.8, cz, true, true);
    // Side garden hedges & outdoor AC condenser
    addBlock(root, 0.85, 0.58, 0.38, whiteMat, cx + 3.55, 2.2, cz - dir * 1.6);
    addBlock(root, 1.6, 0.65, 0.65, canopyMat, cx - 2.4, 0.35, frontZ + dir * 0.65);
    addBlock(root, 1.6, 0.65, 0.65, canopyMat, cx + 2.4, 0.35, frontZ + dir * 0.65);
    addBlock(root, 0.12, 2.2, 0.12, wallAccentMat, cx + 3.55, 1.1, cz - dir * 1.6);
  };

  addBlock(root, 5.2, 0.05, 8.2, sidewalkMat, 38.5, 0.01, -6.2);
  buildHouse(38.5, -14.8, houseRoofA, true);

  addBlock(root, 5.2, 0.05, 8.2, sidewalkMat, 54.0, 0.01, -6.2);
  buildHouse(54.0, -14.8, houseRoofB, true);

  addBlock(root, 5.2, 0.05, 8.2, sidewalkMat, 42.0, 0.01, 12.2);
  buildHouse(42.0, 19.6, houseRoofC, false);

  addBlock(root, 5.2, 0.05, 8.2, sidewalkMat, 56.5, 0.01, 12.2);
  buildHouse(56.5, 19.6, houseRoofA, false);

  // === ZONE 5B: WALK-IN PLAYER HOME / RUMAH PEMILIK (North-East Lot x: 39..59, z: -49..-31) ===
  // Yard lawn pad, concrete walkway out to North Ave, and personal carport driveway
  addBlock(root, 20.0, 0.05, 18.0, parkGrassMat, 49.0, 0.01, -40.2);
  addBlock(root, 2.8, 0.07, 10.2, sidewalkMat, 48.0, 0.03, -34.2);
  addBlock(root, 4.8, 0.07, 9.6, concreteMat, 55.4, 0.03, -37.2);
  addBlock(root, 4.6, 0.14, 5.4, roofMat, 55.4, 3.05, -40.2);
  addBlock(root, 0.2, 3.0, 0.2, chromeMat, 57.5, 1.5, -37.8, true);
  addBlock(root, 0.2, 3.0, 0.2, chromeMat, 57.5, 1.5, -42.6, true);
  // Warm indoor tile floor
  addBlock(root, 9.0, 0.12, 7.4, housePlinthMat, 48.0, 0.06, -41.5);
  addBlock(root, 8.6, 0.08, 7.0, woodDoorMat, 48.0, 0.1, -41.5);
  // Perimeter walls with 2.2m open front entrance doorway (x = 46.9..49.1, z = -37.8)
  addBlock(root, 9.2, 3.4, 0.36, houseWallMat, 48.0, 1.7, -45.2, true); // Back wall
  addBlock(root, 0.36, 3.4, 7.4, houseWallMat, 43.5, 1.7, -41.5, true); // West wall
  addBlock(root, 0.36, 3.4, 7.4, houseWallMat, 52.5, 1.7, -41.5, true); // East wall
  addBlock(root, 3.4, 3.4, 0.36, houseWallMat, 45.2, 1.7, -37.8, true); // Front-left wall
  addBlock(root, 3.4, 3.4, 0.36, houseWallMat, 50.8, 1.7, -37.8, true); // Front-right wall
  addBlock(root, 2.4, 0.9, 0.38, houseWallMat, 48.0, 2.95, -37.8); // Doorway lintel
  addBlock(root, 0.14, 2.5, 0.14, woodDoorMat, 46.95, 1.25, -37.8);
  addBlock(root, 0.14, 2.5, 0.14, woodDoorMat, 49.05, 1.25, -37.8);
  // Front windows, side windows & covered porch
  addFramedWindow(root, 1.8, 1.2, 45.2, 1.75, -37.64, false, true);
  addFramedWindow(root, 1.8, 1.2, 50.8, 1.75, -37.64, false, true);
  addFramedWindow(root, 2.2, 1.25, 43.34, 1.75, -41.5, true, true);
  addFramedWindow(root, 2.2, 1.25, 52.66, 1.75, -41.5, true, true);
  addBlock(root, 3.4, 0.18, 1.6, houseRoofB, 48.0, 2.75, -36.8);
  addBlock(root, 0.18, 2.7, 0.18, whiteMat, 46.6, 1.35, -36.2);
  addBlock(root, 0.18, 2.7, 0.18, whiteMat, 49.4, 1.35, -36.2);
  addWallSconce(root, 46.5, 2.2, -37.55, 1);
  addWallSconce(root, 49.5, 2.2, -37.55, 1);
  // Roof above (elevated cleanly)
  addBlock(root, 9.9, 0.4, 8.2, houseRoofB, 48.0, 3.6, -41.5);
  addBlock(root, 7.6, 0.38, 5.8, houseRoofB, 48.0, 3.98, -41.5);
  // Bedroom & Interior Furnishings: Bed, Pillow, Blanket, Nightstand + Lamp, Desk, Laptop & Sofa
  addBlock(root, 1.65, 0.46, 2.25, darkTrimMat, 44.9, 0.25, -43.2, true); // Bed frame
  addBlock(root, 1.5, 0.18, 2.05, whiteMat, 44.9, 0.56, -43.2); // Mattress
  addBlock(root, 1.15, 0.12, 0.45, whiteMat, 44.9, 0.7, -44.0); // Pillow
  addBlock(root, 1.52, 0.14, 1.25, stripeMat, 44.9, 0.66, -42.7); // Warm blanket
  addBlock(root, 0.65, 0.58, 0.65, woodDoorMat, 46.1, 0.29, -44.2, true); // Nightstand
  addBlock(root, 0.24, 0.3, 0.24, lampBulbMat, 46.1, 0.73, -44.2); // Bedside lamp
  addBlock(root, 1.6, 0.76, 0.8, woodDoorMat, 50.6, 0.38, -43.8, true); // Work desk
  addBlock(root, 0.55, 0.36, 0.08, coolLedMat, 50.6, 0.96, -43.8); // Laptop monitor
  addBlock(root, 2.2, 0.04, 1.7, blueMat, 50.4, 0.14, -40.8); // Living rug
  addBlock(root, 1.9, 0.65, 0.85, wallAccentMat, 50.7, 0.35, -39.6, true); // Sofa
  addBlock(root, 0.36, 0.62, 0.18, blueMat, 49.8, 0.55, -36.2); // Mailbox post

  addBlock(root, 5.2, 0.05, 7.5, sidewalkMat, 40.0, 0.01, -34.0);
  buildHouse(40.0, -42.5, houseRoofB, true);

  addBlock(root, 5.2, 0.05, 7.5, sidewalkMat, 55.5, 0.01, -34.0);
  buildHouse(55.5, -42.5, houseRoofC, true);

  // === ZONE 6: SEIZED-ASSET AUCTION PLAZA (VIP Roof Pavilion + Floodlights) ===
  addBlock(root, 24.0, 0.08, 36.0, concreteMat, -45.5, 0.02, 2.0);
  addBlock(root, 8.6, 0.28, 6.2, marbleMat, -45.5, 0.14, -7.5);
  addBlock(root, 8.6, 0.28, 6.2, marbleMat, -45.5, 0.14, 11.2);
  // Roofed VIP Auction Canopy over primary stage (-45.5, -7.5)
  for (const [ax, az] of [[-49.5, -10.3], [-41.5, -10.3], [-49.5, -4.7], [-41.5, -4.7]] as const) {
    addBlock(root, 0.26, 4.2, 0.26, redMat, ax, 2.1, az, true);
    addBlock(root, 0.42, 0.35, 0.42, stripeMat, ax, 0.18, az);
  }
  addBlock(root, 9.2, 0.26, 6.8, darkTrimMat, -45.5, 4.25, -7.5);
  addBlock(root, 8.2, 0.1, 5.6, coolLedMat, -45.5, 4.1, -7.5);
  // Auctioneer podium & lectern
  addBlock(root, 2.6, 0.45, 2.4, redMat, -52.5, 0.22, -7.5, true);
  addBlock(root, 1.1, 1.15, 0.8, stripeMat, -51.7, 0.9, -7.5, true);
  // Entrance banner arch + 2 floodlight towers
  addBlock(root, 0.45, 4.6, 0.45, redMat, -34.5, 2.3, -1.6, true);
  addBlock(root, 0.45, 4.6, 0.45, redMat, -34.5, 2.3, 9.8, true);
  addBlock(root, 0.55, 0.75, 12.2, redMat, -34.5, 4.6, 4.1);
  addWallSconce(root, -34.5, 4.1, -1.2, 1);
  addWallSconce(root, -34.5, 4.1, 9.4, -1);

  // === ZONE 7: CENTRAL CITY PARK & ILLUMINATED FOUNTAIN PLAZA ===
  addBlock(root, 44.0, 0.06, 17.0, parkGrassMat, 1.0, 0.01, -40.0);
  addBlock(root, 12.0, 0.08, 12.0, sidewalkMat, 1.0, 0.03, -40.0);
  addBlock(root, 4.2, 0.6, 4.2, marbleMat, 1.0, 0.3, -40.0, true);
  addBlock(root, 2.6, 0.2, 2.6, glassMat, 1.0, 0.65, -40.0);
  addBlock(root, 0.9, 2.2, 0.9, stripeMat, 1.0, 1.4, -40.0, true);
  addBlock(root, 1.2, 0.14, 1.2, lampBulbMat, 1.0, 2.55, -40.0);
  // Wooden park benches
  for (const bx of [-3.5, 5.5]) {
    addBlock(root, 1.8, 0.45, 0.6, woodDoorMat, bx, 0.25, -35.8, true);
    addBlock(root, 1.8, 0.45, 0.14, woodDoorMat, bx, 0.68, -35.55);
  }

  // === ZONE 8: DETAILED SPBU OTOMOTIF (Canopy Lights, Pumps, Minimarket Storefront) ===
  addBlock(root, 22.0, 0.06, 15.0, concreteMat, -46.0, 0.02, -39.5);
  addBlock(root, 11.4, 0.38, 7.6, emeraldMat, -45.0, 4.35, -38.5);
  addBlock(root, 11.6, 0.16, 7.8, whiteMat, -45.0, 4.58, -38.5);
  for (const lz of [-40.5, -36.5]) {
    addBlock(root, 9.6, 0.1, 0.45, coolLedMat, -45.0, 4.14, lz);
  }
  addBlock(root, 0.48, 4.3, 0.48, whiteMat, -49.4, 2.15, -38.5, true);
  addBlock(root, 0.48, 4.3, 0.48, whiteMat, -40.6, 2.15, -38.5, true);
  // Fuel island + 2 fuel dispensers with glowing readout displays
  addBlock(root, 5.2, 0.18, 1.4, sidewalkMat, -45.0, 0.09, -38.5);
  for (const fx of [-46.6, -43.4]) {
    addBlock(root, 1.05, 1.65, 0.72, redMat, fx, 0.92, -38.5, true);
    addBlock(root, 0.75, 0.42, 0.76, warmWindowMat, fx, 1.38, -38.5);
  }
  // SPBU Minimarket Shop with glass window & door
  addBlock(root, 7.6, 3.5, 4.4, wallMat, -46.0, 1.75, -45.5, true);
  addBlock(root, 8.2, 0.28, 5.2, emeraldMat, -46.0, 3.62, -45.1);
  addFramedWindow(root, 2.8, 1.55, -47.6, 1.8, -43.28, false, true);
  addDetailedDoor(root, -44.2, -43.28, 1, true, true);
  addBlock(root, 2.8, 0.12, 0.52, darkTrimMat, -47.5, 0.78, -44.3);
  addBlock(root, 2.8, 0.1, 0.52, darkTrimMat, -47.5, 1.48, -44.3);
  for (let shelf = 0; shelf < 4; shelf++) {
    addBlock(root, 0.26, 0.38, 0.22, shelf % 2 === 0 ? redMat : emeraldMat, -48.45 + shelf * 0.62, 1.07, -44.24);
  }
  addBlock(root, 1.4, 0.9, 0.55, whiteMat, -43.5, 0.46, -44.6);
  addRollUpShutter(root, -47.6, 0.8, -43.05, 2.56, 8, 1.8);
  // Tall Roadside Price Pylon
  addBlock(root, 0.9, 5.2, 0.35, darkTrimMat, -36.5, 2.6, -34.0, true);
  addBlock(root, 0.75, 1.6, 0.38, warmWindowMat, -36.5, 4.1, -34.0);

  // === ZONE 9: LEVEL-GATED BRANCH DEALERSHIPS (South Ave Corridor) ===
  // 9A. Dealer Motor Khusus (Lv.2) - Central South Block (x: -11.0, z: 39.5)
  addBlock(root, 21.0, 0.06, 16.0, concreteMat, -11.0, 0.01, 39.5);
  const motoDealerEmptyGroup = new THREE.Group();
  root.add(motoDealerEmptyGroup);
  for (const cx of [-20.5, -1.5]) {
    addBlock(motoDealerEmptyGroup, 0.28, 1.25, 0.28, stripeMat, cx, 0.62, 32.5);
    addBlock(motoDealerEmptyGroup, 0.28, 1.25, 0.28, stripeMat, cx, 0.62, 46.2);
  }
  addBlock(motoDealerEmptyGroup, 0.14, 2.1, 0.14, woodDoorMat, -20.0, 1.05, 33.0, true);
  addBlock(motoDealerEmptyGroup, 1.7, 1.0, 0.14, blueMat, -20.0, 2.0, 33.0);

  const motoDealerBuiltGroup = new THREE.Group();
  root.add(motoDealerBuiltGroup);
  addBlock(motoDealerBuiltGroup, 19.6, 4.1, 4.2, wallMat, -11.0, 2.05, 45.2, true);
  addBlock(motoDealerBuiltGroup, 20.4, 0.34, 8.2, roofMat, -11.0, 4.25, 43.2);
  addBlock(motoDealerBuiltGroup, 20.6, 0.18, 0.26, blueMat, -11.0, 4.15, 39.1);
  addBlock(motoDealerBuiltGroup, 18.6, 0.08, 0.45, coolLedMat, -11.0, 4.02, 40.5);
  for (const px of [-20.4, -14.2, -7.8, -1.6]) {
    addBlock(motoDealerBuiltGroup, 0.24, 4.1, 0.24, darkTrimMat, px, 2.05, 39.4, true);
  }
  addFramedWindow(motoDealerBuiltGroup, 4.4, 2.4, -15.6, 1.5, 43.08, false, true);
  addFramedWindow(motoDealerBuiltGroup, 4.4, 2.4, -6.4, 1.5, 43.08, false, true);
  addDetailedDoor(motoDealerBuiltGroup, -11.0, 43.08, -1, true, true);
  for (const bx of [-17.0, -13.0, -9.0, -5.0]) {
    addBlock(motoDealerBuiltGroup, 2.6, 0.07, 4.2, marbleMat, bx, 0.04, 36.8);
  }

  // 9B. Dealer Truk Niaga (Lv.3) - West South Block (x: -46.5, z: 40.5)
  addBlock(root, 22.0, 0.06, 18.0, concreteMat, -46.5, 0.01, 40.5);
  const truckDealerEmptyGroup = new THREE.Group();
  root.add(truckDealerEmptyGroup);
  for (const cx of [-56.2, -36.8]) {
    addBlock(truckDealerEmptyGroup, 0.3, 1.3, 0.3, stripeMat, cx, 0.65, 32.5);
    addBlock(truckDealerEmptyGroup, 0.3, 1.3, 0.3, stripeMat, cx, 0.65, 48.2);
  }
  addBlock(truckDealerEmptyGroup, 0.14, 2.1, 0.14, woodDoorMat, -36.5, 1.05, 33.0, true);
  addBlock(truckDealerEmptyGroup, 1.7, 1.0, 0.14, stripeMat, -36.5, 2.0, 33.0);

  const truckDealerBuiltGroup = new THREE.Group();
  root.add(truckDealerBuiltGroup);
  addBlock(truckDealerBuiltGroup, 21.0, 4.8, 4.8, wallAccentMat, -46.5, 2.4, 46.8, true);
  addBlock(truckDealerBuiltGroup, 21.8, 0.38, 9.2, roofMat, -46.5, 4.95, 44.6);
  addBlock(truckDealerBuiltGroup, 22.0, 0.22, 0.28, stripeMat, -46.5, 4.8, 40.0);
  addBlock(truckDealerBuiltGroup, 19.8, 0.1, 0.45, coolLedMat, -46.5, 4.68, 41.8);
  for (const px of [-56.6, -36.4]) {
    addBlock(truckDealerBuiltGroup, 0.32, 4.8, 0.32, stripeMat, px, 2.4, 40.3, true);
  }
  addBlock(truckDealerBuiltGroup, 4.2, 3.2, 0.18, concreteMat, -52.2, 1.6, 44.36);
  addBlock(truckDealerBuiltGroup, 4.2, 3.2, 0.18, concreteMat, -40.8, 1.6, 44.36);
  addFramedWindow(truckDealerBuiltGroup, 3.0, 1.5, -46.5, 2.6, 44.36, false, true);
  addDetailedDoor(truckDealerBuiltGroup, -46.5, 44.36, -1, false, true);
  for (const tx of [-52.0, -46.5, -41.0]) {
    addBlock(truckDealerBuiltGroup, 3.6, 0.07, 6.2, sidewalkMat, tx, 0.04, 37.5);
  }

  // 9C. Dealer Bus & Karoseri (Lv.4) - East South Block (x: 47.0, z: 40.5)
  addBlock(root, 24.0, 0.06, 18.0, concreteMat, 47.0, 0.01, 40.5);
  const busDealerEmptyGroup = new THREE.Group();
  root.add(busDealerEmptyGroup);
  for (const cx of [36.0, 58.0]) {
    addBlock(busDealerEmptyGroup, 0.3, 1.3, 0.3, stripeMat, cx, 0.65, 32.5);
    addBlock(busDealerEmptyGroup, 0.3, 1.3, 0.3, stripeMat, cx, 0.65, 48.2);
  }
  addBlock(busDealerEmptyGroup, 0.14, 2.1, 0.14, woodDoorMat, 36.5, 1.05, 33.0, true);
  addBlock(busDealerEmptyGroup, 1.7, 1.0, 0.14, emeraldMat, 36.5, 2.0, 33.0);

  const busDealerBuiltGroup = new THREE.Group();
  root.add(busDealerBuiltGroup);
  addBlock(busDealerBuiltGroup, 22.8, 5.2, 4.8, wallMat, 47.0, 2.6, 46.9, true);
  addBlock(busDealerBuiltGroup, 23.6, 0.38, 9.6, roofMat, 47.0, 5.35, 44.5);
  addBlock(busDealerBuiltGroup, 23.8, 0.22, 0.28, emeraldMat, 47.0, 5.2, 39.7);
  addBlock(busDealerBuiltGroup, 21.6, 0.1, 0.45, coolLedMat, 47.0, 5.08, 41.6);
  for (const px of [35.6, 43.2, 50.8, 58.4]) {
    addBlock(busDealerBuiltGroup, 0.3, 5.2, 0.3, chromeMat, px, 2.6, 40.0, true);
  }
  addFramedWindow(busDealerBuiltGroup, 5.2, 2.8, 40.8, 1.7, 44.46, false, true);
  addFramedWindow(busDealerBuiltGroup, 5.2, 2.8, 53.2, 1.7, 44.46, false, true);
  addDetailedDoor(busDealerBuiltGroup, 47.0, 44.46, -1, true, true);
  for (const bx of [40.5, 47.0, 53.5]) {
    addBlock(busDealerBuiltGroup, 4.4, 0.07, 7.6, marbleMat, bx, 0.04, 37.8);
  }

  // South Central Plaza (COD Meetup Spot 2 + seating)
  addBlock(root, 22.0, 0.06, 15.0, parkGrassMat, 12.5, 0.01, 39.5);
  addBlock(root, 9.6, 0.08, 9.6, concreteMat, 12.5, 0.02, 40.5);
  addBlock(root, 8.2, 0.05, 0.25, stripeMat, 12.5, 0.05, 36.2);
  addBlock(root, 1.8, 0.45, 0.6, woodDoorMat, 6.2, 0.25, 36.8, true);

  // === ZONE 10: SOUTH TEST TRACK PIT BUILDING & LOGISTICS ===
  addBlock(root, 80.0, 0.05, 8.5, asphaltMat, 8.0, 0.01, 57.5);
  for (let x = -28; x <= 44; x += 6.0) {
    addBlock(root, 3.0, 0.06, 0.22, stripeMat, x, 0.02, 57.5);
  }
  addBlock(root, 14.0, 0.08, 5.6, concreteMat, 8.0, 0.02, 63.4);
  addBlock(root, 11.0, 3.4, 3.2, wallMat, 8.0, 1.7, 64.6, true);
  addBlock(root, 11.8, 0.28, 4.4, stripeMat, 8.0, 3.55, 64.1);
  addBlock(root, 9.8, 0.1, 0.36, coolLedMat, 8.0, 3.38, 62.3);
  addFramedWindow(root, 3.4, 1.3, 5.5, 1.9, 62.98, false, true);
  addDetailedDoor(root, 10.5, 62.98, -1, true, true);
  // === ZONE 10B: JUNKYARD / LAPAK MOBIL RONGSOK (South-West Scrapyard with Direct East Gate to West Blvd) ===
  addBlock(root, 29.0, 0.06, 22.0, concreteMat, -49.5, 0.01, 62.5);
  addBlock(root, 0.4, 2.2, 22.0, woodDoorMat, -64.0, 1.1, 62.5, true); // West scrapyard fence
  addBlock(root, 29.0, 2.2, 0.4, woodDoorMat, -49.5, 1.1, 51.8, true); // North fence (behind Truck Dealer)
  addBlock(root, 29.0, 2.2, 0.4, woodDoorMat, -49.5, 1.1, 73.2, true); // South back fence
  // East fence with wide 7.5m Open Road Gate (z = 54.0..61.5) opening directly onto West Blvd!
  addBlock(root, 0.4, 2.2, 2.4, woodDoorMat, -35.0, 1.1, 52.8, true);
  addBlock(root, 0.4, 2.2, 11.8, woodDoorMat, -35.0, 1.1, 67.4, true);
  addBlock(root, 0.48, 4.3, 0.48, stripeMat, -35.0, 2.15, 54.0, true);
  addBlock(root, 0.48, 4.3, 0.48, stripeMat, -35.0, 2.15, 61.5, true);
  addBlock(root, 0.6, 0.65, 8.2, wallMat, -35.0, 4.3, 57.75);
  // Paved direct driveway apron connecting East Gate straight onto West Blvd (x = -26.5)
  addBlock(root, 12.0, 0.05, 6.8, concreteMat, -32.0, 0.02, 57.75);
  addBlock(root, 0.14, 0.06, 6.8, stripeMat, -34.8, 0.045, 57.75);
  // Rusty scrap shed & logistics containers at back perimeter
  addBlock(root, 6.5, 2.7, 2.8, woodDoorMat, -59.5, 1.35, 70.5, true);
  addBlock(root, 6.5, 2.7, 2.8, redMat, -40.0, 1.35, 70.5, true);
  addBlock(root, 4.6, 3.0, 3.4, wallMat, -45.5, 1.5, 66.8, true); // Clerk hut clear of East driveway
  addBlock(root, 5.2, 0.22, 4.0, stripeMat, -45.5, 3.1, 66.5);
  addDetailedDoor(root, -45.5, 65.05, -1, false, true);
  // Crushed scrap stacks & tire drums
  addBlock(root, 2.4, 1.1, 1.8, darkTrimMat, -61.5, 0.55, 63.0, true);
  addBlock(root, 2.0, 0.9, 1.5, redMat, -61.5, 1.45, 63.0);
  addBlock(root, 0.85, 0.95, 0.85, stripeMat, -57.5, 0.48, 67.2, true);
  addBlock(root, 0.85, 0.95, 0.85, blueMat, -56.4, 0.48, 67.2, true);

  // === ZONE 11: DOWNTOWN SKYSCRAPERS, URBAN TOWER DISTRICT & COD PLAZAS ===
  const addHighRiseTower = (
    cx: number,
    cz: number,
    w: number,
    d: number,
    floors: number,
    bodyMat: THREE.Material,
    accentMat: THREE.Material,
    facingDir: 1 | -1 = 1,
    rotate90 = false,
  ) => {
    const floorH = 3.2;
    const totalH = floors * floorH;
    addBlock(root, w + 1.6, 0.14, d + 1.6, concreteMat, cx, 0.05, cz);
    addBlock(root, w, totalH, d, bodyMat, cx, totalH / 2, cz, true);
    addBlock(root, w + 0.5, 0.45, d + 0.5, roofMat, cx, totalH + 0.22, cz);
    addBlock(root, w + 0.6, 0.2, d + 0.6, accentMat, cx, totalH - 0.18, cz);
    // Rooftop HVAC & Antenna Mast
    addBlock(root, 1.8, 0.9, 1.8, chromeMat, cx - 1.5, totalH + 0.85, cz);
    addBlock(root, 0.16, 3.6, 0.16, chromeMat, cx + 1.5, totalH + 2.1, cz);
    addBlock(root, 0.34, 0.34, 0.34, redMat, cx + 1.5, totalH + 4.0, cz);
    // Multi-story illuminated window grid
    if (!rotate90) {
      const zFront = cz + facingDir * (d / 2 + 0.04);
      addDetailedDoor(root, cx, zFront, facingDir, true, true);
      for (let f = 1; f < floors; f++) {
        const wy = f * floorH + 1.55;
        for (const column of [-0.36, -0.18, 0, 0.18, 0.36]) {
          addFramedWindow(
            root,
            Math.min(1.8, w * 0.14),
            1.65,
            cx + w * column,
            wy,
            zFront,
            false,
            true,
          );
        }
        addBlock(root, w - 0.5, 0.1, 0.12, accentMat, cx, f * floorH, zFront + facingDir * 0.1);
        if (f % 2 === 0) {
          const balconyY = f * floorH + 0.14;
          const balconyZ = zFront + facingDir * 0.48;
          addBlock(root, 3.1, 0.12, 0.9, concreteMat, cx, balconyY, balconyZ);
          addBlock(root, 3.1, 0.08, 0.08, chromeMat, cx, balconyY + 0.48, zFront + facingDir * 0.9);
          for (const side of [-1, 1]) {
            addBlock(root, 0.08, 0.86, 0.82, chromeMat, cx + side * 1.5, balconyY + 0.42, balconyZ);
          }
        }
      }
      for (const sideX of [cx - w / 2 + 0.18, cx + w / 2 - 0.18]) {
        addBlock(root, 0.2, totalH - 0.4, 0.18, accentMat, sideX, totalH / 2, zFront + facingDir * 0.1);
      }
      addBlock(root, Math.min(w - 1.2, 6.2), 0.12, 0.65, coolLedMat, cx, 3.45, zFront + facingDir * 0.28);
    } else {
      const xFront = cx + facingDir * (w / 2 + 0.04);
      addBlock(root, 0.12, 2.5, 2.2, glassMat, xFront, 1.25, cz);
      for (let f = 1; f < floors; f++) {
        const wy = f * floorH + 1.55;
        for (const column of [-0.36, -0.18, 0, 0.18, 0.36]) {
          addFramedWindow(
            root,
            Math.min(1.8, d * 0.14),
            1.65,
            xFront,
            wy,
            cz + d * column,
            true,
            true,
          );
        }
        addBlock(root, 0.12, 0.1, d - 0.5, accentMat, xFront + facingDir * 0.1, f * floorH, cz);
      }
      for (const sideZ of [cz - d / 2 + 0.18, cz + d / 2 - 0.18]) {
        addBlock(root, 0.18, totalH - 0.4, 0.2, accentMat, xFront + facingDir * 0.1, totalH / 2, sideZ);
      }
      addBlock(root, 0.65, 0.12, Math.min(d - 1.2, 6.2), coolLedMat, xFront + facingDir * 0.28, 3.45, cz);
    }
  };

  // AutoTech Tower (North Downtown West-Center) & Bank Sentral + COD Plaza Utara (x:12, z:-61.2)
  addHighRiseTower(-12.0, -70.0, 14.5, 11.5, 6, wallMat, blueMat, 1, false);
  addHighRiseTower(12.0, -71.5, 13.5, 10.5, 4, wallAccentMat, stripeMat, 1, false);
  addBlock(root, 15.0, 0.08, 7.6, concreteMat, 12.0, 0.03, -61.8);
  addBlock(root, 5.4, 0.06, 0.22, stripeMat, 12.0, 0.06, -59.5);
  addBlock(root, 5.8, 0.14, 1.0, marbleMat, 12.0, 0.08, -65.2);
  addBlock(root, 5.5, 0.18, 0.72, marbleMat, 12.0, 0.18, -64.65);
  addBlock(root, 4.8, 0.18, 0.68, marbleMat, 12.0, 0.36, -64.1);
  for (const columnX of [8.1, 15.9]) {
    addBlock(root, 0.48, 2.9, 0.48, stripeMat, columnX, 1.45, -65.75);
    addBlock(root, 0.78, 0.18, 0.78, goldMat, columnX, 2.98, -65.75);
    addBlock(root, 0.78, 0.18, 0.78, goldMat, columnX, 0.12, -65.75);
  }
  addBlock(root, 1.0, 1.9, 0.42, darkTrimMat, 17.5, 0.95, -63.9, true);
  addBlock(root, 0.72, 0.82, 0.08, coolLedMat, 17.5, 1.25, -63.65);
  addBlock(root, 0.8, 0.08, 0.12, stripeMat, 17.5, 0.76, -63.64);
  addRollUpShutter(root, 12.0, 0.08, -66.08, 2.35, 10, 2.2);
  // Cafe Taman Kota COD Bay (Park west corner x:-11.5, z:-42.5)
  addBlock(root, 8.6, 0.08, 7.2, sidewalkMat, -11.5, 0.03, -42.5);
  addBlock(root, 6.0, 0.06, 0.22, emeraldMat, -11.5, 0.06, -39.4);
  // Grand City Mall (North-East Downtown) & Cafe Kota (North-West Downtown)
  addHighRiseTower(49.0, -68.5, 22.0, 13.0, 3, concreteMat, emeraldMat, 1, false);
  addHighRiseTower(-47.5, -67.5, 15.5, 11.0, 2, houseWallMat, houseRoofA, 1, false);
  // West Hotel Grand Otomotif & Logistics Tower (West of West Ring Ave)
  addHighRiseTower(-81.0, -15.0, 11.5, 16.0, 5, wallMat, stripeMat, 1, true);
  addHighRiseTower(-81.0, 15.0, 11.5, 14.0, 3, wallAccentMat, redMat, 1, true);
  // East Apartments A & B (East of East Ring Ave)
  addHighRiseTower(82.0, -14.0, 11.0, 15.0, 4, houseWallMat, houseRoofB, -1, true);
  addHighRiseTower(82.0, 16.0, 11.0, 15.0, 4, houseWallMat, houseRoofC, -1, true);

  // Urban Intersection Traffic Signals & Bus Shelters
  const trafficSpots: [number, number][] = [
    [-22.2, 8.4], [23.6, 8.4], [-22.2, -22.2], [23.6, -22.2],
    [-22.2, -52.2], [23.6, -52.2], [66.5, 8.4], [-64.5, 8.4],
  ];
  const trafficSignals: BuiltWorldHub['trafficSignals'] = [];
  for (let i = 0; i < trafficSpots.length; i++) {
    const [tx, tz] = trafficSpots[i]!;
    const makeSignalMat = (color: number) =>
      new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.06,
        roughness: 0.32,
      });
    const signal = {
      red: makeSignalMat(0xef4444),
      amber: makeSignalMat(0xf59e0b),
      green: makeSignalMat(0x22c55e),
      offset: (i % 2) * 10,
    };
    trafficSignals.push(signal);
    addBlock(root, 0.22, 4.4, 0.22, darkTrimMat, tx, 2.2, tz, true);
    addBlock(root, 0.42, 1.15, 0.34, darkTrimMat, tx, 4.15, tz);
    addBlock(root, 0.24, 0.24, 0.38, signal.red, tx, 4.45, tz);
    addBlock(root, 0.24, 0.24, 0.38, signal.amber, tx, 4.15, tz);
    addBlock(root, 0.24, 0.24, 0.38, signal.green, tx, 3.85, tz);
    addBlock(root, 0.42, 0.56, 0.12, darkTrimMat, tx + 0.58, 2.4, tz);
    addBlock(root, 0.2, 0.28, 0.14, coolLedMat, tx + 0.58, 2.45, tz + 0.08);
    addBlock(root, 0.85, 0.12, 0.12, chromeMat, tx - 0.52, 3.45, tz);
  }
  for (const bx of [-38.0, 42.0]) {
    addBlock(root, 4.4, 0.1, 2.2, concreteMat, bx, 0.04, 8.6);
    addBlock(root, 4.0, 2.5, 0.14, glassMat, bx, 1.3, 9.6);
    addBlock(root, 4.4, 0.18, 2.4, roofMat, bx, 2.65, 8.6);
    addBlock(root, 2.8, 0.42, 0.65, woodDoorMat, bx, 0.25, 9.1, true);
  }

  // Trees across Park, Suburbs & Downtown Boulevards
  const roundCanopyGeo = new THREE.IcosahedronGeometry(1, 0);
  const narrowCanopyGeo = new THREE.ConeGeometry(1, 1, 7);
  const addTree = (tx: number, tz: number, index: number) => {
    const trunkH = 1.8 + (index % 3) * 0.25;
    addBlock(root, 0.38, trunkH, 0.38, trunkMat, tx, trunkH / 2, tz, true);
    const canopyGeo = index % 3 === 0 ? narrowCanopyGeo : roundCanopyGeo;
    const lower = new THREE.Mesh(canopyGeo, canopyMat);
    lower.scale.set(1.25 + (index % 2) * 0.18, 1.1, 1.2 + (index % 3) * 0.08);
    lower.position.set(tx, trunkH + 0.55, tz);
    lower.castShadow = true;
    root.add(lower);
    const crown = new THREE.Mesh(canopyGeo, canopyMat);
    crown.scale.set(0.82, 0.85, 0.84);
    crown.position.set(tx + (index % 2 ? 0.16 : -0.16), trunkH + 1.55, tz + 0.08);
    crown.castShadow = true;
    root.add(crown);
  };
  const treeCoords: [number, number][] = [
    [-16, -34], [-16, -45], [-8, -34], [10, -34], [18, -34], [18, -45],
    [33, -15], [47, -15], [61, -15], [33, 19], [49, 19], [62, 19],
    [5, 36], [20, 44], [-61, 36], [-34, -61], [34, -61], [-74, -40], [75, -40], [75, 40],
  ];
  for (let i = 0; i < treeCoords.length; i++) {
    const [tx, tz] = treeCoords[i]!;
    addTree(tx, tz, i);
  }

  const powerPoleCoords: [number, number][] = [[31, -15], [31, 20], [64, -15], [64, 20]];
  const cableGeometry = new THREE.CylinderGeometry(0.018, 0.018, 1, 5);
  const addPowerWire = (start: THREE.Vector3, end: THREE.Vector3) => {
    const direction = end.clone().sub(start);
    const wire = new THREE.Mesh(cableGeometry, darkTrimMat);
    wire.position.copy(start).add(end).multiplyScalar(0.5);
    wire.scale.y = direction.length();
    wire.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
    root.add(wire);
  };
  for (const [px, pz] of powerPoleCoords) {
    addBlock(root, 0.2, 6.2, 0.2, trunkMat, px, 3.1, pz, true);
    addBlock(root, 1.5, 0.14, 0.14, utilityMat, px, 5.9, pz);
    for (const side of [-1, 1]) {
      addBlock(root, 0.12, 0.32, 0.12, chromeMat, px + side * 0.5, 5.65, pz);
    }
  }
  addPowerWire(new THREE.Vector3(31, 5.9, -15), new THREE.Vector3(31, 5.9, 20));
  addPowerWire(new THREE.Vector3(64, 5.9, -15), new THREE.Vector3(64, 5.9, 20));
  addPowerWire(new THREE.Vector3(31, 5.9, -15), new THREE.Vector3(64, 5.9, -15));
  addPowerWire(new THREE.Vector3(31, 5.9, 20), new THREE.Vector3(64, 5.9, 20));

  const coneGeo = new THREE.ConeGeometry(0.2, 0.62, 6);
  for (let i = 0; i < 5; i++) {
    const cone = new THREE.Mesh(coneGeo, stripeMat);
    cone.position.set(34 + i * 1.1, 0.31, 56.1);
    root.add(cone);
  }
  addBlock(root, 6.2, 0.7, 0.16, redMat, 36.2, 0.36, 56.1);
  for (let i = 0; i < 5; i++) {
    addBlock(root, 0.65, 0.08, 0.18, whiteMat, 33.8 + i * 1.1, 0.38, 56.0);
  }

  // Street lamps & night emissive fixtures
  const lampCoords: [number, number][] = [
    [-22, 0.6], [-4, 0.6], [14, 0.6], [33, 0.6], [52, 0.6], [-42, 0.6],
    [-22, -22.2], [1, -22.2], [23, -22.2], [-22, 23.8], [1, 23.8], [23, 23.8],
    [-42, -52.2], [-12, -52.2], [12, -52.2], [44, -52.2], [-64, 0.6], [66, 0.6],
  ];
  for (const [lx, lz] of lampCoords) {
    addBlock(root, 0.18, 4.2, 0.18, wallMat, lx, 2.1, lz, true);
    addBlock(root, 0.18, 0.16, 0.9, wallMat, lx, 4.2, lz + 0.4);
    addBlock(root, 0.36, 0.12, 0.42, lampBulbMat, lx, 4.1, lz + 0.75);
  }

  // 3D Landmark Building Signs (CanvasTexture when running in browser)
  const paintSignCanvas = (
    canvas: HTMLCanvasElement,
    text: string,
    bgHex: string,
    accentHex: string,
  ) => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, canvas.width - 10, canvas.height - 10);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 42px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text.toUpperCase().slice(0, 26), canvas.width / 2, canvas.height / 2 + 2);
  };

  const addSign = (
    text: string,
    bgHex: string,
    accentHex: string,
    x: number,
    y: number,
    z: number,
    ry = 0,
    w = 5.4,
    h = 1.25,
    parent: THREE.Object3D = root,
  ) => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    paintSignCanvas(canvas, text, bgHex, accentHex);

    const tex = new THREE.CanvasTexture(canvas);
    const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    sign.position.set(x, y, z);
    sign.rotation.y = ry;
    parent.add(sign);
    return { canvas, tex };
  };

  addSign('BENGKEL RESTORASI', '#0f172a', '#f59e0b', -12.5, 5.7, -6.3, 0, 6.2, 1.35);
  const showroomSignObj = addSign(
    'SHOWROOM OTOMOTIF',
    '#0f172a',
    '#38bdf8',
    14.8,
    5.75,
    -0.7,
    0,
    7.2,
    1.45,
  );
  addSign('TOKO SPAREPART', '#1e293b', '#3b82f6', -16.5, 4.45, 13.3, Math.PI, 4.8, 1.15);
  addSign('PASAR MOBIL BEKAS', '#0f172a', '#10b981', -1.8, 3.65, 12.3, Math.PI, 5.0, 1.15);
  addSign('KOMPLEK PERUMAHAN', '#1e293b', '#14b8a6', 44.0, 4.5, -1.2, 0, 5.8, 1.25);
  addSign('LELANG ASET SITAAN', '#7f1d1d', '#fbbf24', -34.2, 4.6, 4.1, Math.PI / 2, 6.4, 1.25);
  addSign('TAMAN KOTA & MONUMEN', '#14532d', '#86efac', 1.0, 3.2, -31.8, 0, 6.0, 1.2);
  addSign('SPBU CUCI & SERVIS', '#064e3b', '#34d399', -45.0, 4.95, -34.7, Math.PI, 6.2, 1.2);
  addSign('LINTASAN UJI COBA', '#0f172a', '#f59e0b', 8.0, 3.6, 52.2, Math.PI, 6.0, 1.2);
  addSign('AUTOTECH TOWER', '#0f172a', '#3b82f6', -12.0, 17.5, -63.8, 0, 7.6, 1.4);
  addSign('BANK SENTRAL PLAZA', '#1e293b', '#fbbf24', 12.0, 11.4, -65.9, 0, 7.6, 1.4);
  addSign('GRAND CITY MALL', '#064e3b', '#34d399', 49.0, 8.8, -61.6, 0, 8.6, 1.45);
  addSign('HOTEL OTOMOTIF', '#1e1b4b', '#fbbf24', -74.8, 14.5, -15.0, Math.PI / 2, 7.4, 1.35);
  addSign('APARTEMEN TIMUR', '#0f766e', '#99f6e4', 76.0, 11.2, -14.0, -Math.PI / 2, 7.4, 1.35);
  addSign('LAPAK MOBIL RONGSOK', '#78350f', '#fbbf24', -34.4, 4.3, 57.75, Math.PI / 2, 6.8, 1.3);
  addSign('RUMAH PEMILIK', '#0f172a', '#38bdf8', 48.0, 4.15, -37.2, 0, 5.4, 1.15);

  const motoSignObj = addSign('DEALER MOTOR', '#0f172a', '#3b82f6', -11.0, 5.1, 42.1, Math.PI, 6.8, 1.3, motoDealerBuiltGroup);
  const truckSignObj = addSign('DEALER TRUK', '#0f172a', '#f59e0b', -46.5, 5.7, 44.2, Math.PI, 7.6, 1.35, truckDealerBuiltGroup);
  const busSignObj = addSign('DEALER BUS', '#0f172a', '#10b981', 47.0, 6.1, 44.3, Math.PI, 7.6, 1.35, busDealerBuiltGroup);

  const updateShowroomSign = (name: string, isVip: boolean) => {
    if (showroomSignObj) {
      paintSignCanvas(
        showroomSignObj.canvas,
        name,
        isVip ? '#1e1b4b' : '#0f172a',
        isVip ? '#fbbf24' : '#38bdf8',
      );
      showroomSignObj.tex.needsUpdate = true;
    }
    const branchBg = isVip ? '#1e1b4b' : '#0f172a';
    if (motoSignObj) {
      paintSignCanvas(motoSignObj.canvas, `MOTO ${name}`, branchBg, '#3b82f6');
      motoSignObj.tex.needsUpdate = true;
    }
    if (truckSignObj) {
      paintSignCanvas(truckSignObj.canvas, `TRUK ${name}`, branchBg, '#f59e0b');
      truckSignObj.tex.needsUpdate = true;
    }
    if (busSignObj) {
      paintSignCanvas(busSignObj.canvas, `BUS ${name}`, branchBg, '#10b981');
      busSignObj.tex.needsUpdate = true;
    }
  };

  const anchors: WorldAnchor[] = [
    { id: 'parts_counter', label: 'Toko Sparepart & Alat', x: -16.5, z: 12.3, radius: 3.4 },
    { id: 'office_desk', label: 'Meja Kantor & Keuangan', x: -4.2, z: -10.2, radius: 2.8 },
    { id: 'build_showroom', label: 'Papan Konstruksi Showroom', x: 4.6, z: -2.5, radius: 3.0 },
    { id: 'build_dealer_moto', label: 'Lahan Dealer Motor (Lv.2)', x: -20.0, z: 33.0, radius: 3.2 },
    { id: 'build_dealer_truck', label: 'Lahan Dealer Truk', x: -36.5, z: 33.0, radius: 3.2 },
    { id: 'build_dealer_bus', label: 'Lahan Dealer Bus (Lv.4)', x: 36.5, z: 33.0, radius: 3.2 },
    { id: 'market_booth', label: 'Loket Bursa Pasar Mobil', x: -1.8, z: 11.8, radius: 3.2 },
    { id: 'spbu_wash', label: 'SPBU Cuci & Cek Cepat', x: -45.0, z: -38.5, radius: 4.5 },
    { id: 'bank_lobby', label: 'Bank Sentral · Pinjaman Usaha', x: 12.0, z: -61.8, radius: 3.8 },
    { id: 'home_bed', label: 'Kasur & Rumah Pribadi', x: 46.8, z: -41.8, radius: 2.8 },
  ];

  return {
    root,
    showroomEmptyLotGroup,
    showroomBuiltBuildingGroup,
    showroomVipGroup,
    trafficSignals,
    animatedShutters,
    motoDealerEmptyGroup,
    motoDealerBuiltGroup,
    truckDealerEmptyGroup,
    truckDealerBuiltGroup,
    busDealerEmptyGroup,
    busDealerBuiltGroup,
    workshopLiftArms,
    towTruckGroup,
    updateShowroomSign,
    nightLampMats,
    staticColliders,
    worldBounds: WORLD_BOUNDS,
    workshopSpots: WORKSHOP_PARKING_SPOTS,
    workshopLiftSpots: WORKSHOP_LIFT_SPOTS,
    workshopTerraceSpots: WORKSHOP_TERRACE_SPOTS,
    showroomSpots: SHOWROOM_PARKING_SPOTS,
    motoDealerSpots: MOTO_DEALER_SPOTS,
    truckDealerSpots: TRUCK_DEALER_SPOTS,
    busDealerSpots: BUS_DEALER_SPOTS,
    marketSpots: MARKET_PARKING_SPOTS,
    neighborhoodCarSpots: NEIGHBORHOOD_CAR_SPOTS,
    auctionCarSpots: AUCTION_CAR_SPOTS,
    codSpots: COD_MEETUP_SPOTS,
    junkyardSpots: JUNKYARD_CAR_SPOTS,
    playerHomeSpot: PLAYER_HOME_SPOT,
    anchors,
    partsClerkSpot: { x: -16.5, z: 14.3, ry: Math.PI },
    spbuClerkSpot: { x: -43.2, z: -39.5, ry: -Math.PI / 2 },
    marketDealerSpot: { x: -1.8, z: 12.1, ry: Math.PI },
    auctioneerSpot: { x: -52.5, z: -7.5, ry: Math.PI / 2 },
    junkyardClerkSpot: { x: -45.5, z: 63.8, ry: Math.PI },
    mechanicStaffSpot: { x: -17.2, z: -12.6, ry: 0.4 },
    salesStaffSpot: { x: 7.2, z: -2.4, ry: 0 },
  };
}
