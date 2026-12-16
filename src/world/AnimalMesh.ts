import * as THREE from 'three';

export type AnimalSpecies = 'cat' | 'dog' | 'bird';

export interface AnimalRig {
  root: THREE.Group;
  species: AnimalSpecies;
  head: THREE.Group;
  tailOrWingA: THREE.Object3D;
  wingB?: THREE.Object3D;
  legs: THREE.Object3D[];
}

export function createAnimalRig(
  species: AnimalSpecies,
  primaryHex: number,
  accentHex = 0xf8fafc,
): AnimalRig {
  const root = new THREE.Group();
  const unitBox = new THREE.BoxGeometry(1, 1, 1);

  const mainMat = new THREE.MeshStandardMaterial({
    color: primaryHex,
    roughness: 0.78,
    flatShading: true,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    roughness: 0.8,
    flatShading: true,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.35,
  });
  const noseMat = new THREE.MeshStandardMaterial({
    color: species === 'bird' ? 0xf59e0b : 0xbe123c,
    roughness: 0.5,
  });

  const makeBox = (
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
  ) => {
    const mesh = new THREE.Mesh(unitBox, mat);
    mesh.scale.set(w, h, d);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };

  if (species === 'bird') {
    makeBox(root, 0.22, 0.18, 0.3, mainMat, 0, 0.22, 0);
    makeBox(root, 0.18, 0.1, 0.16, accentMat, 0, 0.19, 0.04);

    const head = new THREE.Group();
    head.position.set(0, 0.34, 0.14);
    makeBox(head, 0.15, 0.14, 0.15, mainMat, 0, 0, 0);
    makeBox(head, 0.05, 0.04, 0.1, noseMat, 0, -0.02, 0.1);
    makeBox(head, 0.025, 0.025, 0.025, eyeMat, -0.075, 0.02, 0.03);
    makeBox(head, 0.025, 0.025, 0.025, eyeMat, 0.075, 0.02, 0.03);
    root.add(head);

    const wingL = new THREE.Group();
    wingL.position.set(-0.12, 0.26, 0);
    makeBox(wingL, 0.04, 0.12, 0.24, accentMat, -0.02, -0.02, -0.02);
    root.add(wingL);

    const wingR = new THREE.Group();
    wingR.position.set(0.12, 0.26, 0);
    makeBox(wingR, 0.04, 0.12, 0.24, accentMat, 0.02, -0.02, -0.02);
    root.add(wingR);

    makeBox(root, 0.1, 0.04, 0.16, mainMat, 0, 0.24, -0.21);

    const legL = makeBox(root, 0.025, 0.13, 0.025, noseMat, -0.05, 0.07, 0);
    const legR = makeBox(root, 0.025, 0.13, 0.025, noseMat, 0.05, 0.07, 0);

    return {
      root,
      species,
      head,
      tailOrWingA: wingL,
      wingB: wingR,
      legs: [legL, legR],
    };
  }

  // Cat or Dog proportions
  const isDog = species === 'dog';
  const bodyW = isDog ? 0.34 : 0.24;
  const bodyH = isDog ? 0.28 : 0.21;
  const bodyD = isDog ? 0.62 : 0.46;
  const bodyY = isDog ? 0.36 : 0.26;

  // Torso & belly
  makeBox(root, bodyW, bodyH, bodyD, mainMat, 0, bodyY, 0);
  makeBox(root, bodyW * 0.72, bodyH * 0.22, bodyD * 0.85, accentMat, 0, bodyY - bodyH * 0.42, 0);

  // Collar on dogs
  if (isDog) {
    const collarMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.5 });
    makeBox(root, bodyW * 0.85, 0.06, 0.07, collarMat, 0, bodyY + 0.09, bodyD * 0.44);
  }

  // Head + Snout + Ears + Eyes
  const head = new THREE.Group();
  head.position.set(0, bodyY + (isDog ? 0.16 : 0.12), bodyD * 0.52);
  const hs = isDog ? 0.26 : 0.21;
  makeBox(head, hs, hs, hs, mainMat, 0, 0, 0);
  makeBox(head, hs * 0.52, hs * 0.36, isDog ? 0.15 : 0.08, accentMat, 0, -hs * 0.18, hs * 0.55);
  makeBox(head, 0.055, 0.04, 0.04, noseMat, 0, -hs * 0.06, hs * 0.58 + (isDog ? 0.06 : 0.01));
  makeBox(head, 0.036, 0.036, 0.03, eyeMat, -hs * 0.26, hs * 0.1, hs * 0.5);
  makeBox(head, 0.036, 0.036, 0.03, eyeMat, hs * 0.26, hs * 0.1, hs * 0.5);

  // Ears
  makeBox(head, 0.065, isDog ? 0.12 : 0.09, 0.06, mainMat, -hs * 0.38, isDog ? 0.02 : hs * 0.58, 0);
  makeBox(head, 0.065, isDog ? 0.12 : 0.09, 0.06, mainMat, hs * 0.38, isDog ? 0.02 : hs * 0.58, 0);
  root.add(head);

  // Articulated Tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, bodyY + 0.06, -bodyD * 0.48);
  const tailLen = isDog ? 0.28 : 0.36;
  const tail = makeBox(tailPivot, 0.06, 0.06, tailLen, mainMat, 0, 0.08, -tailLen * 0.45);
  tail.rotation.x = isDog ? 0.45 : 0.72;
  root.add(tailPivot);

  // 4 Articulated Legs with paws
  const legs: THREE.Object3D[] = [];
  const legW = isDog ? 0.09 : 0.065;
  const legH = isDog ? 0.26 : 0.19;
  const xOff = bodyW * 0.34;
  const zOff = bodyD * 0.35;
  const legPositions: ReadonlyArray<readonly [number, number]> = [
    [-xOff, zOff],
    [xOff, zOff],
    [-xOff, -zOff],
    [xOff, -zOff],
  ];
  for (const [lx, lz] of legPositions) {
    const legPivot = new THREE.Group();
    legPivot.position.set(lx, bodyY - bodyH * 0.25, lz);
    makeBox(legPivot, legW, legH, legW, mainMat, 0, -legH / 2, 0);
    makeBox(legPivot, legW * 1.1, 0.04, legW * 1.25, accentMat, 0, -legH, 0.015);
    root.add(legPivot);
    legs.push(legPivot);
  }

  return {
    root,
    species,
    head,
    tailOrWingA: tailPivot,
    legs,
  };
}

