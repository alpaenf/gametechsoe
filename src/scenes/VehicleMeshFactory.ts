import * as THREE from 'three';
import type { ComponentKey, Vehicle } from '@/core/Types';
import { clamp } from '@/utils/format';
import type { SharedResourceRegistry } from './DisposalUtils';

export type VehicleHotspotMap = Partial<Record<ComponentKey, THREE.Vector3>>;

export interface VehicleLightRig {
  headlights: THREE.MeshStandardMaterial;
  brake: THREE.MeshStandardMaterial;
  reverse: THREE.MeshStandardMaterial;
  leftSignal: THREE.MeshStandardMaterial;
  rightSignal: THREE.MeshStandardMaterial;
}

export interface VehiclePartsRig {
  wheelMeshes: THREE.Group[];
  lights: VehicleLightRig;
  leftDoorPivot: THREE.Group | null;
  rightDoorPivot: THREE.Group | null;
  rearLeftDoorPivot: THREE.Group | null;
  rearRightDoorPivot: THREE.Group | null;
  hoodPivot: THREE.Group | null;
  trunkPivot: THREE.Group | null;
  speedNeedlePivot: THREE.Group | null;
  steerWheelPivot: THREE.Group | null;
  motoHandlePivot: THREE.Group | null;
  motoSaddleY: number;
  doorOpenLeft: number;
  doorOpenRight: number;
  hoodOpen: number;
  trunkOpen: number;
  targetDoorLeft: number;
  targetDoorRight: number;
  targetHood: number;
  targetTrunk: number;
  cockpitViewOffset: THREE.Vector3;
  hasDoors: boolean;
  hasRearDoors: boolean;
  hasHood: boolean;
  hasTrunk: boolean;
  trunkIsTailgate: boolean;
  paintMat: THREE.MeshStandardMaterial;
}

interface CarBodySpec {
  bodyW: number;
  bodyH: number;
  bodyLen: number;
  chassisY: number;
  cabinH: number;
  cabinZ: number;
  hoodFrontZ: number;
  hoodRearZ: number;
  doorFrontZ: number;
  doorLen: number;
  rearBodyStartZ: number;
  wheelR: number;
  wheelW: number;
  wheelFrontZ: number;
  wheelRearZ: number;
  fourDoors: boolean;
  hasRearBench: boolean;
  hasPickupBed: boolean;
  hasRollbar: boolean;
  hasRoofRack: boolean;
  hasRearWing: boolean;
  hasSpareWheel: boolean;
  chromeBumpers: boolean;
}

/**
 * Builds detailed procedural 3D meshes for cars, motorcycles, buses, and trucks with
 * see-through glass windows, full interior cabins, articulated doors & hoods, and
 * engine bays while sharing unit geometries and static materials for mobile GPU efficiency.
 */
export class VehicleMeshFactory {
  private readonly unitBox = new THREE.BoxGeometry(1, 1, 1);
  private readonly unitTire = new THREE.CylinderGeometry(1, 1, 1, 24);
  private readonly unitRim = new THREE.CylinderGeometry(0.58, 0.58, 1.04, 12);
  private readonly unitWheelRing = new THREE.TorusGeometry(0.18, 0.028, 8, 16);
  private readonly unitDialDisc = new THREE.CylinderGeometry(1, 1, 1, 18);
  private readonly unitSmoke = new THREE.DodecahedronGeometry(0.16, 0);
  private readonly unitShadow = new THREE.CircleGeometry(1, 24);

