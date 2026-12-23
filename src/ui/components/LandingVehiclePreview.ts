import * as THREE from 'three';
import {
  createPreviewVehicle,
  type PreviewVehicleSpec,
} from '@/data/previewVehicles';
import { disposeObject3D } from '@/scenes/DisposalUtils';
import {
  VehicleMeshFactory,
  type VehiclePartsRig,
} from '@/scenes/VehicleMeshFactory';

export interface VehiclePreviewState {
  canOpenParts: boolean;
  doorsOpen: boolean;
  lightsOn: boolean;
}

export interface LandingVehiclePreviewController {
  setVehicle: (spec: PreviewVehicleSpec, colorHex?: string) => VehiclePreviewState;
  setColor: (colorHex: string) => void;
  togglePartsOpen: () => boolean;
  toggleLights: () => boolean;
  dispose: () => void;
}

/**
 * Lightweight standalone Three.js turntable rendering the game's actual procedural
 * 3D vehicle meshes inside the landing page. Manages pointer drag rotation,
 * IntersectionObserver pause, ResizeObserver fit, and full WebGL cleanup.
 */
export function mountLandingVehiclePreview(
  container: HTMLElement,
  initialSpec: PreviewVehicleSpec,
  initialColor?: string,
  onStateChange?: (state: VehiclePreviewState) => void,
): LandingVehiclePreviewController | null {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'low-power',
    });
  } catch {
    return null;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.domElement.className = 'lp-preview-canvas';
  renderer.domElement.setAttribute('aria-hidden', 'true');
  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 16 / 10, 0.1, 80);

  // Clean showroom lighting: warm key, cool rim, neutral bounce
  const hemi = new THREE.HemisphereLight(0xf1f5f9, 0x1e293b, 1.35);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.85);
  keyLight.position.set(6, 9, 7);
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0x93c5fd, 0.85);
  fillLight.position.set(-6, 4, -5);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(0xfde68a, 0.45);
  rimLight.position.set(0, 3, -9);
  scene.add(rimLight);

  // Showroom turntable plinth
  const stageGroup = new THREE.Group();
  const pedestalGeo = new THREE.CylinderGeometry(1, 1.04, 0.1, 48);
  const pedestalMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.45,
    metalness: 0.35,
  });
  const pedestal = new THREE.Mesh(pedestalGeo, pedestalMat);
  pedestal.position.y = -0.05;
  stageGroup.add(pedestal);

  const ringGeo = new THREE.TorusGeometry(1.0, 0.012, 8, 64);
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xb45309,
    emissiveIntensity: 0.35,
    roughness: 0.35,
    metalness: 0.5,
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.004;
  stageGroup.add(ring);

  scene.add(stageGroup);

  const turntable = new THREE.Group();
  turntable.rotation.y = 0.62;
  scene.add(turntable);

  const meshFactory = new VehicleMeshFactory();
  let currentMesh: THREE.Group | null = null;
  let currentRig: VehiclePartsRig | null = null;
  let doorsOpen = false;
  let lightsOn = true;
  let disposed = false;
  let visible = true;
  let rafId = 0;
  let lastTime = performance.now();

  let targetYaw = 0.62;
  let currentYaw = 0.62;
  let isDragging = false;
  let lastPointerX = 0;
  let resumeAutoAt = 0;

  let camDistance = 7.2;
  let camHeight = 2.6;
  let camLookY = 0.9;

  const applyLightsState = () => {
    if (!currentRig) return;
    currentRig.lights.headlights.emissiveIntensity = lightsOn ? 1.85 : 0.08;
    currentRig.lights.brake.emissiveIntensity = lightsOn ? 0.95 : 0.08;
    currentRig.lights.leftSignal.emissiveIntensity = lightsOn ? 0.25 : 0.03;
    currentRig.lights.rightSignal.emissiveIntensity = lightsOn ? 0.25 : 0.03;
  };

  const canOpenCurrentParts = (): boolean =>
    Boolean(
      currentRig &&
        (currentRig.hasDoors || currentRig.hasHood || currentRig.hasTrunk),
    );

  const notifyState = () => {
    onStateChange?.({
      canOpenParts: canOpenCurrentParts(),
      doorsOpen,
      lightsOn,
    });
  };

  const resize = () => {
    if (disposed) return;
    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  };

  const frameCameraToMesh = (mesh: THREE.Group) => {
    mesh.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(mesh);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    // Recenter mesh horizontally and seat tires flush on y = 0 turntable
    mesh.position.x -= center.x;
    mesh.position.z -= center.z;
    mesh.position.y -= box.min.y;

    const maxHoriz = Math.max(size.x, size.z, 1.5);
    const radius = Math.max(maxHoriz * 0.54, 1.55);
    pedestal.scale.set(radius, 1, radius);
    ring.scale.set(radius * 0.99, radius * 0.99, 1);

    const sphere = new THREE.Sphere();
    box.getBoundingSphere(sphere);
    const aspect = Math.max(camera.aspect, 0.75);
    const fovRad = THREE.MathUtils.degToRad(camera.fov);
    const distV = sphere.radius / Math.sin(fovRad / 2);
    const horizFov = 2 * Math.atan(Math.tan(fovRad / 2) * aspect);
    const distH = sphere.radius / Math.sin(horizFov / 2);

    camDistance = Math.max(distV, distH) * 0.96;
    camLookY = Math.max(size.y * 0.44, 0.48);
    camHeight = camLookY + Math.max(size.y * 0.46, camDistance * 0.25);

    camera.position.set(0, camHeight, camDistance);
    camera.lookAt(0, camLookY, 0);
  };

  const setVehicle = (
    spec: PreviewVehicleSpec,
    colorHex?: string,
  ): VehiclePreviewState => {
    if (currentMesh) {
      turntable.remove(currentMesh);
      disposeObject3D(currentMesh, meshFactory.sharedRegistry);
      currentMesh = null;
      currentRig = null;
    }

    doorsOpen = false;
    const vehicle = createPreviewVehicle(spec, colorHex);
    const mesh = meshFactory.create(vehicle, false);
    turntable.add(mesh);
    currentMesh = mesh;
    currentRig = (mesh.userData.rig as VehiclePartsRig | undefined) ?? null;
    applyLightsState();

    // Ensure aspect matches actual container before auto-framing
    resize();
    frameCameraToMesh(mesh);

    // Subtle heroic starting turn whenever swapping models
    targetYaw = 0.62;
    resumeAutoAt = performance.now() + 900;

    const state: VehiclePreviewState = {
      canOpenParts: canOpenCurrentParts(),
      doorsOpen,
      lightsOn,
    };
    onStateChange?.(state);
    renderer.render(scene, camera);
    return state;
  };

  const setColor = (colorHex: string) => {
    if (!currentRig) return;
    currentRig.paintMat.color.set(colorHex);
    renderer.render(scene, camera);
  };

  const togglePartsOpen = (): boolean => {
    if (!canOpenCurrentParts()) return false;
    doorsOpen = !doorsOpen;
    notifyState();
    return doorsOpen;
  };

  const toggleLights = (): boolean => {
    lightsOn = !lightsOn;
    applyLightsState();
    notifyState();
    renderer.render(scene, camera);
    return lightsOn;
  };

  // Drag-to-rotate with vertical scroll pass-through on touch screens
  const onPointerDown = (e: PointerEvent) => {
    isDragging = true;
    lastPointerX = e.clientX;
    container.classList.add('is-dragging');
    try {
      container.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events without active pointer id
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!isDragging) return;
    const dx = e.clientX - lastPointerX;
    lastPointerX = e.clientX;
    targetYaw += dx * 0.011;
    resumeAutoAt = performance.now() + 2600;
  };

  const endDrag = () => {
    if (!isDragging) return;
    isDragging = false;
    container.classList.remove('is-dragging');
    resumeAutoAt = performance.now() + 2200;
  };

  container.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);

  const resizeObserver =
    typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(() => {
          resize();
          if (currentMesh) frameCameraToMesh(currentMesh);
          if (!disposed) renderer.render(scene, camera);
        })
      : null;
  resizeObserver?.observe(container);

  const intersectionObserver =
    typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(
          (entries) => {
            visible = entries.some((entry) => entry.isIntersecting);
            if (visible) {
              lastTime = performance.now();
            }
          },
          { threshold: 0.05 },
        )
      : null;
  intersectionObserver?.observe(container);

  const tick = (now: number) => {
    if (disposed) return;
    rafId = requestAnimationFrame(tick);
    if (!visible) return;

    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    if (!isDragging && now > resumeAutoAt) {
      targetYaw += dt * 0.42;
    }

    currentYaw += (targetYaw - currentYaw) * Math.min(1, dt * 8.5);
    turntable.rotation.y = currentYaw;

    // Smoothly articulate doors, hood, and trunk matching WorldSceneManager angles
    if (currentRig) {
      const target = doorsOpen ? 1 : 0;
      const lerpAmt = Math.min(1, dt * 5.2);
      currentRig.doorOpenLeft += (target - currentRig.doorOpenLeft) * lerpAmt;
      currentRig.doorOpenRight += (target - currentRig.doorOpenRight) * lerpAmt;
      currentRig.hoodOpen += (target - currentRig.hoodOpen) * lerpAmt;
      currentRig.trunkOpen += (target - currentRig.trunkOpen) * lerpAmt;

      if (currentRig.leftDoorPivot) {
        currentRig.leftDoorPivot.rotation.y = -currentRig.doorOpenLeft * 1.05;
      }
      if (currentRig.rightDoorPivot) {
        currentRig.rightDoorPivot.rotation.y = currentRig.doorOpenRight * 1.05;
      }
      if (currentRig.rearLeftDoorPivot) {
        currentRig.rearLeftDoorPivot.rotation.y = -currentRig.doorOpenLeft * 1.05;
      }
      if (currentRig.rearRightDoorPivot) {
        currentRig.rearRightDoorPivot.rotation.y = currentRig.doorOpenRight * 1.05;
      }
      if (currentRig.hoodPivot) {
        currentRig.hoodPivot.rotation.x = -currentRig.hoodOpen * 0.92;
      }
      if (currentRig.trunkPivot) {
        currentRig.trunkPivot.rotation.x = currentRig.trunkIsTailgate
          ? currentRig.trunkOpen * 1.45
          : -currentRig.trunkOpen * 1.15;
      }
    }

    renderer.render(scene, camera);
  };

  setVehicle(initialSpec, initialColor);
  rafId = requestAnimationFrame(tick);

  return {
    setVehicle,
    setColor,
    togglePartsOpen,
    toggleLights,
    dispose: () => {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      container.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', endDrag);
      window.removeEventListener('pointercancel', endDrag);
      container.classList.remove('is-dragging');

      if (currentMesh) {
        turntable.remove(currentMesh);
        disposeObject3D(currentMesh, meshFactory.sharedRegistry);
        currentMesh = null;
        currentRig = null;
      }

      pedestalGeo.dispose();
      pedestalMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      meshFactory.disposeShared();

      renderer.dispose();
      try {
        renderer.forceContextLoss();
      } catch {
        // Ignore if context already lost
      }
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}