export function animateAnimal(
  rig: AnimalRig,
  speedRatio: number,
  elapsedSec: number,
): void {
  if (rig.species === 'bird') {
    const hop = speedRatio > 0.05 ? Math.abs(Math.sin(elapsedSec * 12)) * 0.08 : 0;
    rig.root.position.y = hop;
    const flap = speedRatio > 0.05 ? Math.sin(elapsedSec * 14) * 0.45 : Math.sin(elapsedSec * 2) * 0.06;
    rig.tailOrWingA.rotation.z = flap;
    if (rig.wingB) rig.wingB.rotation.z = -flap;
    rig.head.rotation.x = Math.sin(elapsedSec * 5.2) * 0.18;
    return;
  }

  // Quadruped walk cycle + happy tail wag
  const wag = Math.sin(elapsedSec * (rig.species === 'dog' ? 9.5 : 4.2)) * 0.45;
  rig.tailOrWingA.rotation.y = wag;
  rig.head.rotation.y = Math.sin(elapsedSec * 1.8) * 0.12;

  if (speedRatio > 0.05 && rig.legs.length >= 4) {
    const swing = Math.sin(elapsedSec * 11.0) * 0.46 * Math.min(1, speedRatio);
    rig.legs[0]!.rotation.x = swing;
    rig.legs[1]!.rotation.x = -swing;
    rig.legs[2]!.rotation.x = -swing;
    rig.legs[3]!.rotation.x = swing;
  } else {
    for (const leg of rig.legs) {
      leg.rotation.x *= 0.85;
    }
  }
}