  private readonly trimMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.7,
    metalness: 0.25,
    flatShading: true,
  });
  private readonly interiorMat = new THREE.MeshStandardMaterial({
    color: 0x172030,
    roughness: 0.88,
    flatShading: true,
  });
  private readonly seatMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.85,
    flatShading: true,
  });
  private readonly gaugeMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.75,
  });
  private readonly dialFaceMat = new THREE.MeshStandardMaterial({
    color: 0x090d16,
    roughness: 0.35,
  });
  private readonly needleMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.7,
  });
  private readonly screenMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: 0x0369a1,
    emissiveIntensity: 0.55,
  });
  private readonly engineBlockMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.55,
    metalness: 0.6,
    flatShading: true,
  });
  private readonly batteryRedMat = new THREE.MeshStandardMaterial({
    color: 0xb91c1c,
    roughness: 0.6,
    flatShading: true,
  });
  private readonly chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.22,
    metalness: 0.85,
    flatShading: true,
  });
  private readonly glassMat = new THREE.MeshStandardMaterial({
    color: 0x93c5fd,
    roughness: 0.08,
    metalness: 0.35,
    transparent: true,
    opacity: 0.34,
    side: THREE.DoubleSide,
  });
  private readonly headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfde68a,
    emissiveIntensity: 0.65,
  });
  private readonly taillightMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.55,
  });
  private readonly boxCargoMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.45,
    metalness: 0.25,
    flatShading: true,
  });
  private readonly dumpCargoMat = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    roughness: 0.55,
    metalness: 0.3,
    flatShading: true,
  });
  private readonly tireGoodMat = new THREE.MeshStandardMaterial({
    color: 0x171717,
    roughness: 0.92,
    flatShading: true,
  });
  private readonly tireWornMat = new THREE.MeshStandardMaterial({
    color: 0x3b3530,
    roughness: 0.95,
    flatShading: true,
  });
  private readonly rimGoodMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    roughness: 0.28,
    metalness: 0.8,
    flatShading: true,
  });
  private readonly rimWornMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.45,
    metalness: 0.5,
    flatShading: true,
  });
  private readonly brakeDiscMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.55,
    metalness: 0.75,
    flatShading: true,
  });
  private readonly brakeCaliperMat = new THREE.MeshStandardMaterial({
    color: 0xb91c1c,
    roughness: 0.48,
    metalness: 0.22,
    flatShading: true,
  });
  private readonly contactShadowMat = new THREE.MeshBasicMaterial({
    color: 0x020617,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });

  readonly sharedRegistry: SharedResourceRegistry;

  constructor() {
    this.sharedRegistry = {
      geometries: new Set<THREE.BufferGeometry>([
        this.unitBox,
        this.unitTire,
        this.unitRim,
        this.unitWheelRing,
        this.unitDialDisc,
        this.unitSmoke,
        this.unitShadow,
      ]),
      materials: new Set<THREE.Material>([
        this.trimMat,
        this.interiorMat,
        this.seatMat,
        this.gaugeMat,
        this.dialFaceMat,
        this.needleMat,
        this.screenMat,
        this.engineBlockMat,
        this.batteryRedMat,
        this.chromeMat,
        this.glassMat,
        this.headlightMat,
        this.taillightMat,
        this.boxCargoMat,
        this.dumpCargoMat,
        this.tireGoodMat,
        this.tireWornMat,
        this.rimGoodMat,
        this.rimWornMat,
        this.brakeDiscMat,
        this.brakeCaliperMat,
        this.contactShadowMat,
      ]),
    };
  }

  create(v: Vehicle, enableRealShadows = false): THREE.Group {
    const root = new THREE.Group();
    root.userData.vehicleId = v.id;

    const paintScore = (v.cond.paint + v.cond.clean) / 200;
    const roughness =
      v.finish === 'matte'
        ? 0.82
        : clamp(0.72 - paintScore * 0.52, 0.16, 0.78);
    const metalness =
      v.finish === 'matte'
        ? 0.15
        : clamp(0.15 + paintScore * 0.45, 0.12, 0.65);

    const paintMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(v.color || '#dc2626'),
      roughness,
      metalness,
      flatShading: true,
    });
    const makeLightMat = (color: number, emissiveIntensity: number) =>
      new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity,
        roughness: 0.24,
        metalness: 0.12,
      });
    const lights: VehicleLightRig = {
      headlights: makeLightMat(0xfef3c7, 0.08),
      brake: makeLightMat(0xef4444, 0.08),
      reverse: makeLightMat(0xe2e8f0, 0.04),
      leftSignal: makeLightMat(0xf59e0b, 0.03),
      rightSignal: makeLightMat(0xf59e0b, 0.03),
    };

    const tireMat = v.cond.tires < 45 ? this.tireWornMat : this.tireGoodMat;
    const rimMat = v.cond.tires < 45 ? this.rimWornMat : this.rimGoodMat;

    const addBoxTo = (
      parent: THREE.Object3D,
      w: number,
      h: number,
      d: number,
      mat: THREE.Material,
      x: number,
      y: number,
      z: number,
      rx = 0,
      ry = 0,
      rz = 0,
    ) => {
      const m = new THREE.Mesh(this.unitBox, mat);
      m.scale.set(w, h, d);
      m.position.set(x, y, z);
      m.rotation.set(rx, ry, rz);
      m.castShadow = enableRealShadows;
      m.receiveShadow = enableRealShadows;
      parent.add(m);
      return m;
    };

    const addBox = (
      w: number,
      h: number,
      d: number,
      mat: THREE.Material,
      x: number,
      y: number,
      z: number,
      rx = 0,
      ry = 0,
      rz = 0,
    ) => addBoxTo(root, w, h, d, mat, x, y, z, rx, ry, rz);

    const wheelMeshes: THREE.Group[] = [];
    const addWheel = (
      x: number,
      y: number,
      z: number,
      radius = 0.36,
      width = 0.24,
    ) => {
      const wg = new THREE.Group();
      wg.name = 'wheel_mesh';
      const tire = new THREE.Mesh(this.unitTire, tireMat);
      tire.scale.set(radius, width, radius);
      tire.rotation.z = Math.PI / 2;
      tire.castShadow = enableRealShadows;
      wg.add(tire);

      const rim = new THREE.Mesh(this.unitRim, rimMat);
      rim.scale.set(radius, width, radius);
      rim.rotation.z = Math.PI / 2;
      wg.add(rim);

      const hubCap = new THREE.Mesh(this.unitDialDisc, this.chromeMat);
      hubCap.scale.set(radius * 0.24, width * 1.06, radius * 0.24);
      hubCap.rotation.z = Math.PI / 2;
      wg.add(hubCap);

      const outward = x >= 0 ? 1 : -1;
      const sidewallRing = new THREE.Mesh(this.unitWheelRing, tireMat);
      sidewallRing.scale.set(radius * 3.4, radius * 3.4, width * 0.32);
      sidewallRing.rotation.y = Math.PI / 2;
      sidewallRing.position.x = outward * width * 0.5;
      wg.add(sidewallRing);

      const brakeDisc = new THREE.Mesh(this.unitDialDisc, this.brakeDiscMat);
      brakeDisc.scale.set(radius * 0.72, width * 0.12, radius * 0.72);
      brakeDisc.rotation.z = Math.PI / 2;
      brakeDisc.position.x = outward * width * 0.22;
      wg.add(brakeDisc);
      const caliper = new THREE.Mesh(this.unitBox, this.brakeCaliperMat);
      caliper.scale.set(width * 0.2, radius * 0.38, radius * 0.25);
      caliper.position.set(outward * width * 0.33, radius * 0.18, radius * 0.46);
      wg.add(caliper);

      for (let i = 0; i < 5; i++) {
        const angle = (i / 5) * Math.PI * 2;
        const spoke = new THREE.Mesh(this.unitBox, rimMat);
        spoke.scale.set(width * 0.9, radius * 0.58, radius * 0.11);
        spoke.position.set(
          outward * width * 0.31,
          Math.sin(angle) * radius * 0.31,
          Math.cos(angle) * radius * 0.31,
        );
        spoke.rotation.x = angle;
        wg.add(spoke);
      }

      wg.userData.steerable = z > 0;
      wg.userData.baseY = y;
      wg.position.set(x, y, z);
      root.add(wg);
      wheelMeshes.push(wg);
      return wg;
    };

    const dentTilt = v.cond.body < 50 ? 0.08 : 0;
    const rig: VehiclePartsRig = {
      wheelMeshes,
      lights,
      leftDoorPivot: null,
      rightDoorPivot: null,
      rearLeftDoorPivot: null,
      rearRightDoorPivot: null,
      hoodPivot: null,
      trunkPivot: null,
      speedNeedlePivot: null,
      steerWheelPivot: null,
      motoHandlePivot: null,
      motoSaddleY: 0.82,
      doorOpenLeft: 0,
      doorOpenRight: 0,
      hoodOpen: 0,
      trunkOpen: 0,
      targetDoorLeft: 0,
      targetDoorRight: 0,
      targetHood: 0,
      targetTrunk: 0,
      cockpitViewOffset: new THREE.Vector3(-0.36, 1.24, 0.02),
      hasDoors: false,
      hasRearDoors: false,
      hasHood: false,
      hasTrunk: false,
      trunkIsTailgate: false,
      paintMat,
    };

    let hotspots: VehicleHotspotMap = {};

    if (v.category === 'car') {
      hotspots = this.buildCar(v, addBoxTo, addWheel, root, rig, paintMat, dentTilt);
    } else if (v.category === 'moto') {
      rig.cockpitViewOffset.set(0, 1.22, -0.05);
      hotspots = this.buildMoto(v, addBoxTo, addWheel, root, rig, paintMat);
    } else if (v.category === 'bus') {
      hotspots = this.buildBus(v, addBoxTo, addWheel, root, rig, paintMat, dentTilt);
    } else {
      hotspots = this.buildTruck(v, addBoxTo, addWheel, root, rig, paintMat, dentTilt);
    }

    const vehicleShape =
      v.category === 'car'
        ? this.getCarBodySpec(v.type)
        : v.category === 'moto'
          ? { bodyW: 0.48, bodyLen: 1.7, lightY: 0.84 }
          : v.category === 'bus'
            ? {
                bodyW: v.type === 'minibus' ? 1.98 : 2.26,
                bodyLen: v.type === 'sleeper_bus' ? 6.4 : 5.8,
                lightY: 0.84,
              }
            : {
                bodyW: 2.14,
                bodyLen: v.type === 'heavy_truck' ? 6.0 : 5.4,
                lightY: 1.02,
              };
    const lightY = 'lightY' in vehicleShape ? vehicleShape.lightY : 0.76;
    const frontZ = vehicleShape.bodyLen / 2 + 0.04;
    const rearZ = -vehicleShape.bodyLen / 2 - 0.04;
    const lampW = v.category === 'moto' ? 0.12 : 0.24;
    const lampH = v.category === 'moto' ? 0.1 : 0.14;
    const addLamp = (
      name: string,
      material: THREE.MeshStandardMaterial,
      x: number,
      y: number,
      z: number,
      w = lampW,
    ) => {
      const lamp = addBoxTo(root, w, lampH, 0.06, material, x, y, z);
      lamp.name = name;
    };
    for (const side of [-1, 1]) {
      addLamp('dynamic_headlight', lights.headlights, side * vehicleShape.bodyW * 0.3, lightY, frontZ);
      addLamp('dynamic_brake_light', lights.brake, side * vehicleShape.bodyW * 0.3, lightY * 0.78, rearZ);
    }
    addLamp('dynamic_turn_left', lights.leftSignal, -vehicleShape.bodyW * 0.44, lightY * 0.86, frontZ + 0.015, 0.1);
    addLamp('dynamic_turn_right', lights.rightSignal, vehicleShape.bodyW * 0.44, lightY * 0.86, frontZ + 0.015, 0.1);
    addLamp('dynamic_turn_left', lights.leftSignal, -vehicleShape.bodyW * 0.44, lightY * 0.78, rearZ - 0.015, 0.1);
    addLamp('dynamic_turn_right', lights.rightSignal, vehicleShape.bodyW * 0.44, lightY * 0.78, rearZ - 0.015, 0.1);
    addLamp('dynamic_reverse_light', lights.reverse, 0, lightY * 0.78, rearZ - 0.02, 0.16);

    if (v.cond.body < 68 || v.cond.paint < 42) {
      const wearMat = new THREE.MeshStandardMaterial({
        color: v.cond.body < 38 ? 0x704b32 : 0x64748b,
        roughness: 0.98,
        transparent: true,
        opacity: clamp((68 - Math.min(v.cond.body, v.cond.paint)) / 90, 0.12, 0.52),
        depthWrite: false,
      });
      for (const side of [-1, 1]) {
        addBoxTo(root, 0.028, 0.075, 0.26, wearMat, side * (vehicleShape.bodyW / 2 + 0.018), 0.48, 0.62);
        addBoxTo(root, 0.028, 0.05, 0.18, wearMat, side * (vehicleShape.bodyW / 2 + 0.018), 0.56, -0.58);
      }
    }

    // Soft blob contact shadow for mobile performance
    const shadowScale =
      v.category === 'moto'
        ? 1.15
        : v.category === 'bus'
          ? 3.35
          : v.category === 'truck'
            ? 3.1
            : 2.35;
    const contactShadow = new THREE.Mesh(this.unitShadow, this.contactShadowMat);
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.015;
    contactShadow.scale.set(shadowScale * 0.72, shadowScale * 1.15, 1);
    root.add(contactShadow);

    // Visual dirt spots if cleanliness < 65
    if (v.cond.clean < 65) {
      const dirtMat = new THREE.MeshStandardMaterial({
        color: 0x5c4033,
        roughness: 1.0,
        transparent: true,
        opacity: clamp((65 - v.cond.clean) / 75, 0.15, 0.75),
      });
      const count = v.category === 'moto' ? 3 : 6;
      for (let i = 0; i < count; i++) {
        const side = i % 2 === 0 ? 1 : -1;
        const x = v.category === 'moto' ? side * 0.24 : side * 0.96;
        addBox(0.32, 0.14, 0.38, dirtMat, x, 0.52 + (i % 3) * 0.12, -1.1 + i * 0.42);
      }
    }

    // Engine smoke puffs if engine < 50
    if (v.cond.engine < 50) {
      const engineSpot = hotspots.engine ?? new THREE.Vector3(0, 0.95, 1.3);
      const smokeGroup = new THREE.Group();
      smokeGroup.name = 'engine_smoke';
      const sMat = new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        transparent: true,
        opacity: 0.55,
        flatShading: true,
      });
      for (let i = 0; i < 4; i++) {
        const puff = new THREE.Mesh(this.unitSmoke, sMat);
        const s = 0.85 + i * 0.22;
        puff.scale.set(s, s, s);
        puff.position.set(
          (i - 1.5) * 0.12,
          engineSpot.y + 0.25 + i * 0.22,
          engineSpot.z,
        );
        puff.userData.phase = i * 1.5;
        smokeGroup.add(puff);
      }
      root.add(smokeGroup);
    }

    root.userData.hotspots = hotspots;
    root.userData.rig = rig;
    return root;
  }

  private getCarBodySpec(type: Vehicle['type']): CarBodySpec {
    if (type === 'suv') {
      return {
        bodyW: 1.98, bodyH: 0.58, bodyLen: 4.5, chassisY: 0.48, cabinH: 0.72,
        cabinZ: -0.25, hoodFrontZ: 2.18, hoodRearZ: 0.9, doorFrontZ: 0.84,
        doorLen: 1.62, rearBodyStartZ: -0.82, wheelR: 0.44, wheelW: 0.28,
        wheelFrontZ: 1.44, wheelRearZ: -1.36, fourDoors: true, hasRearBench: true,
        hasPickupBed: false, hasRollbar: false, hasRoofRack: true, hasRearWing: false,
        hasSpareWheel: true, chromeBumpers: false,
      };
    }
    if (type === 'mpv') {
      return {
        bodyW: 1.9, bodyH: 0.56, bodyLen: 4.58, chassisY: 0.42, cabinH: 0.74,
        cabinZ: -0.35, hoodFrontZ: 2.22, hoodRearZ: 1.0, doorFrontZ: 0.94,
        doorLen: 1.68, rearBodyStartZ: -0.78, wheelR: 0.38, wheelW: 0.24,
        wheelFrontZ: 1.44, wheelRearZ: -1.42, fourDoors: true, hasRearBench: true,
        hasPickupBed: false, hasRollbar: false, hasRoofRack: false, hasRearWing: false,
        hasSpareWheel: false, chromeBumpers: false,
      };
    }
    if (type === 'double_cabin') {
      return {
        bodyW: 1.98, bodyH: 0.58, bodyLen: 5.04, chassisY: 0.48, cabinH: 0.72,
        cabinZ: 0.42, hoodFrontZ: 2.44, hoodRearZ: 1.24, doorFrontZ: 1.18,
        doorLen: 1.56, rearBodyStartZ: -0.44, wheelR: 0.45, wheelW: 0.29,
        wheelFrontZ: 1.68, wheelRearZ: -1.52, fourDoors: true, hasRearBench: true,
        hasPickupBed: true, hasRollbar: true, hasRoofRack: false, hasRearWing: false,
        hasSpareWheel: false, chromeBumpers: true,
      };
    }
    if (type === 'pickup') {
      return {
        bodyW: 1.94, bodyH: 0.56, bodyLen: 4.68, chassisY: 0.46, cabinH: 0.7,
        cabinZ: 0.48, hoodFrontZ: 2.26, hoodRearZ: 1.12, doorFrontZ: 1.04,
        doorLen: 1.06, rearBodyStartZ: -0.06, wheelR: 0.42, wheelW: 0.27,
        wheelFrontZ: 1.5, wheelRearZ: -1.42, fourDoors: false, hasRearBench: false,
        hasPickupBed: true, hasRollbar: false, hasRoofRack: false, hasRearWing: false,
        hasSpareWheel: false, chromeBumpers: true,
      };
    }
    if (type === 'lcgc') {
      return {
        bodyW: 1.72, bodyH: 0.48, bodyLen: 3.72, chassisY: 0.36, cabinH: 0.58,
        cabinZ: -0.24, hoodFrontZ: 1.78, hoodRearZ: 0.78, doorFrontZ: 0.74,
        doorLen: 1.38, rearBodyStartZ: -0.68, wheelR: 0.33, wheelW: 0.2,
        wheelFrontZ: 1.14, wheelRearZ: -1.14, fourDoors: true, hasRearBench: true,
        hasPickupBed: false, hasRollbar: false, hasRoofRack: false, hasRearWing: false,
        hasSpareWheel: false, chromeBumpers: false,
      };
    }
    if (type === 'hatchback') {
      return {
        bodyW: 1.82, bodyH: 0.5, bodyLen: 3.96, chassisY: 0.38, cabinH: 0.58,
        cabinZ: -0.28, hoodFrontZ: 1.9, hoodRearZ: 0.82, doorFrontZ: 0.78,
        doorLen: 1.44, rearBodyStartZ: -0.7, wheelR: 0.35, wheelW: 0.22,
        wheelFrontZ: 1.24, wheelRearZ: -1.2, fourDoors: true, hasRearBench: true,
        hasPickupBed: false, hasRollbar: false, hasRoofRack: false, hasRearWing: false,
        hasSpareWheel: false, chromeBumpers: false,
      };
    }
    if (type === 'sports_car') {
      return {
        bodyW: 1.98, bodyH: 0.42, bodyLen: 4.44, chassisY: 0.34, cabinH: 0.48,
        cabinZ: -0.18, hoodFrontZ: 2.14, hoodRearZ: 0.72, doorFrontZ: 0.68,
        doorLen: 1.26, rearBodyStartZ: -0.66, wheelR: 0.36, wheelW: 0.28,
        wheelFrontZ: 1.38, wheelRearZ: -1.35, fourDoors: false, hasRearBench: false,
        hasPickupBed: false, hasRollbar: false, hasRoofRack: false, hasRearWing: true,
        hasSpareWheel: false, chromeBumpers: false,
      };
    }
    // Sedan & Classic Car
    return {
      bodyW: 1.88, bodyH: 0.52, bodyLen: 4.46, chassisY: 0.4, cabinH: 0.56,
      cabinZ: -0.2, hoodFrontZ: 2.14, hoodRearZ: 0.86, doorFrontZ: 0.82,
      doorLen: 1.56, rearBodyStartZ: -0.78, wheelR: 0.36, wheelW: 0.24,
      wheelFrontZ: 1.38, wheelRearZ: -1.34, fourDoors: true, hasRearBench: true,
      hasPickupBed: false, hasRollbar: false, hasRoofRack: false, hasRearWing: false,
      hasSpareWheel: false, chromeBumpers: type === 'classic_car',
    };
  }

  private buildCar(
    v: Vehicle,
    addBoxTo: (
      p: THREE.Object3D,
      w: number,
      h: number,
      d: number,
      mat: THREE.Material,
      x: number,
      y: number,
      z: number,
      rx?: number,
      ry?: number,
      rz?: number,
    ) => THREE.Mesh,
    addWheel: (x: number, y: number, z: number, r?: number, w?: number) => THREE.Group,
    root: THREE.Group,
    rig: VehiclePartsRig,
    paintMat: THREE.Material,
    dentTilt: number,
  ): VehicleHotspotMap {
    const sp = this.getCarBodySpec(v.type);
    const bodyBaseY = sp.chassisY;
    const beltY = bodyBaseY + sp.bodyH;
    const roofY = beltY + sp.cabinH;
    const halfW = sp.bodyW / 2;

    // 1. Hollow Cabin Floor + Front/Rear Subframes
    addBoxTo(root, sp.bodyW - 0.16, 0.1, sp.bodyLen - 0.3, this.interiorMat, 0, bodyBaseY + 0.04, 0);
    // Door rocker sills below door openings
    addBoxTo(root, 0.14, 0.14, sp.doorLen + 0.15, paintMat, halfW - 0.07, bodyBaseY + 0.09, sp.doorFrontZ - sp.doorLen / 2);
    addBoxTo(root, 0.14, 0.14, sp.doorLen + 0.15, paintMat, -(halfW - 0.07), bodyBaseY + 0.09, sp.doorFrontZ - sp.doorLen / 2);

    // 2. Front Engine Bay Walls, Grille & Recessed Engine Block
    const bayLen = sp.hoodFrontZ - sp.hoodRearZ;
    const bayMidZ = (sp.hoodFrontZ + sp.hoodRearZ) / 2;
    addBoxTo(root, 0.16, sp.bodyH, bayLen, paintMat, halfW - 0.08, bodyBaseY + sp.bodyH / 2, bayMidZ);
    addBoxTo(root, 0.16, sp.bodyH, bayLen, paintMat, -(halfW - 0.08), bodyBaseY + sp.bodyH / 2, bayMidZ);
    addBoxTo(root, sp.bodyW, sp.bodyH, 0.16, paintMat, 0, bodyBaseY + sp.bodyH / 2, sp.hoodFrontZ);
    // Firewall separating engine bay and cabin
    addBoxTo(root, sp.bodyW - 0.2, sp.bodyH, 0.14, this.trimMat, 0, bodyBaseY + sp.bodyH / 2, sp.hoodRearZ);

    // Detailed Engine Block, Valve Cover, Intake, Radiator & Battery inside Bay
    addBoxTo(root, 0.72, 0.34, 0.68, this.engineBlockMat, 0, bodyBaseY + 0.25, bayMidZ);
    addBoxTo(root, 0.56, 0.1, 0.54, this.chromeMat, 0, bodyBaseY + 0.46, bayMidZ);
    addBoxTo(root, 0.24, 0.1, 0.42, this.trimMat, 0.26, bodyBaseY + 0.44, bayMidZ);
    addBoxTo(root, 0.32, 0.26, 0.24, this.batteryRedMat, -0.52, bodyBaseY + 0.24, bayMidZ - 0.1);
    addBoxTo(root, 1.05, 0.36, 0.1, this.engineBlockMat, 0, bodyBaseY + 0.26, sp.hoodFrontZ - 0.16);

    // 3. Hinged Front Hood (kap mesin)
    const hoodPivot = new THREE.Group();
    hoodPivot.position.set(0, beltY - 0.02, sp.hoodRearZ);
    addBoxTo(hoodPivot, sp.bodyW - 0.22, 0.08, bayLen - 0.04, paintMat, 0, 0.03, bayLen / 2);
    addBoxTo(hoodPivot, sp.bodyW - 0.4, 0.04, bayLen - 0.2, this.trimMat, 0, -0.01, bayLen / 2);
    root.add(hoodPivot);
    rig.hoodPivot = hoodPivot;
    rig.hasHood = true;

    // 4. Hollow Rear Cargo Bay / Trunk / Pickup Bed + Articulated Rear Trunk / Tailgate!
    const rearLen = sp.rearBodyStartZ - -sp.bodyLen / 2;
    const rearMidZ = (sp.rearBodyStartZ + -sp.bodyLen / 2) / 2;
    const rearEndZ = -sp.bodyLen / 2;
    if (sp.hasPickupBed) {
      addBoxTo(root, sp.bodyW - 0.14, 0.14, rearLen, this.trimMat, 0, bodyBaseY + 0.14, rearMidZ);
      addBoxTo(root, 0.14, sp.bodyH, rearLen, paintMat, halfW - 0.07, bodyBaseY + sp.bodyH / 2, rearMidZ);
      addBoxTo(root, 0.14, sp.bodyH, rearLen, paintMat, -(halfW - 0.07), bodyBaseY + sp.bodyH / 2, rearMidZ);
      // Hinged Pickup / Double-Cabin Tailgate (rotates downward)
      const tailPivot = new THREE.Group();
      tailPivot.position.set(0, bodyBaseY + 0.12, rearEndZ + 0.08);
      addBoxTo(tailPivot, sp.bodyW - 0.16, sp.bodyH - 0.1, 0.12, paintMat, 0, (sp.bodyH - 0.1) / 2, 0);
      addBoxTo(tailPivot, 0.24, 0.06, 0.05, this.chromeMat, 0, sp.bodyH - 0.22, -0.07);
      root.add(tailPivot);
      rig.trunkPivot = tailPivot;
      rig.hasTrunk = true;
      rig.trunkIsTailgate = true;
      if (sp.hasRollbar) {
        addBoxTo(root, 0.09, 0.62, 0.09, this.chromeMat, halfW - 0.16, beltY + 0.31, sp.rearBodyStartZ - 0.12);
        addBoxTo(root, 0.09, 0.62, 0.09, this.chromeMat, -(halfW - 0.16), beltY + 0.31, sp.rearBodyStartZ - 0.12);
        addBoxTo(root, sp.bodyW - 0.24, 0.09, 0.09, this.chromeMat, 0, beltY + 0.6, sp.rearBodyStartZ - 0.12);
      }
    } else {
      // Hollow rear trunk walls so opening trunk reveals actual cargo storage + spare tool tray!
      addBoxTo(root, sp.bodyW - 0.22, 0.1, rearLen, this.interiorMat, 0, bodyBaseY + 0.14, rearMidZ);
      addBoxTo(root, 0.16, sp.bodyH, rearLen, paintMat, halfW - 0.08, bodyBaseY + sp.bodyH / 2, rearMidZ);
      addBoxTo(root, 0.16, sp.bodyH, rearLen, paintMat, -(halfW - 0.08), bodyBaseY + sp.bodyH / 2, rearMidZ);
      addBoxTo(root, sp.bodyW, sp.bodyH * 0.45, 0.14, paintMat, 0, bodyBaseY + sp.bodyH * 0.22, rearEndZ + 0.07);
      addBoxTo(root, 0.62, 0.14, 0.56, this.trimMat, 0, bodyBaseY + 0.22, rearMidZ); // Trunk luggage mat/spare recess
      const isHatchTail = v.type === 'suv' || v.type === 'mpv' || v.type === 'hatchback' || v.type === 'lcgc';
      const trunkPivot = new THREE.Group();
      if (isHatchTail) {
        trunkPivot.position.set(0, roofY - 0.05, rearEndZ + 0.26);
        addBoxTo(trunkPivot, sp.bodyW - 0.32, sp.cabinH * 0.85, 0.08, this.glassMat, 0, -sp.cabinH * 0.42, -0.14, 0.2, 0, 0);
        addBoxTo(trunkPivot, sp.bodyW - 0.16, sp.bodyH * 0.56, 0.1, paintMat, 0, -sp.cabinH - sp.bodyH * 0.24, -0.18);
        addBoxTo(trunkPivot, 0.36, 0.06, 0.04, this.chromeMat, 0, -sp.cabinH - 0.12, -0.24);
      } else {
        trunkPivot.position.set(0, beltY - 0.02, sp.rearBodyStartZ - 0.35);
        const lidLen = Math.max(0.45, rearLen - 0.4);
        addBoxTo(trunkPivot, sp.bodyW - 0.24, 0.08, lidLen, paintMat, 0, 0.02, -lidLen / 2);
        addBoxTo(trunkPivot, sp.bodyW - 0.28, sp.bodyH * 0.52, 0.1, paintMat, 0, -sp.bodyH * 0.24, -lidLen);
        addBoxTo(trunkPivot, 0.44, 0.06, 0.04, this.chromeMat, 0, -0.12, -lidLen - 0.04);
      }
      root.add(trunkPivot);
      rig.trunkPivot = trunkPivot;
      rig.hasTrunk = true;
      rig.trunkIsTailgate = false;
    }

    // 5. Full Detailed Cabin Interior (Dashboard, Speedometer Cluster, Steer Wheel, Head Unit, Pedals, Seats)
    const dashZ = sp.doorFrontZ - 0.16;
    addBoxTo(root, sp.bodyW - 0.24, 0.34, 0.38, this.interiorMat, 0, beltY - 0.04, dashZ);
    // Illuminated Binnacle Speedometer Cluster + Live Rotating Needle (prominently above wheel rim)
    rig.speedNeedlePivot = this.buildSpeedometerCluster(root, -0.36, beltY + 0.16, dashZ - 0.22, 1.32);
    // Center Multimedia Screen & Twin Chrome AC Vents
    addBoxTo(root, 0.32, 0.2, 0.05, this.screenMat, 0, beltY + 0.11, dashZ - 0.21);
    addBoxTo(root, 0.1, 0.05, 0.05, this.chromeMat, -0.1, beltY + 0.23, dashZ - 0.2);
    addBoxTo(root, 0.1, 0.05, 0.05, this.chromeMat, 0.1, beltY + 0.23, dashZ - 0.2);
    // Floor Pedals (Gas, Rem, Kopling)
    for (const px of [-0.46, -0.36, -0.26]) {
      addBoxTo(root, 0.06, 0.12, 0.04, this.chromeMat, px, bodyBaseY + 0.15, dashZ - 0.04, 0.45, 0, 0);
    }
    // Steering Wheel (Driver Right-Hand Side X = -0.36, articulated for live turning!)
    rig.steerWheelPivot = this.buildSteeringAssembly(root, -0.36, beltY + 0.08, dashZ - 0.33, 0.42);
    // Center console, armrest, gear lever & handbrake
    addBoxTo(root, 0.24, 0.22, 0.92, this.trimMat, 0, bodyBaseY + 0.18, dashZ - 0.5);
    addBoxTo(root, 0.22, 0.1, 0.34, this.seatMat, 0, bodyBaseY + 0.34, dashZ - 0.78);
    addBoxTo(root, 0.04, 0.22, 0.04, this.chromeMat, 0, bodyBaseY + 0.36, dashZ - 0.32, -0.18, 0, 0);
    addBoxTo(root, 0.045, 0.045, 0.045, this.trimMat, 0, bodyBaseY + 0.48, dashZ - 0.36);
    addBoxTo(root, 0.035, 0.14, 0.035, this.trimMat, -0.07, bodyBaseY + 0.34, dashZ - 0.56, 0.45, 0, 0);
    // Front Driver & Passenger Bucket Seats with Side Bolsters
    for (const sx of [-0.38, 0.38]) {
      const sz = sp.doorFrontZ - 0.68;
      addBoxTo(root, 0.48, 0.14, 0.5, this.seatMat, sx, bodyBaseY + 0.22, sz);
      addBoxTo(root, 0.46, 0.54, 0.14, this.seatMat, sx, bodyBaseY + 0.52, sz - 0.2, -0.14, 0, 0);
      addBoxTo(root, 0.06, 0.46, 0.16, this.interiorMat, sx - 0.22, bodyBaseY + 0.5, sz - 0.17, -0.14, 0, 0);
      addBoxTo(root, 0.06, 0.46, 0.16, this.interiorMat, sx + 0.22, bodyBaseY + 0.5, sz - 0.17, -0.14, 0, 0);
      addBoxTo(root, 0.22, 0.18, 0.1, this.seatMat, sx, bodyBaseY + 0.84, sz - 0.26);
    }
    if (sp.hasRearBench) {
      const rsz = sp.rearBodyStartZ + 0.14;
      addBoxTo(root, sp.bodyW - 0.44, 0.16, 0.46, this.seatMat, 0, bodyBaseY + 0.22, rsz);
      addBoxTo(root, sp.bodyW - 0.46, 0.48, 0.14, this.seatMat, 0, bodyBaseY + 0.5, rsz - 0.2, -0.12, 0, 0);
      addBoxTo(root, 0.22, 0.14, 0.09, this.seatMat, -0.45, bodyBaseY + 0.78, rsz - 0.25);
      addBoxTo(root, 0.22, 0.14, 0.09, this.seatMat, 0.45, bodyBaseY + 0.78, rsz - 0.25);
    }

    // 6. Roof, A/B/C Pillars & See-Through Front/Rear Glass Windshields
    const roofRearZ = sp.hasPickupBed ? sp.rearBodyStartZ - 0.1 : sp.rearBodyStartZ - 0.65;
    const roofFrontZ = sp.doorFrontZ - 0.22;
    const roofLen = Math.max(1.0, roofFrontZ - roofRearZ);
    const roofMidZ = (roofFrontZ + roofRearZ) / 2;
    const cabHalfW = halfW - 0.12;
    // Roof panel + Interior Rearview Mirror & Sun Visors
    addBoxTo(root, sp.bodyW - 0.22, 0.1, roofLen, paintMat, 0, roofY, roofMidZ);
    addBoxTo(root, 0.24, 0.07, 0.04, this.chromeMat, 0, roofY - 0.14, roofFrontZ - 0.06);
    addBoxTo(root, 0.03, 0.09, 0.03, this.trimMat, 0, roofY - 0.07, roofFrontZ - 0.05);
    addBoxTo(root, 0.42, 0.04, 0.14, this.seatMat, -0.4, roofY - 0.08, roofFrontZ - 0.04, 0.25, 0, 0);
    addBoxTo(root, 0.42, 0.04, 0.14, this.seatMat, 0.4, roofY - 0.08, roofFrontZ - 0.04, 0.25, 0, 0);
    // Front A-Pillars + transparent sloped Windshield
    for (const px of [-cabHalfW + 0.05, cabHalfW - 0.05]) {
      addBoxTo(root, 0.09, sp.cabinH + 0.06, 0.12, paintMat, px, beltY + sp.cabinH / 2, (sp.hoodRearZ + roofFrontZ) / 2, -0.42, 0, 0);
      addBoxTo(root, 0.09, sp.cabinH + 0.04, 0.14, paintMat, px, beltY + sp.cabinH / 2, sp.doorFrontZ - sp.doorLen - 0.02);
      addBoxTo(root, 0.1, sp.cabinH + 0.06, 0.14, paintMat, px, beltY + sp.cabinH / 2, roofRearZ);
    }
    addBoxTo(root, sp.bodyW - 0.34, sp.cabinH + 0.04, 0.05, this.glassMat, 0, beltY + sp.cabinH / 2, (sp.hoodRearZ + roofFrontZ) / 2, -0.42, 0, 0);
    addBoxTo(root, sp.bodyW - 0.36, sp.cabinH * 0.88, 0.05, this.glassMat, 0, beltY + sp.cabinH * 0.48, roofRearZ + 0.04, sp.hasPickupBed ? 0 : 0.25, 0, 0);

    // 7. Articulated Hinged 2-Door OR 4-Door Side Doors (with window frame, see-through glass, handle & mirror)
    const buildDoorSegment = (
      isLeft: boolean,
      frontZ: number,
      segLen: number,
      hasMirror: boolean,
    ): THREE.Group => {
      const sign = isLeft ? 1 : -1;
      const hingeX = sign * (halfW - 0.05);
      const pivot = new THREE.Group();
      pivot.position.set(hingeX, bodyBaseY + 0.12, frontZ);
      const dMidZ = -segLen / 2;
      addBoxTo(pivot, 0.1, sp.bodyH - 0.12, segLen - 0.03, paintMat, 0, (sp.bodyH - 0.12) / 2, dMidZ);
      addBoxTo(pivot, 0.05, sp.bodyH - 0.2, segLen - 0.12, this.interiorMat, -sign * 0.06, (sp.bodyH - 0.12) / 2, dMidZ);
      addBoxTo(pivot, 0.04, 0.08, segLen * 0.45, this.seatMat, -sign * 0.085, sp.bodyH * 0.34, dMidZ); // Interior map pocket
      addBoxTo(pivot, 0.05, 0.055, 0.16, this.chromeMat, sign * 0.06, sp.bodyH - 0.24, dMidZ - segLen * 0.24);
      if (hasMirror) {
        addBoxTo(pivot, 0.18, 0.11, 0.12, paintMat, sign * 0.12, sp.bodyH - 0.04, -0.18);
      }
      const winH = sp.cabinH * 0.78;
      const winBase = sp.bodyH - 0.1;
      addBoxTo(pivot, 0.04, winH, segLen - 0.16, this.glassMat, -sign * 0.02, winBase + winH / 2, dMidZ);
      addBoxTo(pivot, 0.07, 0.07, segLen - 0.05, paintMat, -sign * 0.02, winBase + winH + 0.02, dMidZ);
      addBoxTo(pivot, 0.07, winH, 0.07, paintMat, -sign * 0.02, winBase + winH / 2, -segLen + 0.05);
      root.add(pivot);
      return pivot;
    };

    if (sp.fourDoors) {
      const frontLen = sp.doorLen * 0.52;
      const rearDoorLen = sp.doorLen * 0.46;
      const rearFrontZ = sp.doorFrontZ - frontLen - 0.04;
      rig.leftDoorPivot = buildDoorSegment(true, sp.doorFrontZ, frontLen, true);
      rig.rightDoorPivot = buildDoorSegment(false, sp.doorFrontZ, frontLen, true);
      rig.rearLeftDoorPivot = buildDoorSegment(true, rearFrontZ, rearDoorLen, false);
      rig.rearRightDoorPivot = buildDoorSegment(false, rearFrontZ, rearDoorLen, false);
      rig.hasRearDoors = true;
    } else {
      rig.leftDoorPivot = buildDoorSegment(true, sp.doorFrontZ, sp.doorLen, true);
      rig.rightDoorPivot = buildDoorSegment(false, sp.doorFrontZ, sp.doorLen, true);
    }
    rig.hasDoors = true;
    rig.cockpitViewOffset.set(-0.36, beltY + 0.23, dashZ - 0.54);

    // 8. Bumpers, Grille Slats, Fog Lamps, Plates, Exhaust & Specialty Trim
    const bumperMat = sp.chromeBumpers ? this.chromeMat : this.trimMat;
    addBoxTo(root, sp.bodyW + 0.04, 0.22, 0.28, bumperMat, 0, bodyBaseY + 0.06, sp.bodyLen / 2 - 0.02, 0, 0, dentTilt);
    addBoxTo(root, sp.bodyW + 0.04, 0.22, 0.28, bumperMat, 0, bodyBaseY + 0.06, -sp.bodyLen / 2 + 0.02, 0, 0, -dentTilt * 0.6);
    addBoxTo(root, 0.84, 0.2, 0.07, this.trimMat, 0, bodyBaseY + 0.3, sp.bodyLen / 2 + 0.01);
    addBoxTo(root, 0.76, 0.05, 0.08, this.chromeMat, 0, bodyBaseY + 0.34, sp.bodyLen / 2 + 0.02);
    addBoxTo(root, 0.76, 0.05, 0.08, this.chromeMat, 0, bodyBaseY + 0.26, sp.bodyLen / 2 + 0.02);
    addBoxTo(root, 0.4, 0.1, 0.03, this.screenMat, 0, bodyBaseY + 0.08, sp.bodyLen / 2 + 0.13); // Front plate
    addBoxTo(root, 0.4, 0.1, 0.03, this.screenMat, 0, bodyBaseY + 0.08, -sp.bodyLen / 2 - 0.13); // Rear plate
    addBoxTo(root, 0.14, 0.08, 0.06, this.headlightMat, halfW - 0.26, bodyBaseY + 0.09, sp.bodyLen / 2 + 0.11); // Fog lamp L
    addBoxTo(root, 0.14, 0.08, 0.06, this.headlightMat, -(halfW - 0.26), bodyBaseY + 0.09, sp.bodyLen / 2 + 0.11); // Fog lamp R
    addBoxTo(root, 0.12, 0.1, 0.22, this.chromeMat, -halfW + 0.32, bodyBaseY - 0.04, -sp.bodyLen / 2 - 0.02); // Exhaust tip
    addBoxTo(root, 0.36, 0.16, 0.08, this.headlightMat, halfW - 0.34, bodyBaseY + 0.34, sp.bodyLen / 2 + 0.01);
    addBoxTo(root, 0.36, 0.16, 0.08, this.headlightMat, -(halfW - 0.34), bodyBaseY + 0.34, sp.bodyLen / 2 + 0.01);
    addBoxTo(root, 0.36, 0.2, 0.08, this.taillightMat, halfW - 0.32, bodyBaseY + 0.34, -sp.bodyLen / 2 - 0.01);
    addBoxTo(root, 0.36, 0.2, 0.08, this.taillightMat, -(halfW - 0.32), bodyBaseY + 0.34, -sp.bodyLen / 2 - 0.01);
    addBoxTo(root, 0.06, 0.08, 0.18, this.trimMat, 0, roofY + 0.07, roofRearZ + 0.24); // Shark-fin antenna

    if (v.type === 'suv' || v.type === 'double_cabin') {
      // Side step footboards
      addBoxTo(root, 0.18, 0.05, sp.doorLen + 0.1, this.chromeMat, halfW + 0.06, bodyBaseY - 0.04, sp.doorFrontZ - sp.doorLen / 2);
      addBoxTo(root, 0.18, 0.05, sp.doorLen + 0.1, this.chromeMat, -(halfW + 0.06), bodyBaseY - 0.04, sp.doorFrontZ - sp.doorLen / 2);
    }

    if (sp.hasRoofRack) {
      addBoxTo(root, 1.3, 0.08, 1.8, this.trimMat, 0, roofY + 0.08, roofMidZ);
    }
    if (sp.hasSpareWheel) {
      addWheel(0, bodyBaseY + 0.52, -sp.bodyLen / 2 - 0.14, 0.35, 0.22).rotation.y = Math.PI / 2;
    }
    if (sp.hasRearWing) {
      addBoxTo(root, 1.76, 0.06, 0.28, this.trimMat, 0, roofY + 0.02, -sp.bodyLen / 2 + 0.18);
      addBoxTo(root, 0.08, 0.24, 0.16, this.trimMat, 0.55, beltY + 0.12, -sp.bodyLen / 2 + 0.18);
      addBoxTo(root, 0.08, 0.24, 0.16, this.trimMat, -0.55, beltY + 0.12, -sp.bodyLen / 2 + 0.18);
    }

    // 9. Four Road Wheels
    addWheel(halfW - 0.02, sp.wheelR, sp.wheelFrontZ, sp.wheelR, sp.wheelW);
    addWheel(-(halfW - 0.02), sp.wheelR, sp.wheelFrontZ, sp.wheelR, sp.wheelW);
    addWheel(halfW - 0.02, sp.wheelR, sp.wheelRearZ, sp.wheelR, sp.wheelW);
    addWheel(-(halfW - 0.02), sp.wheelR, sp.wheelRearZ, sp.wheelR, sp.wheelW);

    return {
      engine: new THREE.Vector3(0, beltY + 0.12, bayMidZ),
      transmission: new THREE.Vector3(0, bodyBaseY + 0.12, 0.2),
      tires: new THREE.Vector3(halfW, sp.wheelR, sp.wheelFrontZ),
      body: new THREE.Vector3(-halfW - 0.05, beltY - 0.1, 0),
      interior: new THREE.Vector3(-0.36, beltY + 0.2, dashZ - 0.35),
      electrical: new THREE.Vector3(-0.52, beltY + 0.05, bayMidZ),
      paint: new THREE.Vector3(0, roofY + 0.12, roofMidZ),
      clean: new THREE.Vector3(halfW, beltY, rearMidZ),
    };
  }

  private buildSpeedometerCluster(
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    scale = 1.0,
  ): THREE.Group {
    const cluster = new THREE.Group();
    cluster.position.set(x, y, z);
    cluster.rotation.x = -0.24;
    cluster.scale.setScalar(scale);

    // Recessed instrument visor housing
    const pod = new THREE.Mesh(this.unitBox, this.trimMat);
    pod.scale.set(0.38, 0.14, 0.06);
    cluster.add(pod);

    const visor = new THREE.Mesh(this.unitBox, this.trimMat);
    visor.scale.set(0.4, 0.03, 0.1);
    visor.position.set(0, 0.075, -0.02);
    cluster.add(visor);

    // Speedometer + Tachometer dual illuminated dials
    for (const dx of [-0.085, 0.085]) {
      const rim = new THREE.Mesh(this.unitDialDisc, this.gaugeMat);
      rim.scale.set(0.058, 0.015, 0.058);
      rim.rotation.x = Math.PI / 2;
      rim.position.set(dx, 0, -0.032);
      cluster.add(rim);

      const face = new THREE.Mesh(this.unitDialDisc, this.dialFaceMat);
      face.scale.set(0.048, 0.016, 0.048);
      face.rotation.x = Math.PI / 2;
      face.position.set(dx, 0, -0.034);
      cluster.add(face);
    }

    // Center digital gear indicator bar
    const digi = new THREE.Mesh(this.unitBox, this.screenMat);
    digi.scale.set(0.048, 0.032, 0.01);
    digi.position.set(0, -0.015, -0.036);
    cluster.add(digi);

    // Rotating Red Speedometer Needle (0 km/h left -> max km/h right)
    const needlePivot = new THREE.Group();
    needlePivot.position.set(-0.085, -0.005, -0.045);
    needlePivot.rotation.z = -1.9;
    const needleBar = new THREE.Mesh(this.unitBox, this.needleMat);
    needleBar.scale.set(0.009, 0.042, 0.008);
    needleBar.position.set(0, 0.018, 0);
    needlePivot.add(needleBar);
    const cap = new THREE.Mesh(this.unitDialDisc, this.chromeMat);
    cap.scale.set(0.012, 0.01, 0.012);
    cap.rotation.x = Math.PI / 2;
    needlePivot.add(cap);
    cluster.add(needlePivot);

    parent.add(cluster);
    return needlePivot;
  }

  private buildSteeringAssembly(
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    tiltX = 0.42,
  ): THREE.Group {
    const col = new THREE.Mesh(this.unitBox, this.trimMat);
    col.scale.set(0.07, 0.07, 0.24);
    col.position.set(x, y - 0.05, z + 0.08);
    col.rotation.x = tiltX;
    parent.add(col);

    const steerTiltGroup = new THREE.Group();
    steerTiltGroup.position.set(x, y, z);
    steerTiltGroup.rotation.x = tiltX;

    const spinPivot = new THREE.Group();
    const wheelRim = new THREE.Mesh(this.unitWheelRing, this.trimMat);
    spinPivot.add(wheelRim);

    const spokeH = new THREE.Mesh(this.unitBox, this.chromeMat);
    spokeH.scale.set(0.32, 0.035, 0.028);
    spinPivot.add(spokeH);

    const spokeV = new THREE.Mesh(this.unitBox, this.chromeMat);
    spokeV.scale.set(0.038, 0.16, 0.028);
    spokeV.position.set(0, -0.08, 0);
    spinPivot.add(spokeV);

    const hornCap = new THREE.Mesh(this.unitDialDisc, this.interiorMat);
    hornCap.scale.set(0.055, 0.035, 0.055);
    hornCap.rotation.x = Math.PI / 2;
    spinPivot.add(hornCap);

    steerTiltGroup.add(spinPivot);
    parent.add(steerTiltGroup);
    return spinPivot;
  }

  private buildMoto(
    v: Vehicle,
    addBoxTo: (
      p: THREE.Object3D,
      w: number,
      h: number,
      d: number,
      mat: THREE.Material,
      x: number,
      y: number,
      z: number,
      rx?: number,
      ry?: number,
      rz?: number,
    ) => THREE.Mesh,
    addWheel: (x: number, y: number, z: number, r?: number, w?: number) => THREE.Group,
    root: THREE.Group,
    rig: VehiclePartsRig,
    paintMat: THREE.Material,
  ): VehicleHotspotMap {
    const isScooter = v.type === 'scooter' || v.type === 'matic';
    const isSport = v.type === 'sport_moto';
    const isTrail = v.type === 'trail_moto';

    const wheelR = isScooter ? 0.26 : 0.34;
    const frontZ = isScooter ? 0.68 : 0.78;
    const rearZ = isScooter ? -0.68 : -0.78;

    addWheel(0, wheelR, frontZ, wheelR, 0.14);
    addWheel(0, wheelR, rearZ, wheelR, 0.16);
    // Front & rear brake disc rotors + calipers
    addBoxTo(root, 0.03, wheelR * 0.65, wheelR * 0.65, this.chromeMat, 0.08, wheelR, frontZ);
    addBoxTo(root, 0.04, 0.1, 0.1, this.batteryRedMat, 0.08, wheelR + 0.08, frontZ - 0.1);
    addBoxTo(root, 0.03, wheelR * 0.55, wheelR * 0.55, this.chromeMat, 0.09, wheelR, rearZ);

    addBoxTo(root, 0.24, 0.34, 0.46, this.trimMat, 0, 0.42, 0.02);
    addBoxTo(root, 0.18, 0.12, 0.32, this.chromeMat, 0, 0.36, 0.06); // Chrome engine cylinder fins
    addBoxTo(root, 0.07, 0.28, 0.07, this.chromeMat, -0.14, 0.5, -0.42, 0.32, 0, 0); // Rear shock absorber L
    addBoxTo(root, 0.07, 0.28, 0.07, this.chromeMat, 0.14, 0.5, -0.42, 0.32, 0, 0); // Rear shock absorber R
    addBoxTo(root, 0.04, 0.26, 0.04, this.trimMat, -0.18, 0.18, -0.12, 0, 0, 0.35); // Kickstand
    addBoxTo(root, 0.14, 0.78, 0.14, this.chromeMat, 0, 0.72, frontZ - 0.14, -0.28, 0, 0);
    addBoxTo(root, 0.2, 0.18, 0.1, this.headlightMat, 0, 0.88, frontZ - 0.06);
    addBoxTo(root, 0.06, 0.06, 0.06, this.headlightMat, -0.18, 0.9, frontZ - 0.08); // Front signal L
    addBoxTo(root, 0.06, 0.06, 0.06, this.headlightMat, 0.18, 0.9, frontZ - 0.08); // Front signal R
    addBoxTo(root, 0.12, 0.1, 0.88, this.chromeMat, 0.18, 0.34, -0.32);
    addBoxTo(root, 0.04, 0.08, 0.48, this.trimMat, 0.24, 0.36, -0.4); // Exhaust heat shield

    // Articulated Handlebar Assembly + Speedometer Pod + Mirrors + Hand Grips
    const handlePivot = new THREE.Group();
    handlePivot.position.set(0, 1.06, frontZ - 0.24);
    addBoxTo(handlePivot, 0.74, 0.07, 0.07, this.trimMat, 0, 0, 0);
    addBoxTo(handlePivot, 0.14, 0.08, 0.08, this.interiorMat, -0.34, 0, -0.02);
    addBoxTo(handlePivot, 0.14, 0.08, 0.08, this.interiorMat, 0.34, 0, -0.02);
    // Twin side mirrors on handlebar stalks
    for (const mx of [-0.28, 0.28]) {
      addBoxTo(handlePivot, 0.03, 0.14, 0.03, this.chromeMat, mx, 0.09, 0.01);
      addBoxTo(handlePivot, 0.12, 0.07, 0.03, this.trimMat, mx, 0.16, 0.01);
    }
    rig.speedNeedlePivot = this.buildSpeedometerCluster(handlePivot, 0, 0.08, 0.07, 0.92);
    root.add(handlePivot);
    rig.motoHandlePivot = handlePivot;

    if (isScooter) {
      addBoxTo(root, 0.46, 0.56, 0.28, paintMat, 0, 0.66, 0.46, -0.15, 0, 0);
      addBoxTo(root, 0.44, 0.12, 0.62, this.trimMat, 0, 0.3, 0.08);
      addBoxTo(root, 0.42, 0.36, 0.86, paintMat, 0, 0.58, -0.45);
      addBoxTo(root, 0.32, 0.14, 0.74, this.seatMat, 0, 0.78, -0.35);
      rig.motoSaddleY = 0.74;
    } else if (isSport) {
      addBoxTo(root, 0.44, 0.48, 0.72, paintMat, 0, 0.76, 0.32);
      addBoxTo(root, 0.36, 0.24, 0.06, this.glassMat, 0, 1.08, 0.52, -0.55, 0, 0);
      addBoxTo(root, 0.34, 0.26, 0.55, paintMat, 0, 0.88, 0.18);
      addBoxTo(root, 0.3, 0.12, 0.58, this.seatMat, 0, 0.78, -0.35);
      addBoxTo(root, 0.28, 0.18, 0.52, paintMat, 0, 0.86, -0.68, 0.2, 0, 0);
      rig.motoSaddleY = 0.78;
    } else {
      addBoxTo(root, 0.34, 0.28, 0.56, paintMat, 0, isTrail ? 0.94 : 0.86, 0.2);
      addBoxTo(root, 0.28, 0.12, 0.72, this.seatMat, 0, isTrail ? 0.88 : 0.78, -0.32);
      addBoxTo(root, 0.24, 0.16, 0.44, paintMat, 0, 0.74, frontZ, isTrail ? -0.15 : 0, 0, 0);
      rig.motoSaddleY = isTrail ? 0.88 : 0.78;
    }
    rig.cockpitViewOffset.set(0, rig.motoSaddleY + 0.54, frontZ - 0.58);

    addBoxTo(root, 0.16, 0.1, 0.08, this.taillightMat, 0, 0.76, rearZ - 0.12);
    addBoxTo(root, 0.2, 0.11, 0.03, this.screenMat, 0, 0.62, rearZ - 0.15); // Rear plate
    addBoxTo(root, 0.06, 0.05, 0.06, this.taillightMat, -0.14, 0.74, rearZ - 0.12);
    addBoxTo(root, 0.06, 0.05, 0.06, this.taillightMat, 0.14, 0.74, rearZ - 0.12);

    return {
      engine: new THREE.Vector3(0, 0.45, 0.05),
      tires: new THREE.Vector3(0.15, wheelR, frontZ),
      chain: new THREE.Vector3(-0.18, 0.35, -0.55),
      brakes: new THREE.Vector3(0.16, wheelR, rearZ),
      body: new THREE.Vector3(-0.26, 0.85, 0.1),
      electrical: new THREE.Vector3(0, 0.96, 0.55),
      paint: new THREE.Vector3(0, 1.15, 0.2),
      clean: new THREE.Vector3(0.25, 0.9, -0.6),
    };
  }

  private buildBus(
    v: Vehicle,
    addBoxTo: (
      p: THREE.Object3D,
      w: number,
      h: number,
      d: number,
      mat: THREE.Material,
      x: number,
      y: number,
      z: number,
      rx?: number,
      ry?: number,
      rz?: number,
    ) => THREE.Mesh,
    addWheel: (x: number, y: number, z: number, r?: number, w?: number) => THREE.Group,
    root: THREE.Group,
    rig: VehiclePartsRig,
    paintMat: THREE.Material,
    dentTilt: number,
  ): VehicleHotspotMap {
    const isMini = v.type === 'minibus';
    const isSleeper = v.type === 'sleeper_bus';
    const isTour = v.type === 'tour_bus';
    const isCity = v.type === 'city_bus';
    const length = isMini ? 5.2 : isSleeper ? 6.6 : isTour ? 6.2 : 5.9;
    const height = isMini ? 2.02 : isSleeper ? 2.62 : 2.34;
    const width = isMini ? 2.02 : 2.3;
    const halfW = width / 2;
    const frontZ = length / 2;
    const rearZ = -length / 2;
    const floorY = 0.72;
    const lowerWallH = height * 0.43;
    const beltY = floorY + lowerWallH;
    const roofBottomY = floorY + height - 0.24;
    const glassBandH = roofBottomY - beltY;
    const glassY = beltY + glassBandH / 2;
    const wallT = 0.1;

    // Chassis rail, underbody, and aisle floor slab
    addBoxTo(root, width - 0.18, 0.3, length - 0.16, this.trimMat, 0, 0.52, 0);
    addBoxTo(root, width - 0.1, 0.12, length - 0.12, this.interiorMat, 0, floorY - 0.04, 0);
    // Subtle center aisle runner
    addBoxTo(root, 0.54, 0.025, length - 1.3, this.seatMat, 0, floorY + 0.03, -0.15);

    // Realistic coach axle placement so front & rear passenger doors sit clear of wheel arches
    const wRadius = isMini ? 0.4 : 0.48;
    const frontWheelZ = isMini ? frontZ - 1.05 : frontZ - 1.42;
    const rearWheelZ = isMini ? rearZ + 1.25 : rearZ + 1.66;

    // Door cutout spans (Z coordinates, front-to-back) — positioned clear of axles
    const frontDoorFrontZ = isMini ? frontZ - 0.22 : frontZ - 0.18;
    const frontDoorRearZ = isMini ? frontDoorFrontZ - 0.72 : frontDoorFrontZ - 0.72;
    const rearDoorLen = isMini ? 0.66 : 0.72;
    const rearDoorFrontZ = isMini ? rearZ + 0.78 : rearZ + 1.06;
    const rearDoorRearZ = rearDoorFrontZ - rearDoorLen;
    const drvDoorFrontZ = frontDoorFrontZ;
    const drvDoorRearZ = frontDoorRearZ;

    const addSideLowerSeg = (
      x: number,
      zStart: number,
      zEnd: number,
      withStripe = true,
    ) => {
      const segLen = zStart - zEnd;
      if (segLen <= 0.04) return;
      const midZ = (zStart + zEnd) / 2;
      addBoxTo(root, wallT, lowerWallH, segLen, paintMat, x, floorY + lowerWallH / 2, midZ, 0, 0, dentTilt * 0.2);
      if (withStripe) {
        const sign = x > 0 ? 1 : -1;
        addBoxTo(root, 0.03, 0.07, segLen - 0.02, this.chromeMat, x + sign * (wallT / 2 + 0.006), beltY - 0.1, midZ);
      }
    };

    // Helper: recessed entry steps inside each doorway
    const addEntrySteps = (sideSign: number, zCenter: number, doorLen: number) => {
      const stepW = 0.42;
      addBoxTo(root, stepW, 0.08, doorLen - 0.06, this.trimMat, sideSign * (halfW - stepW / 2 - 0.04), floorY - 0.3, zCenter);
      addBoxTo(root, stepW - 0.06, 0.08, doorLen - 0.08, this.chromeMat, sideSign * (halfW - stepW / 2 - 0.14), floorY - 0.14, zCenter);
      // Yellow/chrome grab handrail beside doorway
      addBoxTo(root, 0.035, lowerWallH + glassBandH - 0.28, 0.035, this.dumpCargoMat, sideSign * (halfW - 0.32), floorY + (lowerWallH + glassBandH - 0.28) / 2, zCenter - doorLen / 2 + 0.08);
    };

    // HOLLOW SHELL: Front wall (below windshield) & solid roof
    addBoxTo(root, width, lowerWallH, 0.14, paintMat, 0, floorY + lowerWallH / 2, frontZ - 0.07, 0, 0, dentTilt * 0.2);
    addBoxTo(root, width, 0.24, length, paintMat, 0, roofBottomY + 0.12, 0);
    // Front chrome accent & grille slats
    addBoxTo(root, width - 0.56, 0.28, 0.05, this.trimMat, 0, floorY + 0.34, frontZ + 0.01);
    for (let gi = -1; gi <= 1; gi++) {
      addBoxTo(root, width - 0.72, 0.035, 0.03, this.chromeMat, 0, floorY + 0.34 + gi * 0.09, frontZ + 0.035);
    }

    // Rear lower frame surrounding an openable engine bay service hatch
    addBoxTo(root, 0.44, lowerWallH, 0.14, paintMat, halfW - 0.22, floorY + lowerWallH / 2, rearZ + 0.07);
    addBoxTo(root, 0.44, lowerWallH, 0.14, paintMat, -(halfW - 0.22), floorY + lowerWallH / 2, rearZ + 0.07);
    addBoxTo(root, width - 0.88, 0.2, 0.14, paintMat, 0, floorY + 0.1, rearZ + 0.07);
    // Recessed rear engine compartment details visible when hatch lifts
    const engBoxW = width - 0.96;
    addBoxTo(root, engBoxW, lowerWallH - 0.22, 0.55, this.interiorMat, 0, floorY + lowerWallH / 2 + 0.06, rearZ + 0.38);
    addBoxTo(root, 0.68, 0.42, 0.34, this.engineBlockMat, -0.1, floorY + 0.42, rearZ + 0.28);
    addBoxTo(root, 0.4, 0.34, 0.08, this.chromeMat, 0.44, floorY + 0.44, rearZ + 0.22); // radiator
    addBoxTo(root, 0.2, 0.16, 0.16, this.batteryRedMat, -0.52, floorY + 0.34, rearZ + 0.22);
    addBoxTo(root, 0.08, 0.08, 0.45, this.chromeMat, 0.08, floorY + 0.66, rearZ + 0.24, 0, 0, Math.PI / 2); // air duct
    addBoxTo(root, 0.12, 0.1, 0.26, this.trimMat, -0.58, 0.5, rearZ - 0.06); // twin exhaust tip
    addBoxTo(root, 0.12, 0.1, 0.26, this.trimMat, -0.4, 0.5, rearZ - 0.06);

    // Rear openable engine bay service hatch (trunkPivot)
    const rearHatchH = lowerWallH - 0.22;
    const rearHatchPivot = new THREE.Group();
    rearHatchPivot.position.set(0, beltY - 0.02, rearZ + 0.02);
    addBoxTo(rearHatchPivot, width - 0.88, rearHatchH, 0.08, paintMat, 0, -rearHatchH / 2, 0);
    // Louver cooling vents on engine door
    for (let li = 0; li < 4; li++) {
      addBoxTo(rearHatchPivot, width - 1.35, 0.035, 0.03, this.trimMat, 0, -0.18 - li * 0.12, -0.045);
    }
    addBoxTo(rearHatchPivot, 0.24, 0.05, 0.05, this.chromeMat, 0, -rearHatchH + 0.12, -0.05);
    root.add(rearHatchPivot);
    rig.trunkPivot = rearHatchPivot;
    rig.hasTrunk = true;
    rig.trunkIsTailgate = false;

    // +X Side Lower Wall (with real Front AND Rear Doorway Cutouts!)
    addSideLowerSeg(halfW - wallT / 2, frontZ, frontDoorFrontZ);
    addSideLowerSeg(halfW - wallT / 2, frontDoorRearZ, rearDoorFrontZ);
    addSideLowerSeg(halfW - wallT / 2, rearDoorRearZ, rearZ);
    addEntrySteps(1, (frontDoorFrontZ + frontDoorRearZ) / 2, frontDoorFrontZ - frontDoorRearZ);
    addEntrySteps(1, (rearDoorFrontZ + rearDoorRearZ) / 2, rearDoorLen);

    // -X Side Lower Wall (with real Driver Doorway Cutout!)
    addSideLowerSeg(-(halfW - wallT / 2), frontZ, drvDoorFrontZ);
    addSideLowerSeg(-(halfW - wallT / 2), drvDoorRearZ, rearZ);
    addEntrySteps(-1, (drvDoorFrontZ + drvDoorRearZ) / 2, drvDoorFrontZ - drvDoorRearZ);

    // Detailed under-floor luggage compartment doors strictly BETWEEN front & rear axles
    const bagStartZ = frontWheelZ - wRadius - 0.14;
    const bagEndZ = rearWheelZ + wRadius + 0.14;
    const bagSpan = Math.max(0.8, bagStartZ - bagEndZ);
    const bayCount = isMini ? 2 : 3;
    const bayGap = 0.07;
    const bayLen = (bagSpan - bayGap * (bayCount - 1)) / bayCount;
    const bayH = lowerWallH * 0.64;
    const bayY = floorY + bayH / 2 + 0.1;
    for (let bi = 0; bi < bayCount; bi++) {
      const bz = bagStartZ - bayLen / 2 - bi * (bayLen + bayGap);
      // +X side luggage doors
      addBoxTo(root, 0.025, bayH, bayLen, this.trimMat, halfW + 0.008, bayY, bz);
      addBoxTo(root, 0.02, bayH - 0.08, bayLen - 0.08, paintMat, halfW + 0.016, bayY, bz);
      addBoxTo(root, 0.03, 0.045, 0.12, this.chromeMat, halfW + 0.024, bayY - bayH * 0.28, bz);
      addBoxTo(root, 0.02, 0.045, 0.08, this.headlightMat, halfW + 0.024, floorY + 0.08, bz);
      // -X side luggage doors
      addBoxTo(root, 0.025, bayH, bayLen, this.trimMat, -(halfW + 0.008), bayY, bz);
      addBoxTo(root, 0.02, bayH - 0.08, bayLen - 0.08, paintMat, -(halfW + 0.016), bayY, bz);
      addBoxTo(root, 0.03, 0.045, 0.12, this.chromeMat, -(halfW + 0.024), bayY - bayH * 0.28, bz);
      addBoxTo(root, 0.02, 0.045, 0.08, this.headlightMat, -(halfW + 0.024), floorY + 0.08, bz);
    }

    // Corner & side window pillars + individual glass panes (no glass blocking open doorways!)
    for (const px of [-halfW + 0.06, halfW - 0.06]) {
      addBoxTo(root, 0.12, glassBandH, 0.16, paintMat, px, glassY, frontZ - 0.08);
      addBoxTo(root, 0.12, glassBandH, 0.18, paintMat, px, glassY, rearZ + 0.09);
    }
    // Front panoramic windshield & rear window
    addBoxTo(root, width - 0.22, glassBandH, 0.05, this.glassMat, 0, glassY, frontZ - 0.04);
    addBoxTo(root, width - 0.24, glassBandH, 0.05, this.glassMat, 0, glassY, rearZ + 0.04);

    // Side window panes split by mullions along closed wall segments ONLY
    const addWindowBay = (sideSign: number, zStart: number, zEnd: number, panes: number) => {
      const span = zStart - zEnd;
      if (span <= 0.12) return;
      const paneLen = span / panes;
      const wx = sideSign * (halfW - 0.04);
      for (let pi = 0; pi < panes; pi++) {
        const pz = zStart - paneLen / 2 - pi * paneLen;
        addBoxTo(root, 0.04, glassBandH - 0.06, paneLen - 0.08, this.glassMat, wx, glassY, pz);
        if (pi < panes - 1) {
          addBoxTo(root, 0.09, glassBandH, 0.09, this.trimMat, wx, glassY, zStart - (pi + 1) * paneLen);
        }
      }
      // Window frame pillars at doorway borders
      addBoxTo(root, 0.1, glassBandH, 0.09, paintMat, wx, glassY, zStart);
      addBoxTo(root, 0.1, glassBandH, 0.09, paintMat, wx, glassY, zEnd);
    };
    addWindowBay(1, frontDoorRearZ, rearDoorFrontZ, isMini ? 3 : 4);
    addWindowBay(1, rearDoorRearZ, rearZ + 0.16, 1);
    addWindowBay(-1, drvDoorRearZ, rearZ + 0.16, isMini ? 4 : 5);

    // INTERIOR: Detailed Driver Cockpit
    addBoxTo(root, width - 0.36, 0.36, 0.5, this.interiorMat, 0, floorY + 0.44, frontZ - 0.42);
    addBoxTo(root, width - 0.42, 0.08, 0.48, this.trimMat, 0, floorY + 0.64, frontZ - 0.42); // dash pad
    rig.speedNeedlePivot = this.buildSpeedometerCluster(root, -0.5, floorY + 0.78, frontZ - 0.56, 1.35);
    rig.steerWheelPivot = this.buildSteeringAssembly(root, -0.5, floorY + 0.74, frontZ - 0.72, 0.65);
    addBoxTo(root, 0.06, 0.46, 0.06, this.trimMat, -0.5, floorY + 0.48, frontZ - 0.62, 0.55, 0, 0); // steering column
    addBoxTo(root, 0.28, 0.16, 0.05, this.screenMat, -0.02, floorY + 0.76, frontZ - 0.56); // infotainment/CCTV
    addBoxTo(root, 0.04, 0.3, 0.04, this.chromeMat, -0.14, floorY + 0.48, frontZ - 0.88, -0.15, 0, 0); // gear shifter
    // Driver bucket seat + backrest + headrest + divider wall
    addBoxTo(root, 0.52, 0.18, 0.48, this.seatMat, -0.5, floorY + 0.38, frontZ - 1.06);
    addBoxTo(root, 0.5, 0.56, 0.14, this.seatMat, -0.5, floorY + 0.7, frontZ - 1.24);
    addBoxTo(root, 0.32, 0.16, 0.12, this.interiorMat, -0.5, floorY + 1.04, frontZ - 1.26);
    addBoxTo(root, 0.08, 0.92, 0.58, this.trimMat, -0.12, floorY + 0.62, frontZ - 1.35);
    addBoxTo(root, 0.72, 0.08, 0.06, this.chromeMat, -0.48, floorY + 1.12, frontZ - 1.35); // partition rail

    // Overhead luggage racks & glowing ceiling LED strip
    addBoxTo(root, 0.34, 0.08, length - 1.9, this.trimMat, halfW - 0.28, roofBottomY - 0.36, -0.18);
    addBoxTo(root, 0.34, 0.08, length - 1.9, this.trimMat, -(halfW - 0.28), roofBottomY - 0.36, -0.18);
    addBoxTo(root, 0.14, 0.04, length - 1.5, this.gaugeMat, 0, roofBottomY - 0.04, -0.1);
    // Front bulkhead coach TV screen (for tour & sleeper)
    if (isTour || isSleeper) {
      addBoxTo(root, 0.62, 0.34, 0.06, this.screenMat, 0.1, roofBottomY - 0.32, frontZ - 1.25);
    }

    // INTERIOR: Tailored passenger cabin per bus subtype
    if (isSleeper) {
      // Double-deck VIP sleeper pods with privacy dividers, mattress pads, pillows & blankets
      for (let rz = frontDoorRearZ - 0.65; rz >= rearDoorFrontZ + 0.35; rz -= 1.05) {
        for (const side of [-1, 1]) {
          const px = side * (halfW - 0.44);
          // Lower & upper berth decks
          for (const deckY of [floorY + 0.22, floorY + 1.04]) {
            addBoxTo(root, 0.68, 0.12, 0.94, this.seatMat, px, deckY, rz);
            addBoxTo(root, 0.62, 0.06, 0.88, this.chromeMat, px, deckY + 0.08, rz); // mattress sheet
            addBoxTo(root, 0.44, 0.08, 0.22, this.boxCargoMat, px, deckY + 0.14, rz + 0.28); // pillow
            addBoxTo(root, 0.6, 0.06, 0.42, this.batteryRedMat, px, deckY + 0.12, rz - 0.18); // blanket
          }
          // Privacy pod divider & small reading lamp
          addBoxTo(root, 0.72, 1.48, 0.05, this.trimMat, px, floorY + 0.9, rz - 0.48);
          addBoxTo(root, 0.08, 0.05, 0.08, this.headlightMat, px - side * 0.24, floorY + 1.42, rz + 0.3);
        }
      }
      // Rear lounge cross-bed bench behind rear door
      addBoxTo(root, width - 0.52, 0.22, 0.68, this.seatMat, 0, floorY + 0.32, rearZ + 0.55);
      addBoxTo(root, width - 0.52, 0.54, 0.16, this.seatMat, 0, floorY + 0.68, rearZ + 0.3);
    } else if (isCity) {
      // Side-facing commuter benches + vertical yellow standee poles + overhead grab rails
      const benchLen = bagSpan - 0.3;
      const benchZ = (frontDoorRearZ + rearDoorFrontZ) / 2;
      for (const side of [-1, 1]) {
        addBoxTo(root, 0.42, 0.24, benchLen, this.seatMat, side * (halfW - 0.34), floorY + 0.28, benchZ);
        addBoxTo(root, 0.1, 0.48, benchLen, this.seatMat, side * (halfW - 0.16), floorY + 0.56, benchZ);
        addBoxTo(root, 0.035, 0.035, length - 2.0, this.chromeMat, side * 0.36, roofBottomY - 0.28, -0.1);
      }
      for (let pz = frontDoorRearZ - 0.5; pz >= rearDoorFrontZ + 0.4; pz -= 1.05) {
        addBoxTo(root, 0.04, roofBottomY - floorY - 0.18, 0.04, this.dumpCargoMat, 0.32, (floorY + roofBottomY - 0.18) / 2, pz);
        addBoxTo(root, 0.04, roofBottomY - floorY - 0.18, 0.04, this.dumpCargoMat, -0.32, (floorY + roofBottomY - 0.18) / 2, pz);
      }
      // Rear cross-bench
      addBoxTo(root, width - 0.46, 0.26, 0.48, this.seatMat, 0, floorY + 0.34, rearZ + 0.52);
      addBoxTo(root, width - 0.46, 0.54, 0.12, this.seatMat, 0, floorY + 0.68, rearZ + 0.32);
    } else {
      // Tour & Minibus: High-back 2+2 forward-facing executive seats with headrests & armrests
      const rowStep = isMini ? 0.84 : 0.88;
      for (let rz = frontDoorRearZ - 0.55; rz >= rearDoorFrontZ + 0.4; rz -= rowStep) {
        for (const sx of [-0.62, 0.62]) {
          addBoxTo(root, 0.72, 0.2, 0.42, this.seatMat, sx, floorY + 0.28, rz);
          addBoxTo(root, 0.72, 0.54, 0.12, this.seatMat, sx, floorY + 0.6, rz - 0.16);
          addBoxTo(root, 0.26, 0.14, 0.1, this.boxCargoMat, sx - 0.18, floorY + 0.92, rz - 0.18); // headrest cover L
          addBoxTo(root, 0.26, 0.14, 0.1, this.boxCargoMat, sx + 0.18, floorY + 0.92, rz - 0.18); // headrest cover R
        }
      }
      // Rear full-width 5-seat row
      addBoxTo(root, width - 0.44, 0.22, 0.44, this.seatMat, 0, floorY + 0.3, rearZ + 0.5);
      addBoxTo(root, width - 0.44, 0.56, 0.12, this.seatMat, 0, floorY + 0.62, rearZ + 0.32);
    }

    // Exterior front route marquee, dual wipers, twin long-arm mirrors, corner markers & roof AC pods
    addBoxTo(root, 1.18, 0.2, 0.05, this.screenMat, 0, roofBottomY + 0.1, frontZ + 0.02);
    addBoxTo(root, 0.72, 0.03, 0.03, this.trimMat, -0.46, beltY + 0.14, frontZ + 0.03, 0, 0, 0.22);
    addBoxTo(root, 0.72, 0.03, 0.03, this.trimMat, 0.46, beltY + 0.14, frontZ + 0.03, 0, 0, 0.22);
    for (const ms of [-1, 1]) {
      addBoxTo(root, 0.16, 0.04, 0.22, this.trimMat, ms * (halfW + 0.08), beltY + 0.48, frontZ + 0.1);
      addBoxTo(root, 0.14, 0.3, 0.1, this.trimMat, ms * (halfW + 0.16), beltY + 0.34, frontZ + 0.2);
      // Roof amber marker lamps
      addBoxTo(root, 0.12, 0.05, 0.06, this.headlightMat, ms * (halfW - 0.22), roofBottomY + 0.24, frontZ - 0.05);
      addBoxTo(root, 0.12, 0.05, 0.06, this.taillightMat, ms * (halfW - 0.22), roofBottomY + 0.24, rearZ + 0.05);
    }
    // Roof AC pods with dark fan vent louvers
    const acPositions = isMini ? [0.4] : [0.95, -0.95];
    for (const az of acPositions) {
      addBoxTo(root, 1.14, 0.22, 1.32, this.chromeMat, 0, roofBottomY + 0.32, az);
      addBoxTo(root, 0.88, 0.04, 0.42, this.trimMat, 0, roofBottomY + 0.43, az + 0.28);
      addBoxTo(root, 0.88, 0.04, 0.42, this.trimMat, 0, roofBottomY + 0.43, az - 0.28);
    }

    // Helper for articulated coach door (solid lower + upper window pane + rubber seal + handle)
    const makeBusDoor = (sideSign: number, zFront: number, doorLen: number) => {
      const pivot = new THREE.Group();
      pivot.position.set(sideSign * (halfW - 0.02), floorY, zFront);
      addBoxTo(pivot, 0.08, lowerWallH, doorLen, paintMat, 0, lowerWallH / 2, -doorLen / 2);
      addBoxTo(pivot, 0.04, glassBandH - 0.08, doorLen - 0.12, this.glassMat, 0, lowerWallH + glassBandH / 2, -doorLen / 2);
      // Door window frame pillars
      addBoxTo(pivot, 0.08, glassBandH, 0.07, this.trimMat, 0, lowerWallH + glassBandH / 2, -0.035);
      addBoxTo(pivot, 0.08, glassBandH, 0.07, this.trimMat, 0, lowerWallH + glassBandH / 2, -doorLen + 0.035);
      addBoxTo(pivot, 0.08, 0.07, doorLen, this.trimMat, 0, lowerWallH + glassBandH - 0.035, -doorLen / 2);
      addBoxTo(pivot, 0.04, 0.06, 0.14, this.chromeMat, sideSign * 0.055, lowerWallH * 0.68, -doorLen + 0.16);
      root.add(pivot);
      return pivot;
    };

    // MULTI-DOOR BUS: Front passenger door (+X), Rear passenger door (+X), AND Driver door (-X)!
    rig.leftDoorPivot = makeBusDoor(1, frontDoorFrontZ, frontDoorFrontZ - frontDoorRearZ);
    rig.rearLeftDoorPivot = makeBusDoor(1, rearDoorFrontZ, rearDoorLen);
    rig.rightDoorPivot = makeBusDoor(-1, drvDoorFrontZ, drvDoorFrontZ - drvDoorRearZ);
    rig.hasDoors = true;
    rig.hasRearDoors = true;
    rig.cockpitViewOffset.set(-0.5, floorY + 0.92, frontZ - 1.06);

    // Bumpers & lights
    addBoxTo(root, width + 0.08, 0.28, 0.24, this.trimMat, 0, 0.56, frontZ + 0.03, 0, 0, dentTilt);
    addBoxTo(root, width + 0.08, 0.26, 0.22, this.trimMat, 0, 0.56, rearZ - 0.02);
    addBoxTo(root, 0.36, 0.2, 0.08, this.headlightMat, halfW - 0.34, 0.84, frontZ + 0.04);
    addBoxTo(root, 0.36, 0.2, 0.08, this.headlightMat, -(halfW - 0.34), 0.84, frontZ + 0.04);
    addBoxTo(root, 0.34, 0.2, 0.08, this.taillightMat, halfW - 0.34, 0.88, rearZ - 0.04);
    addBoxTo(root, 0.34, 0.2, 0.08, this.taillightMat, -(halfW - 0.34), 0.88, rearZ - 0.04);

    const wx = halfW - 0.04;
    addWheel(wx, wRadius, frontWheelZ, wRadius, 0.28);
    addWheel(-wx, wRadius, frontWheelZ, wRadius, 0.28);
    addWheel(wx, wRadius, rearWheelZ, wRadius, 0.34);
    addWheel(-wx, wRadius, rearWheelZ, wRadius, 0.34);

    return {
      engine: new THREE.Vector3(0, 1.05, rearZ - 0.1),
      transmission: new THREE.Vector3(0, 0.55, rearZ + 0.9),
      brakes: new THREE.Vector3(-wx - 0.08, wRadius, frontZ - 1.15),
      tires: new THREE.Vector3(wx + 0.08, wRadius, frontZ - 1.15),
      interior: new THREE.Vector3(0, floorY + height * 0.55, 0.2),
      electrical: new THREE.Vector3(0, roofBottomY + 0.35, 0.5),
      body: new THREE.Vector3(-wx - 0.08, 1.45, -0.3),
      paint: new THREE.Vector3(0, roofBottomY + 0.24, -0.2),
      clean: new THREE.Vector3(wx + 0.08, 1.35, -1.2),
    };
  }

  private buildTruck(
    v: Vehicle,
    addBoxTo: (
      p: THREE.Object3D,
      w: number,
      h: number,
      d: number,
      mat: THREE.Material,
      x: number,
      y: number,
      z: number,
      rx?: number,
      ry?: number,
      rz?: number,
    ) => THREE.Mesh,
    addWheel: (x: number, y: number, z: number, r?: number, w?: number) => THREE.Group,
    root: THREE.Group,
    rig: VehiclePartsRig,
    paintMat: THREE.Material,
    dentTilt: number,
  ): VehicleHotspotMap {
    const isBox = v.type === 'box_truck';
    const isDump = v.type === 'dump_truck';
    const isHeavy = v.type === 'heavy_truck';
    const scaleLen = isHeavy ? 6.1 : isDump ? 5.7 : 5.3;
    const cabZ = scaleLen / 2 - 0.92;
    const cabLen = isHeavy ? 1.82 : 1.62;
    const cabW = 2.16;
    const halfCabW = cabW / 2;
    const cabFrontZ = cabZ + cabLen / 2;
    const cabRearZ = cabZ - cabLen / 2;
    const cabFloorY = 0.84;
    const cabH = isHeavy ? 1.86 : 1.58;
    const lowerH = cabH * 0.48;
    const beltY = cabFloorY + lowerH;
    const roofY = cabFloorY + cabH - 0.14;
    const winH = roofY - beltY;
    const winY = beltY + winH / 2;
    const doorLen = isHeavy ? 0.94 : 0.9;
    const doorFrontZ = cabFrontZ - 0.12;
    const doorRearZ = doorFrontZ - doorLen;

    // Ladder-frame chassis rails + crossmembers
    addBoxTo(root, 1.98, 0.3, scaleLen, this.trimMat, 0, 0.66, 0);
    // HOLLOW CAB floor pan + center engine tunnel
    addBoxTo(root, cabW - 0.08, 0.12, cabLen - 0.08, this.interiorMat, 0, cabFloorY, cabZ);
    addBoxTo(root, 0.48, 0.22, cabLen - 0.32, this.trimMat, 0, cabFloorY + 0.14, cabZ + 0.08);
    // Front solid firewall / nose panel (below windshield) + roof
    addBoxTo(root, cabW, lowerH, 0.14, paintMat, 0, cabFloorY + lowerH / 2, cabFrontZ - 0.07);
    addBoxTo(root, cabW, 0.14, cabLen, paintMat, 0, roofY + 0.07, cabZ);
    // Sun visor above windshield
    addBoxTo(root, cabW + 0.04, 0.1, 0.22, this.trimMat, 0, roofY + 0.04, cabFrontZ + 0.08, 0.3, 0, 0);

    // Chrome front grille slats + brand emblem bar
    addBoxTo(root, 1.48, lowerH * 0.64, 0.05, this.trimMat, 0, cabFloorY + lowerH * 0.46, cabFrontZ + 0.01);
    for (let gi = 0; gi < 4; gi++) {
      addBoxTo(root, 1.38, 0.045, 0.03, this.chromeMat, 0, cabFloorY + 0.18 + gi * 0.13, cabFrontZ + 0.04);
    }

    // Rear cab wall with small rear window
    addBoxTo(root, cabW, lowerH, 0.14, paintMat, 0, cabFloorY + lowerH / 2, cabRearZ + 0.07);
    addBoxTo(root, 0.52, winH, 0.14, paintMat, halfCabW - 0.26, winY, cabRearZ + 0.07);
    addBoxTo(root, 0.52, winH, 0.14, paintMat, -(halfCabW - 0.26), winY, cabRearZ + 0.07);
    addBoxTo(root, cabW - 1.04, 0.18, 0.14, paintMat, 0, roofY - 0.09, cabRearZ + 0.07);
    addBoxTo(root, cabW - 1.04, winH - 0.18, 0.05, this.glassMat, 0, beltY + (winH - 0.18) / 2, cabRearZ + 0.07);

    // Side cab pillars ONLY (NO solid wall & NO flat glass pane blocking open doorways!)
    for (const sign of [-1, 1]) {
      const px = sign * (halfCabW - 0.06);
      // Narrow A-pillar in front of doorway
      addBoxTo(root, 0.12, cabH, 0.14, paintMat, px, cabFloorY + cabH / 2, cabFrontZ - 0.07);
      // Rear B/C quarter wall behind doorway
      const rearQuarterLen = doorRearZ - cabRearZ;
      if (rearQuarterLen > 0.06) {
        addBoxTo(root, 0.12, lowerH, rearQuarterLen, paintMat, px, cabFloorY + lowerH / 2, (doorRearZ + cabRearZ) / 2);
        addBoxTo(root, 0.12, winH, Math.min(rearQuarterLen, 0.22), paintMat, px, winY, cabRearZ + Math.min(rearQuarterLen, 0.22) / 2);
        if (rearQuarterLen > 0.26) {
          addBoxTo(root, 0.04, winH - 0.08, rearQuarterLen - 0.24, this.glassMat, sign * (halfCabW - 0.05), winY, doorRearZ - (rearQuarterLen - 0.24) / 2);
        }
      }
      // Door sill rocker strip under doorway
      addBoxTo(root, 0.14, 0.08, doorLen, this.trimMat, px, cabFloorY - 0.01, (doorFrontZ + doorRearZ) / 2);
    }
    // Front panoramic windshield ONLY
    addBoxTo(root, cabW - 0.22, winH, 0.05, this.glassMat, 0, winY, cabFrontZ - 0.04);

    // INTERIOR: Detailed Truck Cab (dashboard, steering column, shifter, bolstered seats, sleeper bunk)
    addBoxTo(root, cabW - 0.26, 0.34, 0.42, this.interiorMat, 0, cabFloorY + 0.44, cabFrontZ - 0.34);
    addBoxTo(root, cabW - 0.3, 0.07, 0.4, this.trimMat, 0, cabFloorY + 0.62, cabFrontZ - 0.34);
    rig.speedNeedlePivot = this.buildSpeedometerCluster(root, -0.46, cabFloorY + 0.78, cabFrontZ - 0.46, 1.3);
    rig.steerWheelPivot = this.buildSteeringAssembly(root, -0.46, cabFloorY + 0.72, cabFrontZ - 0.6, 0.58);
    addBoxTo(root, 0.06, 0.42, 0.06, this.trimMat, -0.46, cabFloorY + 0.48, cabFrontZ - 0.5, 0.55, 0, 0);
    addBoxTo(root, 0.3, 0.18, 0.05, this.screenMat, 0.02, cabFloorY + 0.74, cabFrontZ - 0.46); // radio / fleet tablet
    // Gear shifter stalk + boot
    addBoxTo(root, 0.14, 0.1, 0.14, this.trimMat, -0.02, cabFloorY + 0.26, cabZ + 0.08);
    addBoxTo(root, 0.04, 0.36, 0.04, this.chromeMat, -0.02, cabFloorY + 0.46, cabZ + 0.06, -0.18, 0, 0);
    addBoxTo(root, 0.06, 0.06, 0.06, this.batteryRedMat, -0.02, cabFloorY + 0.63, cabZ + 0.02);
    // Air-suspension driver & passenger seats with cushions, bolsters, headrests & armrests
    for (const sx of [-0.48, 0.48]) {
      addBoxTo(root, 0.46, 0.14, 0.44, this.seatMat, sx, cabFloorY + 0.34, cabZ - 0.12);
      addBoxTo(root, 0.32, 0.24, 0.32, this.trimMat, sx, cabFloorY + 0.18, cabZ - 0.12); // air pedestal
      addBoxTo(root, 0.44, 0.56, 0.14, this.seatMat, sx, cabFloorY + 0.66, cabZ - 0.3);
      addBoxTo(root, 0.28, 0.16, 0.1, this.interiorMat, sx, cabFloorY + 1.0, cabZ - 0.32);
      // Side bolster strips
      addBoxTo(root, 0.06, 0.42, 0.18, this.interiorMat, sx - 0.21, cabFloorY + 0.56, cabZ - 0.24);
      addBoxTo(root, 0.06, 0.42, 0.18, this.interiorMat, sx + 0.21, cabFloorY + 0.56, cabZ - 0.24);
    }
    if (isHeavy) {
      // Heavy-duty sleeper bunk mattress, pillow & blanket behind seats
      addBoxTo(root, cabW - 0.3, 0.14, 0.56, this.seatMat, 0, cabFloorY + 0.34, cabRearZ + 0.36);
      addBoxTo(root, cabW - 0.34, 0.07, 0.5, this.chromeMat, 0, cabFloorY + 0.44, cabRearZ + 0.36);
      addBoxTo(root, 0.44, 0.08, 0.28, this.boxCargoMat, -0.58, cabFloorY + 0.5, cabRearZ + 0.36);
      addBoxTo(root, 0.96, 0.06, 0.44, this.batteryRedMat, 0.32, cabFloorY + 0.49, cabRearZ + 0.36);
      // Twin chrome vertical exhaust stacks behind sleeper cab
      for (const ex of [-0.94, 0.94]) {
        addBoxTo(root, 0.1, 1.9, 0.1, this.chromeMat, ex, 1.85, cabRearZ - 0.12);
        addBoxTo(root, 0.12, 0.12, 0.18, this.chromeMat, ex, 2.8, cabRearZ - 0.18, -0.35, 0, 0);
      }
    }

    // Cab step ladders, twin vertical mirrors, wipers, diesel & air tanks, roof marker lights
    for (const sign of [-1, 1]) {
      addBoxTo(root, 0.18, 0.05, 0.54, this.chromeMat, sign * (halfCabW + 0.04), 0.64, cabZ + 0.1);
      addBoxTo(root, 0.14, 0.05, 0.48, this.chromeMat, sign * (halfCabW + 0.02), 0.46, cabZ + 0.1);
      addBoxTo(root, 0.04, 0.46, 0.04, this.chromeMat, sign * (halfCabW + 0.14), 1.62, cabFrontZ - 0.18);
      addBoxTo(root, 0.12, 0.32, 0.08, this.trimMat, sign * (halfCabW + 0.18), 1.62, cabFrontZ - 0.16);
      addBoxTo(root, 0.64, 0.03, 0.03, this.trimMat, sign * 0.44, beltY + 0.1, cabFrontZ + 0.03, 0, 0, 0.22);
    }
    addBoxTo(root, 0.36, 0.34, 0.94, this.chromeMat, 0.94, 0.54, -0.14); // Diesel tank
    addBoxTo(root, 0.22, 0.22, 0.72, this.batteryRedMat, -0.92, 0.54, -0.14); // Air pressure tank
    for (const lx of [-0.72, 0, 0.72]) {
      addBoxTo(root, 0.14, 0.06, 0.1, this.headlightMat, lx, roofY + 0.16, cabFrontZ - 0.1);
    }

    // Articulated Truck Cab Doors (solid lower + inner trim card + window frame + handle)
    const makeTruckDoor = (isLeft: boolean) => {
      const sign = isLeft ? 1 : -1;
      const pivot = new THREE.Group();
      pivot.position.set(sign * (halfCabW - 0.02), cabFloorY, doorFrontZ);
      addBoxTo(pivot, 0.08, lowerH, doorLen, paintMat, 0, lowerH / 2, -doorLen / 2);
      addBoxTo(pivot, 0.03, lowerH - 0.12, doorLen - 0.14, this.interiorMat, -sign * 0.04, lowerH / 2, -doorLen / 2); // inner door card
      addBoxTo(pivot, 0.04, winH - 0.08, doorLen - 0.12, this.glassMat, 0, lowerH + winH / 2, -doorLen / 2);
      addBoxTo(pivot, 0.08, winH, 0.07, paintMat, 0, lowerH + winH / 2, -0.035);
      addBoxTo(pivot, 0.08, winH, 0.07, paintMat, 0, lowerH + winH / 2, -doorLen + 0.035);
      addBoxTo(pivot, 0.08, 0.07, doorLen, paintMat, 0, lowerH + winH - 0.035, -doorLen / 2);
      addBoxTo(pivot, 0.05, 0.06, 0.16, this.chromeMat, sign * 0.055, lowerH * 0.68, -doorLen + 0.18);
      root.add(pivot);
      return pivot;
    };
    rig.leftDoorPivot = makeTruckDoor(true);
    rig.rightDoorPivot = makeTruckDoor(false);
    rig.hasDoors = true;
    rig.cockpitViewOffset.set(-0.46, cabFloorY + 0.9, cabZ - 0.04);

    addBoxTo(root, 2.2, 0.3, 0.32, this.trimMat, 0, 0.62, scaleLen / 2 - 0.04, 0, 0, dentTilt);
    addBoxTo(root, 0.36, 0.22, 0.08, this.headlightMat, 0.78, 1.02, scaleLen / 2 - 0.04);
    addBoxTo(root, 0.36, 0.22, 0.08, this.headlightMat, -0.78, 1.02, scaleLen / 2 - 0.04);

    if (isBox) {
      // HOLLOW cargo box (floor, roof, front wall, left & right walls — visible cargo crates inside!)
      const boxZ = -0.76;
      const boxW = 2.24;
      const boxH = 2.04;
      const boxL = 3.24;
      const boxFloorY = 0.92;
      addBoxTo(root, boxW, 0.12, boxL, this.trimMat, 0, boxFloorY, boxZ);
      addBoxTo(root, boxW, 0.12, boxL, this.boxCargoMat, 0, boxFloorY + boxH, boxZ);
      addBoxTo(root, boxW, boxH, 0.1, this.boxCargoMat, 0, boxFloorY + boxH / 2, boxZ + boxL / 2 - 0.05);
      addBoxTo(root, 0.1, boxH, boxL, this.boxCargoMat, boxW / 2 - 0.05, boxFloorY + boxH / 2, boxZ);
      addBoxTo(root, 0.1, boxH, boxL, this.boxCargoMat, -(boxW / 2 - 0.05), boxFloorY + boxH / 2, boxZ);
      addBoxTo(root, boxW + 0.04, 0.14, boxL + 0.02, paintMat, 0, boxFloorY + boxH * 0.5, boxZ);
      // Sample cargo crates inside box
      addBoxTo(root, 0.78, 0.62, 0.78, this.dumpCargoMat, -0.45, boxFloorY + 0.37, boxZ - 0.25);
      addBoxTo(root, 0.72, 0.78, 0.84, this.seatMat, 0.45, boxFloorY + 0.45, boxZ + 0.35);
      // Articulated rear cargo hatch shutter (lifts upward)
      const boxDoorPivot = new THREE.Group();
      boxDoorPivot.position.set(0, boxFloorY + boxH - 0.06, boxZ - boxL / 2);
      addBoxTo(boxDoorPivot, boxW - 0.12, boxH - 0.12, 0.08, this.boxCargoMat, 0, -(boxH - 0.12) / 2, 0);
      addBoxTo(boxDoorPivot, 1.6, 0.07, 0.06, this.chromeMat, 0, -(boxH - 0.24), -0.06);
      root.add(boxDoorPivot);
      rig.trunkPivot = boxDoorPivot;
      rig.hasTrunk = true;
      rig.trunkIsTailgate = false;
    } else if (isDump) {
      addBoxTo(root, 2.24, 1.18, 3.55, this.dumpCargoMat, 0, 1.48, -0.85, -0.05, 0, 0);
      addBoxTo(root, 2.05, 0.25, 3.35, this.trimMat, 0, 1.98, -0.85, -0.05, 0, 0);
      // Side structural ribs & hydraulic lift cylinder
      for (const rz of [-2.1, -1.25, -0.4, 0.4]) {
        addBoxTo(root, 2.32, 0.92, 0.1, this.dumpCargoMat, 0, 1.48, rz, -0.05, 0, 0);
      }
      addBoxTo(root, 0.18, 0.92, 0.18, this.chromeMat, 0, 1.12, 0.48, -0.25, 0, 0);
    } else if (isHeavy) {
      // Catwalk deck, tandem mudguards & fifth-wheel tractor coupling plate
      addBoxTo(root, 2.04, 0.16, 3.45, this.trimMat, 0, 0.9, -1.02);
      addBoxTo(root, 1.6, 0.05, 0.85, this.chromeMat, 0, 1.0, 0.22); // catwalk
      addBoxTo(root, 0.92, 0.18, 0.92, this.engineBlockMat, 0, 1.08, -1.8); // fifth-wheel base
      addBoxTo(root, 0.78, 0.08, 0.78, this.chromeMat, 0, 1.18, -1.8); // coupling plate
      addBoxTo(root, 0.26, 0.14, 2.2, this.trimMat, 1.04, 1.04, -1.6); // rear fender L
      addBoxTo(root, 0.26, 0.14, 2.2, this.trimMat, -1.04, 1.04, -1.6); // rear fender R
      addBoxTo(root, 2.12, 0.52, 0.88, paintMat, 0, roofY + 0.36, cabZ - 0.32, -0.25, 0, 0); // aero wind deflector
    } else {
      addBoxTo(root, 2.14, 0.12, 3.2, this.trimMat, 0, 0.9, -0.78); // open cargo bed floor
      addBoxTo(root, 0.1, 0.5, 3.2, paintMat, 1.02, 1.18, -0.78);
      addBoxTo(root, 0.1, 0.5, 3.2, paintMat, -1.02, 1.18, -0.78);
      addBoxTo(root, 2.14, 0.5, 0.1, paintMat, 0, 1.18, 0.78);
      // Drop-down pickup/light-truck tailgate
      const tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0.92, -scaleLen / 2 + 0.26);
      addBoxTo(tailPivot, 2.1, 0.5, 0.1, paintMat, 0, 0.25, 0);
      root.add(tailPivot);
      rig.trunkPivot = tailPivot;
      rig.hasTrunk = true;
      rig.trunkIsTailgate = true;
    }

    addBoxTo(root, 0.32, 0.18, 0.08, this.taillightMat, 0.78, 0.74, -scaleLen / 2);
    addBoxTo(root, 0.32, 0.18, 0.08, this.taillightMat, -0.78, 0.74, -scaleLen / 2);

    addWheel(1.04, 0.48, scaleLen / 2 - 0.9, 0.48, 0.3);
    addWheel(-1.04, 0.48, scaleLen / 2 - 0.9, 0.48, 0.3);
    addWheel(1.04, 0.48, -scaleLen / 2 + 1.15, 0.48, 0.36);
    addWheel(-1.04, 0.48, -scaleLen / 2 + 1.15, 0.48, 0.36);
    if (isDump || isHeavy) {
      addWheel(1.04, 0.48, -scaleLen / 2 + 2.15, 0.48, 0.36);
      addWheel(-1.04, 0.48, -scaleLen / 2 + 2.15, 0.48, 0.36);
    }

    return {
      engine: new THREE.Vector3(0, 1.15, scaleLen / 2 - 0.15),
      transmission: new THREE.Vector3(0, 0.58, scaleLen / 2 - 1.4),
      brakes: new THREE.Vector3(-1.06, 0.48, scaleLen / 2 - 0.9),
      tires: new THREE.Vector3(1.1, 0.5, scaleLen / 2 - 0.9),
      chassis: new THREE.Vector3(1.05, 0.68, -0.35),
      hydraulic: new THREE.Vector3(0, 1.1, -0.6),
      body: new THREE.Vector3(-1.15, 1.35, -0.8),
      paint: new THREE.Vector3(0, 2.45, scaleLen / 2 - 0.85),
      clean: new THREE.Vector3(1.05, 1.6, -1.6),
    };
  }

  disposeShared(): void {
    for (const g of this.sharedRegistry.geometries) g.dispose();
    for (const m of this.sharedRegistry.materials) m.dispose();
  }
}
