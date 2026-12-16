import * as THREE from 'three';

export interface ShowroomSpot {
  x: number;
  z: number;
  ry: number;
}

/**
 * 5 surrounding spots + 1 center turntable = 6 showroom vehicles matching max capacity.
 */
export const SHOWROOM_EXTRA_SPOTS: readonly ShowroomSpot[] = [
  { x: -6.2, z: -2.2, ry: 0.55 },
  { x: 6.2, z: -2.2, ry: -0.55 },
  { x: -5.8, z: 3.4, ry: 2.3 },
  { x: 5.8, z: 3.4, ry: -2.3 },
  { x: 0, z: -6.2, ry: 0 },
];

export interface BuiltEnvironments {
  workshopGroup: THREE.Group;
  showroomGroup: THREE.Group;
  turntable: THREE.Group;
}

export function buildGarageAndShowroomEnvironments(): BuiltEnvironments {
  const workshopGroup = new THREE.Group();
  const showroomGroup = new THREE.Group();

  // --- WORKSHOP ENVIRONMENT ---
  const wsFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(42, 42),
    new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.88,
      metalness: 0.08,
    }),
  );
  wsFloor.rotation.x = -Math.PI / 2;
  wsFloor.receiveShadow = true;
  workshopGroup.add(wsFloor);

  const bayPad = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 0.06, 7.6),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.75 }),
  );
  bayPad.position.set(0, 0.02, 0);
  bayPad.receiveShadow = true;
  workshopGroup.add(bayPad);

  const stripeMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.5,
  });
  const stripeGeo = new THREE.BoxGeometry(0.16, 0.07, 7.6);
  const s1 = new THREE.Mesh(stripeGeo, stripeMat);
  s1.position.set(2.8, 0.025, 0);
  const s2 = new THREE.Mesh(stripeGeo, stripeMat);
  s2.position.set(-2.8, 0.025, 0);
  workshopGroup.add(s1, s2);

  const liftMat = new THREE.MeshStandardMaterial({
    color: 0x2563eb,
    roughness: 0.45,
    metalness: 0.5,
    flatShading: true,
  });
  const postGeo = new THREE.BoxGeometry(0.38, 3.8, 0.38);
  const post1 = new THREE.Mesh(postGeo, liftMat);
  post1.position.set(2.6, 1.9, 0.4);
  post1.castShadow = true;
  const post2 = new THREE.Mesh(postGeo, liftMat);
  post2.position.set(-2.6, 1.9, 0.4);
  post2.castShadow = true;
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(5.58, 0.24, 0.32), liftMat);
  topBar.position.set(0, 3.8, 0.4);
  workshopGroup.add(post1, post2, topBar);

  const backWall = new THREE.Mesh(
    new THREE.BoxGeometry(26, 7.5, 0.4),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 }),
  );
  backWall.position.set(0, 3.75, -7.2);
  backWall.receiveShadow = true;
  workshopGroup.add(backWall);

  const toolCab = new THREE.Mesh(
    new THREE.BoxGeometry(1.8, 1.2, 0.8),
    new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      roughness: 0.4,
      metalness: 0.35,
      flatShading: true,
    }),
  );
  toolCab.position.set(-4.2, 0.6, -4.6);
  toolCab.castShadow = true;
  workshopGroup.add(toolCab);

  const bench = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.95, 1.0),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.7 }),
  );
  bench.position.set(4.1, 0.48, -5.2);
  bench.castShadow = true;
  workshopGroup.add(bench);

  const tireStackMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.92,
    flatShading: true,
  });
  const spareTireGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.26, 12);
  for (let i = 0; i < 3; i++) {
    const t = new THREE.Mesh(spareTireGeo, tireStackMat);
    t.position.set(4.9, 0.14 + i * 0.27, -2.8);
    t.castShadow = true;
    workshopGroup.add(t);
  }

  const drum = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.36, 1.05, 12),
    new THREE.MeshStandardMaterial({
      color: 0x059669,
      roughness: 0.5,
      metalness: 0.4,
      flatShading: true,
    }),
  );
  drum.position.set(-5.2, 0.52, -2.5);
  drum.castShadow = true;
  workshopGroup.add(drum);

  // --- SHOWROOM ENVIRONMENT ---
  const srFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(48, 48),
    new THREE.MeshStandardMaterial({
      color: 0x111827,
      roughness: 0.25,
      metalness: 0.35,
    }),
  );
  srFloor.rotation.x = -Math.PI / 2;
  srFloor.receiveShadow = true;
  showroomGroup.add(srFloor);

  const turntable = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(3.35, 3.55, 0.16, 36),
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.22,
      metalness: 0.65,
    }),
  );
  base.position.y = 0.08;
  base.receiveShadow = true;
  turntable.add(base);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(3.35, 0.045, 8, 48),
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.85,
    }),
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.16;
  turntable.add(ring);
  showroomGroup.add(turntable);

  const pillarMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.35,
    metalness: 0.6,
  });
  const pillarGeo = new THREE.BoxGeometry(0.7, 7, 0.7);
  const pillarPositions: readonly [number, number][] = [
    [-8, -7],
    [0, -8.5],
    [8, -7],
    [-9.5, 2],
    [9.5, 2],
  ];
  for (const [x, z] of pillarPositions) {
    const p = new THREE.Mesh(pillarGeo, pillarMat);
    p.position.set(x, 3.5, z);
    p.castShadow = true;
    showroomGroup.add(p);
  }

  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(3.4, 0.08, 10, 40),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfef3c7,
      emissiveIntensity: 0.9,
    }),
  );
  halo.rotation.x = Math.PI / 2;
  halo.position.y = 5.4;
  showroomGroup.add(halo);

  return { workshopGroup, showroomGroup, turntable };
}
