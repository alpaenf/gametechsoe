import * as THREE from 'three';
import { TouchOrbitCamera } from '@/camera/TouchOrbitCamera';
import type { ComponentKey, QualityPreset, Vehicle } from '@/core/Types';
import { disposeObject3D } from './DisposalUtils';
import {
  buildGarageAndShowroomEnvironments,
  SHOWROOM_EXTRA_SPOTS,
} from './EnvironmentBuilder';
import { HotspotProjector } from './HotspotProjector';
import {
  VehicleMeshFactory,
  type VehicleHotspotMap,
} from './VehicleMeshFactory';

export type SceneEnvironmentMode = 'workshop' | 'showroom';

export interface SceneMemoryStats {
  geometries: number;
  textures: number;
  triangles: number;
}

/**
 * Coordinates the Three.js renderer, lighting, environments, active vehicles,
 * touch camera, and memory-safe disposal for mobile-first performance.
 */
export class SceneManager {
  private readonly container: HTMLElement;
  private readonly scene: THREE.Scene;
  private readonly renderer: THREE.WebGLRenderer;
  readonly cameraRig: TouchOrbitCamera;
  private readonly meshFactory = new VehicleMeshFactory();
  private readonly hotspotProjector: HotspotProjector;

  private readonly workshopEnv: THREE.Group;
  private readonly showroomEnv: THREE.Group;
  private readonly vehicleGroup = new THREE.Group();
  private readonly extraShowroomGroup = new THREE.Group();

  private envMode: SceneEnvironmentMode = 'showroom';
  private quality: QualityPreset = 'medium';
  private activeVehicleMesh: THREE.Group | null = null;
  private activeVehicle: Vehicle | null = null;
  private selectedComponent: ComponentKey | null = null;
  private showHotspots = false;
  private onSelectHotspot: ((key: ComponentKey) => void) | null = null;

  private readonly clock = new THREE.Clock();
  private rafId: number | null = null;
  private paused = false;
  private viewportW = 1;
  private viewportH = 1;
  private viewOffsetRatio = 0;

  private readonly resizeObserver: ResizeObserver;
  private readonly onVisibilityBound: () => void;
  private readonly onContextLostBound: (e: Event) => void;

  constructor(container: HTMLElement, hotspotsLayer: HTMLElement) {
    this.container = container;
    this.hotspotProjector = new HotspotProjector(hotspotsLayer);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0b1120);
    this.scene.fog = new THREE.FogExp2(0x0b1120, 0.024);

    this.viewportW = container.clientWidth || window.innerWidth;
    this.viewportH = container.clientHeight || window.innerHeight;

    const camera = new THREE.PerspectiveCamera(
      45,
      this.viewportW / Math.max(1, this.viewportH),
      0.1,
      100,
    );

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(this.viewportW, this.viewportH);
    container.appendChild(this.renderer.domElement);

    this.cameraRig = new TouchOrbitCamera(camera, this.renderer.domElement);

    this.setupLights();
    const envs = buildGarageAndShowroomEnvironments();
    this.workshopEnv = envs.workshopGroup;
    this.showroomEnv = envs.showroomGroup;

    this.scene.add(this.workshopEnv);
    this.scene.add(this.showroomEnv);
    this.scene.add(this.vehicleGroup);
    this.scene.add(this.extraShowroomGroup);

