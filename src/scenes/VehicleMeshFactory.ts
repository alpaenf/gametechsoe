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
    const length = isMini ? 5.1 : isSleeper ? 6.4 : isTour ? 6.0 : 5.7;
    const height = isMini ? 1.95 : isSleeper ? 2.55 : 2.28;
    const width = isMini ? 1.98 : 2.26;
    const halfW = width / 2;

    // Chassis + lower skirt + hollow upper glass band + roof
    addBoxTo(root, width - 0.14, 0.34, length - 0.1, this.trimMat, 0, 0.52, 0);
    addBoxTo(root, width, 0.12, length, this.interiorMat, 0, 0.68, 0);
    const lowerWallH = height * 0.44;
    addBoxTo(root, width, lowerWallH, length, paintMat, 0, 0.72 + lowerWallH / 2, 0, 0, 0, dentTilt * 0.3);
    addBoxTo(root, width, 0.26, length, paintMat, 0, 0.68 + height - 0.13, 0);

    // Corner & side window pillars + transparent panoramic windshield & side windows
    const glassBandH = height - lowerWallH - 0.26;
    const glassY = 0.72 + lowerWallH + glassBandH / 2;
    for (const px of [-halfW + 0.08, halfW - 0.08]) {
      addBoxTo(root, 0.14, glassBandH, 0.16, paintMat, px, glassY, length / 2 - 0.08);
      addBoxTo(root, 0.14, glassBandH, 0.2, paintMat, px, glassY, -length / 2 + 0.1);
      addBoxTo(root, 0.12, glassBandH, 0.12, paintMat, px, glassY, 0);
    }
    addBoxTo(root, width - 0.2, glassBandH, 0.06, this.glassMat, 0, glassY, length / 2 - 0.02);
    addBoxTo(root, width - 0.2, glassBandH, 0.06, this.glassMat, 0, glassY, -length / 2 + 0.02);
    addBoxTo(root, 0.05, glassBandH, length - 0.4, this.glassMat, halfW - 0.03, glassY, 0);
    addBoxTo(root, 0.05, glassBandH, length - 0.4, this.glassMat, -(halfW - 0.03), glassY, 0);

    // Interior Driver Cockpit + Live Speedometer + Steer Wheel + Luggage Racks + Ceiling Strip
    addBoxTo(root, width - 0.35, 0.36, 0.45, this.interiorMat, 0, 1.15, length / 2 - 0.4);
    rig.speedNeedlePivot = this.buildSpeedometerCluster(root, -0.48, 1.5, length / 2 - 0.54, 1.35);
    rig.steerWheelPivot = this.buildSteeringAssembly(root, -0.48, 1.44, length / 2 - 0.68, 0.65);
    addBoxTo(root, 0.26, 0.16, 0.05, this.screenMat, 0.02, 1.46, length / 2 - 0.54);
    addBoxTo(root, 0.08, 0.88, 0.5, this.trimMat, -0.12, 1.35, length / 2 - 1.15); // driver divider
    addBoxTo(root, 0.1, 0.42, length - 1.6, this.chromeMat, halfW - 0.2, 0.65 + height - 0.48, -0.2);
    addBoxTo(root, 0.1, 0.42, length - 1.6, this.chromeMat, -(halfW - 0.2), 0.65 + height - 0.48, -0.2);
    addBoxTo(root, 0.18, 0.06, length - 1.4, this.gaugeMat, 0, 0.65 + height - 0.3, -0.2);
    for (let rz = length / 2 - 1.35; rz >= -length / 2 + 0.85; rz -= 0.95) {
      for (const sx of [-0.48, 0.48]) {
        addBoxTo(root, 0.56, 0.54, 0.42, this.seatMat, sx, 1.12, rz);
        addBoxTo(root, 0.38, 0.16, 0.12, this.interiorMat, sx, 1.44, rz - 0.15); // Seat headrest
      }
      addBoxTo(root, 0.03, height - 0.55, 0.03, this.chromeMat, 0.16, 0.68 + (height - 0.55) / 2, rz); // Overhead handrail stanchions
    }
    // Lower luggage compartment doors, front LED route display & wipers
    for (const lz of [-0.9, 0.55]) {
      addBoxTo(root, 0.04, lowerWallH * 0.62, 1.2, this.trimMat, halfW + 0.01, 0.72 + lowerWallH * 0.4, lz);
      addBoxTo(root, 0.04, lowerWallH * 0.62, 1.2, this.trimMat, -(halfW + 0.01), 0.72 + lowerWallH * 0.4, lz);
    }
    addBoxTo(root, 1.1, 0.18, 0.05, this.screenMat, 0, 0.68 + height - 0.16, length / 2 + 0.01); // Route marquee
    addBoxTo(root, 0.68, 0.03, 0.03, this.trimMat, -0.45, 0.72 + lowerWallH + 0.12, length / 2 + 0.03, 0, 0, 0.25); // Wiper L
    addBoxTo(root, 0.68, 0.03, 0.03, this.trimMat, 0.45, 0.72 + lowerWallH + 0.12, length / 2 + 0.03, 0, 0, 0.25); // Wiper R
    // Twin bus long-arm side mirrors
    addBoxTo(root, 0.16, 0.26, 0.1, this.trimMat, halfW + 0.14, 0.72 + lowerWallH + 0.25, length / 2 + 0.14);
    addBoxTo(root, 0.16, 0.26, 0.1, this.trimMat, -(halfW + 0.14), 0.72 + lowerWallH + 0.25, length / 2 + 0.14);

    // Articulated Front Passenger Door (+X side)
    const busDoorPivot = new THREE.Group();
    busDoorPivot.position.set(halfW - 0.02, 0.72, length / 2 - 0.5);
    addBoxTo(busDoorPivot, 0.08, lowerWallH + glassBandH, 0.76, paintMat, 0, (lowerWallH + glassBandH) / 2, -0.38);
    addBoxTo(busDoorPivot, 0.1, glassBandH, 0.56, this.glassMat, 0, lowerWallH + glassBandH / 2, -0.38);
    root.add(busDoorPivot);
    rig.leftDoorPivot = busDoorPivot;
    rig.hasDoors = true;
    rig.cockpitViewOffset.set(-0.48, 1.62, length / 2 - 1.04);

    // Roof AC pods & rear engine hatch
    addBoxTo(root, 1.1, 0.22, 1.35, this.chromeMat, 0, 0.76 + height, 0.6);
    if (!isMini) {
      addBoxTo(root, 1.1, 0.22, 1.35, this.chromeMat, 0, 0.76 + height, -1.1);
    }
    addBoxTo(root, width + 0.06, 0.28, 0.26, this.trimMat, 0, 0.56, length / 2 + 0.02, 0, 0, dentTilt);
    addBoxTo(root, 0.36, 0.2, 0.08, this.headlightMat, width / 2 - 0.34, 0.82, length / 2 + 0.03);
    addBoxTo(root, 0.36, 0.2, 0.08, this.headlightMat, -(width / 2 - 0.34), 0.82, length / 2 + 0.03);
    addBoxTo(root, 0.34, 0.2, 0.08, this.taillightMat, width / 2 - 0.34, 0.88, -length / 2 - 0.03);
    addBoxTo(root, 0.34, 0.2, 0.08, this.taillightMat, -(width / 2 - 0.34), 0.88, -length / 2 - 0.03);

    const wRadius = isMini ? 0.4 : 0.48;
    const wx = width / 2 - 0.04;
    addWheel(wx, wRadius, length / 2 - 1.05, wRadius, 0.28);
    addWheel(-wx, wRadius, length / 2 - 1.05, wRadius, 0.28);
    addWheel(wx, wRadius, -length / 2 + 1.25, wRadius, 0.32);
    addWheel(-wx, wRadius, -length / 2 + 1.25, wRadius, 0.32);

    return {
      engine: new THREE.Vector3(0, 1.05, -length / 2 - 0.1),
      transmission: new THREE.Vector3(0, 0.55, -length / 2 + 0.9),
      brakes: new THREE.Vector3(-wx - 0.08, wRadius, length / 2 - 1.05),
      tires: new THREE.Vector3(wx + 0.08, wRadius, length / 2 - 1.05),
      interior: new THREE.Vector3(0, 0.65 + height * 0.55, 0.2),
      electrical: new THREE.Vector3(0, 0.82 + height, 0.5),
      body: new THREE.Vector3(-wx - 0.08, 1.45, -0.3),
      paint: new THREE.Vector3(0, 0.72 + height, -0.2),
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
    const scaleLen = isHeavy ? 6.0 : isDump ? 5.6 : 5.2;
    const cabZ = scaleLen / 2 - 0.88;
    const cabH = isHeavy ? 1.85 : 1.55;

    addBoxTo(root, 2.05, 0.34, scaleLen, this.trimMat, 0, 0.66, 0);
    // Hollow Cab (lower shell + roof + front/rear pillars + see-through windows + seats & steering wheel)
    addBoxTo(root, 2.14, cabH * 0.48, 1.65, paintMat, 0, 0.82 + cabH * 0.24, cabZ);
    addBoxTo(root, 2.14, 0.16, 1.65, paintMat, 0, 0.82 + cabH - 0.08, cabZ);
    addBoxTo(root, 2.12, cabH * 0.46, 0.18, paintMat, 0, 0.82 + cabH * 0.7, cabZ - 0.74);
    for (const px of [-1.0, 1.0]) {
      addBoxTo(root, 0.14, cabH * 0.48, 0.16, paintMat, px, 0.82 + cabH * 0.7, cabZ + 0.74);
    }
    const trWinY = 0.82 + cabH * 0.7;
    addBoxTo(root, 1.9, cabH * 0.44, 0.06, this.glassMat, 0, trWinY, cabZ + 0.76);
    addBoxTo(root, 0.05, cabH * 0.44, 1.25, this.glassMat, 1.05, trWinY, cabZ);
    addBoxTo(root, 0.05, cabH * 0.44, 1.25, this.glassMat, -1.05, trWinY, cabZ);
    // Interior cab seats + dash + live speedometer + steer wheel + CB/screen + heavy sleeper bunk
    addBoxTo(root, 1.85, 0.32, 0.36, this.interiorMat, 0, 1.3, cabZ + 0.5);
    rig.speedNeedlePivot = this.buildSpeedometerCluster(root, -0.44, 1.62, cabZ + 0.34, 1.3);
    rig.steerWheelPivot = this.buildSteeringAssembly(root, -0.44, 1.54, cabZ + 0.2, 0.58);
    addBoxTo(root, 0.28, 0.18, 0.05, this.screenMat, 0, 1.58, cabZ + 0.34);
    addBoxTo(root, 0.05, 0.24, 0.05, this.chromeMat, 0, 1.22, cabZ + 0.02, -0.15, 0, 0);
    for (const sx of [-0.44, 0.44]) {
      addBoxTo(root, 0.46, 0.58, 0.42, this.seatMat, sx, 1.28, cabZ - 0.22);
      addBoxTo(root, 0.26, 0.16, 0.1, this.interiorMat, sx, 1.62, cabZ - 0.34); // Truck seat headrest
    }
    if (isHeavy) {
      addBoxTo(root, 1.78, 0.22, 0.52, this.seatMat, 0, 1.28, cabZ - 0.6);
    }
    // Cab step ladders, twin vertical mirrors, diesel fuel tanks, air tanks & roof marker lights
    addBoxTo(root, 0.16, 0.05, 0.52, this.chromeMat, 1.09, 0.68, cabZ + 0.1);
    addBoxTo(root, 0.16, 0.05, 0.52, this.chromeMat, -1.09, 0.68, cabZ + 0.1);
    for (const mx of [-1.18, 1.18]) {
      addBoxTo(root, 0.06, 0.44, 0.06, this.chromeMat, mx, 1.55, cabZ + 0.58);
      addBoxTo(root, 0.12, 0.3, 0.08, this.trimMat, mx, 1.56, cabZ + 0.6);
    }
    addBoxTo(root, 0.34, 0.32, 0.88, this.chromeMat, 0.94, 0.56, -0.1); // Diesel tank
    addBoxTo(root, 0.22, 0.22, 0.68, this.batteryRedMat, -0.92, 0.56, -0.1); // Air pressure tank
    for (const lx of [-0.72, 0, 0.72]) {
      addBoxTo(root, 0.14, 0.06, 0.1, this.headlightMat, lx, 0.86 + cabH, cabZ + 0.72);
    }

    // Articulated Truck Cab Doors
    const makeTruckDoor = (isLeft: boolean) => {
      const sign = isLeft ? 1 : -1;
      const pivot = new THREE.Group();
      pivot.position.set(sign * 1.06, 0.88, cabZ + 0.62);
      addBoxTo(pivot, 0.08, cabH * 0.45, 0.95, paintMat, 0, cabH * 0.22, -0.47);
      addBoxTo(pivot, 0.04, cabH * 0.42, 0.85, this.glassMat, 0, cabH * 0.66, -0.47);
      addBoxTo(pivot, 0.05, 0.06, 0.16, this.chromeMat, sign * 0.05, cabH * 0.34, -0.78);
      root.add(pivot);
      return pivot;
    };
    rig.leftDoorPivot = makeTruckDoor(true);
    rig.rightDoorPivot = makeTruckDoor(false);
    rig.hasDoors = true;
    rig.cockpitViewOffset.set(-0.44, 1.74, cabZ - 0.14);

    addBoxTo(root, 2.18, 0.3, 0.32, this.trimMat, 0, 0.62, scaleLen / 2 - 0.04, 0, 0, dentTilt);
    addBoxTo(root, 0.36, 0.22, 0.08, this.headlightMat, 0.76, 1.02, scaleLen / 2 - 0.04);
    addBoxTo(root, 0.36, 0.22, 0.08, this.headlightMat, -0.76, 1.02, scaleLen / 2 - 0.04);

    if (isBox) {
      addBoxTo(root, 2.24, 2.05, 3.25, this.boxCargoMat, 0, 1.88, -0.72);
      addBoxTo(root, 2.28, 0.16, 3.3, paintMat, 0, 1.88, -0.72);
      // Articulated rear cargo hatch shutter (lifts upward)
      const boxDoorPivot = new THREE.Group();
      boxDoorPivot.position.set(0, 2.84, -2.36);
      addBoxTo(boxDoorPivot, 2.16, 1.92, 0.1, this.boxCargoMat, 0, -0.96, 0);
      addBoxTo(boxDoorPivot, 1.6, 0.07, 0.06, this.chromeMat, 0, -1.8, -0.06);
      root.add(boxDoorPivot);
      rig.trunkPivot = boxDoorPivot;
      rig.hasTrunk = true;
      rig.trunkIsTailgate = false;
    } else if (isDump) {
      addBoxTo(root, 2.24, 1.18, 3.55, this.dumpCargoMat, 0, 1.48, -0.85, -0.05, 0, 0);
      addBoxTo(root, 2.05, 0.25, 3.35, this.trimMat, 0, 1.98, -0.85, -0.05, 0, 0);
    } else if (isHeavy) {
      addBoxTo(root, 2.0, 0.24, 3.4, this.trimMat, 0, 0.95, -1.0);
      addBoxTo(root, 0.9, 0.35, 0.9, this.chromeMat, 0, 1.12, -1.75);
      addBoxTo(root, 2.1, 0.5, 0.85, paintMat, 0, 2.6, cabZ - 0.35, -0.25, 0, 0);
    } else {
      addBoxTo(root, 2.14, 0.55, 3.2, paintMat, 0, 1.12, -0.75);
      addBoxTo(root, 1.98, 0.16, 3.08, this.trimMat, 0, 1.25, -0.75);
      // Drop-down pickup/light-truck tailgate
      const tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0.88, -scaleLen / 2 + 0.14);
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