    this.setQuality('medium');
    this.setEnvironment('showroom');

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.container);

    this.onVisibilityBound = () => {
      if (document.hidden) {
        this.pause();
      } else {
        this.resume();
      }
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
  }

  private setupLights(): void {
    const hemi = new THREE.HemisphereLight(0xffffff, 0x334155, 1.1);
    this.scene.add(hemi);

    const spot = new THREE.PointLight(0xfff7ed, 1.25, 24);
    spot.position.set(0, 5.2, 2.2);
    this.scene.add(spot);

    const dir = new THREE.DirectionalLight(0xfffbeb, 1.35);
    dir.position.set(7, 12, 8);
    dir.castShadow = true;
    dir.shadow.mapSize.set(1024, 1024);
    dir.shadow.camera.near = 1;
    dir.shadow.camera.far = 35;
    dir.shadow.camera.left = -10;
    dir.shadow.camera.right = 10;
    dir.shadow.camera.top = 10;
    dir.shadow.camera.bottom = -10;
    this.scene.add(dir);

    const rim = new THREE.DirectionalLight(0x60a5fa, 0.45);
    rim.position.set(-8, 6, -7);
    this.scene.add(rim);
  }

  setQuality(preset: QualityPreset): void {
    this.quality = preset;
    const dpr = window.devicePixelRatio || 1;
    if (preset === 'low') {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
    } else if (preset === 'medium') {
      this.renderer.setPixelRatio(Math.min(dpr, 1.5));
      this.renderer.shadowMap.enabled = false;
    } else {
      this.renderer.setPixelRatio(Math.min(dpr, 2));
      this.renderer.shadowMap.enabled = true;
    }
    this.renderer.shadowMap.needsUpdate = true;
  }

  setEnvironment(mode: SceneEnvironmentMode): void {
    this.envMode = mode;
    this.workshopEnv.visible = mode === 'workshop';
    this.showroomEnv.visible = mode === 'showroom';
    this.extraShowroomGroup.visible = mode === 'showroom';

    const bgHex = mode === 'workshop' ? 0x131b2c : 0x0b1120;
    (this.scene.background as THREE.Color).setHex(bgHex);
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.setHex(bgHex);
    }
    this.cameraRig.markDirty();
  }

  private clearGroupWithDisposal(group: THREE.Group): void {
    while (group.children.length > 0) {
      const child = group.children[0];
      if (!child) break;
      group.remove(child);
      disposeObject3D(child, this.meshFactory.sharedRegistry);
    }
  }

  displayVehicle(primary: Vehicle | null, extraVehicles: Vehicle[] = []): void {
    this.clearGroupWithDisposal(this.vehicleGroup);
    this.clearGroupWithDisposal(this.extraShowroomGroup);
    this.activeVehicleMesh = null;
    this.activeVehicle = primary;

    const realShadows = this.quality === 'high';

    if (primary) {
      const mesh = this.meshFactory.create(primary, realShadows);
      mesh.position.y = this.envMode === 'showroom' ? 0.16 : 0.05;
      mesh.updateMatrixWorld(true);
      this.vehicleGroup.add(mesh);
      this.activeVehicleMesh = mesh;
    }

    if (this.envMode === 'showroom' && extraVehicles.length > 0) {
      const count = Math.min(extraVehicles.length, SHOWROOM_EXTRA_SPOTS.length);
      for (let i = 0; i < count; i++) {
        const v = extraVehicles[i];
        const spot = SHOWROOM_EXTRA_SPOTS[i];
        if (!v || !spot) continue;
        const em = this.meshFactory.create(v, false);
        em.position.set(spot.x, 0, spot.z);
        em.rotation.y = spot.ry;
        this.extraShowroomGroup.add(em);
      }
    }

    this.cameraRig.markDirty();
    this.syncHotspots(true);
  }

  setHotspotsConfig(
    visible: boolean,
    selectedComp: ComponentKey | null,
    onSelect: (key: ComponentKey) => void,
  ): void {
    this.showHotspots = visible;
    this.selectedComponent = selectedComp;
    this.onSelectHotspot = onSelect;
    this.syncHotspots(true);
  }

  focusComponent(compKey: ComponentKey): void {
    if (!this.activeVehicleMesh) return;
    const hotspots = this.activeVehicleMesh.userData.hotspots as
      | VehicleHotspotMap
      | undefined;
    const pt = hotspots?.[compKey];
    if (!pt) return;
    this.cameraRig.focusComponent(pt, compKey);
  }

  private syncHotspots(force = false): void {
    this.hotspotProjector.sync(
      this.showHotspots,
      this.activeVehicle,
      this.activeVehicleMesh,
      this.cameraRig.camera,
      this.viewportW,
      this.viewportH,
      this.selectedComponent,
      (key) => this.onSelectHotspot?.(key),
      force,
    );
  }

  setViewOffsetRatio(ratio: number): void {
    this.viewOffsetRatio = ratio;
    this.applyCameraProjection();
    this.cameraRig.markDirty();
    this.syncHotspots(true);
  }

  private applyCameraProjection(): void {
    const w = Math.max(1, this.viewportW);
    const h = Math.max(1, this.viewportH);
    this.cameraRig.camera.aspect = w / h;

    // Shift frustum horizontally when left panel occupies space on 16:9 landscape
    if (Math.abs(this.viewOffsetRatio) > 0.001 && w > h) {
      const shiftX = -Math.round(w * this.viewOffsetRatio);
      this.cameraRig.camera.setViewOffset(w, h, shiftX, 0, w, h);
    } else {
      this.cameraRig.camera.clearViewOffset();
    }
    this.cameraRig.camera.updateProjectionMatrix();
  }

  resize(): void {
    this.viewportW = this.container.clientWidth || window.innerWidth;
    this.viewportH = this.container.clientHeight || window.innerHeight;
    this.applyCameraProjection();
    this.renderer.setSize(this.viewportW, this.viewportH);
    this.cameraRig.markDirty();
    this.syncHotspots(true);
  }

  start(): void {
    if (this.rafId !== null) return;
    this.paused = false;
    this.clock.getDelta();

    const tick = () => {
      if (this.paused) return;
      this.rafId = requestAnimationFrame(tick);

      const dt = Math.min(this.clock.getDelta(), 0.05);
      const moved = this.cameraRig.step(dt);

      if (this.activeVehicleMesh) {
        const smoke = this.activeVehicleMesh.getObjectByName('engine_smoke');
        if (smoke) {
          const t = this.clock.elapsedTime;
          smoke.children.forEach((p) => {
            const phase = Number(p.userData.phase) || 0;
            p.position.y += Math.sin(t * 2.5 + phase) * 0.0025;
            p.rotation.y += dt * 0.8;
          });
        }
      }

      if (moved) {
        this.syncHotspots(true);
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

  getMemoryStats(): SceneMemoryStats {
    return {
      geometries: this.renderer.info.memory.geometries,
      textures: this.renderer.info.memory.textures,
      triangles: this.renderer.info.render.triangles,
    };
  }

  dispose(): void {
    this.pause();
    this.resizeObserver.disconnect();
    document.removeEventListener('visibilitychange', this.onVisibilityBound);
    this.renderer.domElement.removeEventListener(
      'webglcontextlost',
      this.onContextLostBound,
    );
    this.clearGroupWithDisposal(this.vehicleGroup);
    this.clearGroupWithDisposal(this.extraShowroomGroup);
    disposeObject3D(this.workshopEnv);
    disposeObject3D(this.showroomEnv);
    this.meshFactory.disposeShared();
    this.cameraRig.dispose();
    this.hotspotProjector.clear();
    this.renderer.dispose();
  }
}
