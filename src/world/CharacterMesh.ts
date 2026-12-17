import * as THREE from 'three';

export type CharacterGender = 'male' | 'female';
export type CharacterAgeGroup = 'young' | 'adult' | 'senior';
export type HairStyle =
  | 'short'
  | 'pompadour'
  | 'long'
  | 'ponytail'
  | 'hijab'
  | 'bald_sides';
export type ClothingStyle =
  | 'casual'
  | 'jacket'
  | 'suit'
  | 'mechanic_overall'
  | 'dress_skirt'
  | 'vest';
export type CharacterAccessory =
  | 'none'
  | 'briefcase'
  | 'backpack'
  | 'watch'
  | 'headset'
  | 'wrench'
  | 'sponge'
  | 'clipboard'
  | 'camera'
  | 'radio'
  | 'keys'
  | 'inventory_tablet';

export interface CharacterAppearance {
  shirtColor: number;
  pantsColor?: number;
  skinColor?: number;
  hatColor?: number | null;
  gender?: CharacterGender;
  ageGroup?: CharacterAgeGroup;
  hairStyle?: HairStyle;
  hairColor?: number;
  clothing?: ClothingStyle;
  tieColor?: number;
  glasses?: boolean;
  beard?: boolean;
  accessory?: CharacterAccessory;
}

export interface CharacterRig {
  root: THREE.Group;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  head: THREE.Object3D;
}

const SHARED_CHAR_GEO = new THREE.BoxGeometry(1, 1, 1);

/**
 * Resolves a character's visual appearance (gender, age, hairstyle, outfit, accessories)
 * cleanly from their Indonesian display name or dealership role.
 */
export function resolveNpcAppearance(
  name: string,
  fallbackShirt = 0x3b82f6,
): CharacterAppearance {
  const key = name.trim().toLowerCase();

  // Market Car Sellers
  if (key.includes('koh hendra')) {
    return {
      gender: 'male',
      ageGroup: 'senior',
      shirtColor: 0x0f766e,
      pantsColor: 0x334155,
      skinColor: 0xf5d0a9,
      hairStyle: 'short',
      hairColor: 0xcbd5e1,
      clothing: 'vest',
      glasses: true,
      accessory: 'watch',
      hatColor: null,
    };
  }
  if (key.includes('bang roni')) {
    return {
      gender: 'male',
      ageGroup: 'young',
      shirtColor: 0x2563eb,
      pantsColor: 0x1e293b,
      skinColor: 0xd99b66,
      hairStyle: 'short',
      clothing: 'jacket',
      hatColor: 0xdc2626,
      accessory: 'watch',
    };
  }
  if (key.includes('pak taufik')) {
    return {
      gender: 'male',
      ageGroup: 'adult',
      shirtColor: 0x059669,
      pantsColor: 0x1e293b,
      skinColor: 0xe0ac69,
      hairStyle: 'short',
      clothing: 'casual',
      beard: true,
      glasses: true,
      hatColor: 0x0f172a,
    };
  }
  if (key.includes('bu dewi')) {
    return {
      gender: 'female',
      ageGroup: 'adult',
      shirtColor: 0xec4899,
      pantsColor: 0x1e293b,
      skinColor: 0xf1c27d,
      hairStyle: 'hijab',
      hairColor: 0xfde68a,
      clothing: 'dress_skirt',
      accessory: 'briefcase',
      hatColor: null,
    };
  }
  if (key.includes('om yanto')) {
    return {
      gender: 'male',
      ageGroup: 'senior',
      shirtColor: 0x7c3aed,
      pantsColor: 0x1e293b,
      skinColor: 0xc68642,
      hairStyle: 'bald_sides',
      hairColor: 0xe2e8f0,
      clothing: 'vest',
      glasses: true,
      beard: true,
      hatColor: 0x78350f,
    };
  }

  // Showroom Buyers & Fleet Customers
  if (key.includes('siti')) {
    return {
      gender: 'female',
      ageGroup: 'adult',
      shirtColor: 0x14b8a6,
      pantsColor: 0x0f172a,
      skinColor: 0xe0ac69,
      hairStyle: 'hijab',
      hairColor: 0xfef3c7,
      clothing: 'dress_skirt',
      hatColor: null,
    };
  }
  if (key.includes('hendra wijaya')) {
    return {
      gender: 'male',
      ageGroup: 'senior',
      shirtColor: 0x1e293b,
      pantsColor: 0x0f172a,
      skinColor: 0xf5d0a9,
      hairStyle: 'short',
      hairColor: 0xcbd5e1,
      clothing: 'suit',
      tieColor: 0xf59e0b,
      glasses: true,
      accessory: 'briefcase',
      hatColor: null,
    };
  }
  if (key.includes('rina')) {
    return {
      gender: 'female',
      ageGroup: 'young',
      shirtColor: 0xf43f5e,
      pantsColor: 0x334155,
      skinColor: 0xf1c27d,
      hairStyle: 'ponytail',
      hairColor: 0x271a14,
      clothing: 'jacket',
      accessory: 'backpack',
      hatColor: null,
    };
  }
  if (key.includes('darmawan')) {
    return {
      gender: 'male',
      ageGroup: 'adult',
      shirtColor: 0x1d4ed8,
      pantsColor: 0x0f172a,
      skinColor: 0xd99b66,
      hairStyle: 'pompadour',
      clothing: 'suit',
      tieColor: 0xdc2626,
      accessory: 'briefcase',
      hatColor: null,
    };
  }
  if (key.includes('kevin')) {
    return {
      gender: 'male',
      ageGroup: 'young',
      shirtColor: 0x8b5cf6,
      pantsColor: 0x1e293b,
      skinColor: 0xf1c27d,
      hairStyle: 'pompadour',
      clothing: 'jacket',
      accessory: 'watch',
      hatColor: null,
    };
  }
  if (key.includes('maya')) {
    return {
      gender: 'female',
      ageGroup: 'young',
      shirtColor: 0xeab308,
      pantsColor: 0x334155,
      skinColor: 0xe0ac69,
      hairStyle: 'long',
      hairColor: 0x3b2314,
      clothing: 'vest',
      accessory: 'backpack',
      hatColor: null,
    };
  }
  if (key.includes('agus')) {
    return {
      gender: 'male',
      ageGroup: 'senior',
      shirtColor: 0x475569,
      pantsColor: 0x1e293b,
      skinColor: 0xc68642,
      hairStyle: 'bald_sides',
      hairColor: 0xdbeafe,
      clothing: 'vest',
      glasses: true,
      beard: true,
      accessory: 'briefcase',
      hatColor: null,
    };
  }
  if (key.includes('haji firman')) {
    return {
      gender: 'male',
      ageGroup: 'senior',
      shirtColor: 0xf8fafc,
      pantsColor: 0x0f172a,
      skinColor: 0xd99b66,
      hairStyle: 'short',
      hairColor: 0xe2e8f0,
      clothing: 'suit',
      tieColor: 0x059669,
      beard: true,
      hatColor: 0x0f172a,
    };
  }

  // Neighborhood Homeowners
  if (key.includes('hartono')) {
    return {
      gender: 'male',
      ageGroup: 'senior',
      shirtColor: 0x0d9488,
      pantsColor: 0x334155,
      skinColor: 0xe0ac69,
      hairStyle: 'bald_sides',
      hairColor: 0xcbd5e1,
      clothing: 'vest',
      glasses: true,
      beard: true,
      hatColor: null,
    };
  }
  if (key.includes('ratna')) {
    return {
      gender: 'female',
      ageGroup: 'senior',
      shirtColor: 0xa855f7,
      pantsColor: 0x1e293b,
      skinColor: 0xf1c27d,
      hairStyle: 'hijab',
      hairColor: 0xbae6fd,
      clothing: 'dress_skirt',
      glasses: true,
      hatColor: null,
    };
  }
  if (key.includes('dimas')) {
    return {
      gender: 'male',
      ageGroup: 'young',
      shirtColor: 0x0284c7,
      pantsColor: 0x1e293b,
      skinColor: 0xf1c27d,
      hairStyle: 'pompadour',
      clothing: 'jacket',
      hatColor: 0xf59e0b,
    };
  }
  if (key.includes('suryo')) {
    return {
      gender: 'male',
      ageGroup: 'senior',
      shirtColor: 0x334155,
      pantsColor: 0x0f172a,
      skinColor: 0xd99b66,
      hairStyle: 'short',
      hairColor: 0xe2e8f0,
      clothing: 'suit',
      tieColor: 0x3b82f6,
      glasses: true,
      accessory: 'watch',
      hatColor: null,
    };
  }
  if (key.includes('nadia')) {
    return {
      gender: 'female',
      ageGroup: 'young',
      shirtColor: 0xec4899,
      pantsColor: 0x334155,
      skinColor: 0xf5d0a9,
      hairStyle: 'ponytail',
      hairColor: 0x451a03,
      clothing: 'casual',
      accessory: 'watch',
      hatColor: null,
    };
  }

  // Fallback for Budi Santoso or generic characters
  return {
    gender: 'male',
    ageGroup: 'adult',
    shirtColor: fallbackShirt,
    pantsColor: 0x1e293b,
    skinColor: 0xf1c27d,
    hairStyle: 'short',
    clothing: 'casual',
    accessory: 'watch',
    hatColor: null,
  };
}

/**
 * Creates a detailed, pivoted low-poly character rig supporting gender, age scale,
 * hairstyles/hijab, facial features, layered outfits, and handheld/worn accessories.
 */
export function createCharacterRig(
  appearance: CharacterAppearance,
): CharacterRig {
  const root = new THREE.Group();
  const gender: CharacterGender = appearance.gender ?? 'male';
  const ageGroup: CharacterAgeGroup = appearance.ageGroup ?? 'adult';
  const clothing: ClothingStyle = appearance.clothing ?? 'casual';
  const hairStyle: HairStyle =
    appearance.hairStyle ?? (gender === 'female' ? 'long' : 'short');

  const ageScale = ageGroup === 'young' ? 0.94 : ageGroup === 'senior' ? 0.97 : 1.0;
  root.scale.setScalar(ageScale);

  const skinMat = new THREE.MeshStandardMaterial({
    color: appearance.skinColor ?? 0xf1c27d,
    roughness: 0.72,
    flatShading: true,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: appearance.shirtColor,
    roughness: 0.65,
    flatShading: true,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: appearance.pantsColor ?? 0x1e293b,
    roughness: 0.8,
    flatShading: true,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: ageGroup === 'young' ? 0x334155 : 0x0f172a,
    roughness: 0.85,
    flatShading: true,
  });
  const trimWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.5,
    flatShading: true,
  });
  const darkDetailMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.5,
    flatShading: true,
  });
  const hairColor =
    appearance.hairColor ??
    (ageGroup === 'senior' ? 0xcbd5e1 : 0x1f1612);
  const hairMat = new THREE.MeshStandardMaterial({
    color: hairColor,
    roughness: 0.82,
    flatShading: true,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    metalness: 0.7,
    roughness: 0.3,
    flatShading: true,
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
    rx = 0,
    rz = 0,
  ) => {
    const m = new THREE.Mesh(SHARED_CHAR_GEO, mat);
    m.scale.set(w, h, d);
    m.position.set(x, y, z);
    m.rotation.set(rx, 0, rz);
    parent.add(m);
    return m;
  };

  // === LEGS (Pivoted at Hip y = 0.68) ===
  const legSpread = gender === 'female' ? 0.1 : 0.12;
  const legW = gender === 'female' ? 0.15 : 0.18;
  const buildLeg = (xPos: number) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(xPos, 0.68, 0);
    makeBox(legPivot, legW, 0.54, 0.19, pantsMat, 0, -0.3, 0);
    makeBox(legPivot, legW + 0.015, 0.06, 0.2, pantsMat, 0, -0.55, 0); // Pant cuff
    makeBox(legPivot, legW + 0.02, 0.085, 0.25, shoeMat, 0, -0.615, 0.03); // Shoe upper
    makeBox(legPivot, legW + 0.025, 0.032, 0.255, trimWhiteMat, 0, -0.66, 0.03); // HD sole trim
    makeBox(legPivot, legW * 0.6, 0.03, 0.05, shoeMat, 0, -0.57, 0.06); // Tongue / lace detail
    root.add(legPivot);
    return legPivot;
  };
  const leftLeg = buildLeg(-legSpread);
  const rightLeg = buildLeg(legSpread);

  // === TORSO & LAYERED CLOTHING ===
  const torsoW = gender === 'female' ? 0.42 : 0.48;
  const torsoD = gender === 'female' ? 0.23 : 0.26;
  const torsoY = 1.0;

  if (clothing === 'suit' || clothing === 'jacket' || clothing === 'vest') {
    // Inner white/tee shirt front + open outer jacket/suit panels
    makeBox(root, torsoW * 0.92, 0.6, torsoD * 0.94, trimWhiteMat, 0, torsoY, 0);
    makeBox(root, torsoW * 0.34, 0.61, torsoD + 0.02, shirtMat, -torsoW * 0.34, torsoY, 0.005);
    makeBox(root, torsoW * 0.34, 0.61, torsoD + 0.02, shirtMat, torsoW * 0.34, torsoY, 0.005);
    makeBox(root, torsoW + 0.01, 0.61, 0.12, shirtMat, 0, torsoY, -torsoD * 0.32);

    if (clothing === 'suit') {
      const tieMat = new THREE.MeshStandardMaterial({
        color: appearance.tieColor ?? 0xdc2626,
        roughness: 0.55,
        flatShading: true,
      });
      makeBox(root, 0.07, 0.38, 0.04, tieMat, 0, torsoY + 0.06, torsoD * 0.48);
      // Lapels & pocket square
      makeBox(root, 0.07, 0.22, 0.03, trimWhiteMat, 0.13, torsoY + 0.18, torsoD * 0.52, -0.22);
      makeBox(root, 0.07, 0.22, 0.03, trimWhiteMat, -0.13, torsoY + 0.18, torsoD * 0.52, 0.22);
      makeBox(root, 0.06, 0.03, 0.025, tieMat, 0.13, torsoY + 0.09, torsoD * 0.53);
    }
  } else {
    makeBox(root, torsoW, 0.62, torsoD, shirtMat, 0, torsoY, 0);
    // Crisp shirt collar, placket & pocket
    makeBox(root, 0.22, 0.07, 0.2, trimWhiteMat, 0, 1.31, 0.02);
    makeBox(root, 0.04, 0.22, 0.02, trimWhiteMat, 0, 1.15, torsoD * 0.5 + 0.005);
    makeBox(root, 0.09, 0.1, 0.02, shirtMat, 0.12, 1.1, torsoD * 0.5 + 0.008);
  }

  // Mechanic overall bib straps & pocket OR Skirt hem & belt
  if (clothing === 'mechanic_overall') {
    const beltMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 });
    makeBox(root, 0.07, 0.58, torsoD + 0.03, beltMat, -0.12, torsoY, 0);
    makeBox(root, 0.07, 0.58, torsoD + 0.03, beltMat, 0.12, torsoY, 0);
    makeBox(root, 0.16, 0.14, 0.04, darkDetailMat, 0.1, torsoY + 0.08, torsoD / 2 + 0.02);
  }

  if (clothing === 'dress_skirt') {
    makeBox(root, torsoW + 0.08, 0.3, torsoD + 0.08, pantsMat, 0, 0.64, 0);
  }

  // Waist belt + metallic buckle
  makeBox(root, torsoW + 0.02, 0.07, torsoD + 0.02, darkDetailMat, 0, 0.71, 0);
  makeBox(root, 0.09, 0.06, 0.03, goldMat, 0, 0.71, torsoD / 2 + 0.015);

  // Neck
  makeBox(root, 0.13, 0.1, 0.13, skinMat, 0, 1.33, 0);

  // === ARMS (Pivoted at Shoulder y = 1.26, with shirt sleeve + bare forearm & hand) ===
  const armX = torsoW / 2 + 0.1;
  const sleeveH = clothing === 'vest' || clothing === 'casual' ? 0.24 : 0.36;
  const buildArm = (xPos: number, isLeft: boolean) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(xPos, 1.26, 0);
    makeBox(armPivot, 0.14, sleeveH, 0.15, shirtMat, 0, -sleeveH / 2 + 0.02, 0);
    makeBox(armPivot, 0.148, 0.035, 0.158, trimWhiteMat, 0, -sleeveH + 0.025, 0); // Sleeve cuff
    const bareLen = 0.5 - sleeveH;
    makeBox(
      armPivot,
      0.11,
      bareLen,
      0.12,
      skinMat,
      0,
      -sleeveH - bareLen / 2 + 0.02,
      0,
    );
    makeBox(armPivot, 0.118, 0.1, 0.12, skinMat, 0, -0.52, 0.01);
    makeBox(armPivot, 0.04, 0.05, 0.05, skinMat, isLeft ? 0.055 : -0.055, -0.5, 0.055); // Thumb

    if (appearance.accessory === 'watch' && isLeft) {
      makeBox(armPivot, 0.13, 0.04, 0.14, goldMat, 0, -0.44, 0);
    }
    if (appearance.accessory === 'briefcase' && isLeft) {
      const caseMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.6 });
      makeBox(armPivot, 0.08, 0.26, 0.36, caseMat, -0.04, -0.64, 0.04);
      makeBox(armPivot, 0.04, 0.06, 0.12, goldMat, -0.04, -0.5, 0.04);
    }
    if (appearance.accessory === 'wrench' && !isLeft) {
      makeBox(armPivot, 0.05, 0.06, 0.36, trimWhiteMat, 0, -0.55, 0.16, 0.25);
      makeBox(armPivot, 0.11, 0.05, 0.08, trimWhiteMat, 0, -0.59, 0.34, 0.25);
    }
    if (appearance.accessory === 'sponge' && !isLeft) {
      const spongeMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.92 });
      makeBox(armPivot, 0.19, 0.1, 0.16, spongeMat, 0, -0.54, 0.12);
    }
    if (appearance.accessory === 'clipboard' && isLeft) {
      const boardMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.72 });
      makeBox(armPivot, 0.22, 0.28, 0.045, boardMat, -0.02, -0.57, 0.08, 0.18);
      makeBox(armPivot, 0.1, 0.03, 0.018, goldMat, -0.02, -0.43, 0.105, 0.18);
    }
    if (appearance.accessory === 'inventory_tablet' && isLeft) {
      const tabletMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.35, roughness: 0.45 });
      makeBox(armPivot, 0.22, 0.17, 0.04, tabletMat, -0.02, -0.56, 0.09, 0.18);
      makeBox(armPivot, 0.14, 0.1, 0.015, trimWhiteMat, -0.02, -0.56, 0.116, 0.18);
    }
    if (appearance.accessory === 'camera' && !isLeft) {
      const cameraMat = new THREE.MeshStandardMaterial({ color: 0x172033, roughness: 0.42 });
      makeBox(armPivot, 0.2, 0.13, 0.11, cameraMat, 0, -0.54, 0.12);
      makeBox(armPivot, 0.08, 0.08, 0.06, goldMat, 0, -0.54, 0.2);
    }
    if (appearance.accessory === 'radio' && isLeft) {
      const radioMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.65 });
      makeBox(armPivot, 0.1, 0.19, 0.08, radioMat, 0, -0.53, 0.1);
      makeBox(armPivot, 0.035, 0.1, 0.025, goldMat, 0.02, -0.49, 0.147);
    }
    if (appearance.accessory === 'keys' && !isLeft) {
      makeBox(armPivot, 0.11, 0.04, 0.04, goldMat, 0, -0.53, 0.12);
      makeBox(armPivot, 0.035, 0.16, 0.025, goldMat, 0.04, -0.62, 0.15, 0.2);
      makeBox(armPivot, 0.04, 0.1, 0.025, goldMat, -0.04, -0.6, 0.15, -0.2);
    }

    root.add(armPivot);
    return armPivot;
  };
  const leftArm = buildArm(-armX, true);
  const rightArm = buildArm(armX, false);

  // Backpack accessory on upper back
  if (appearance.accessory === 'backpack') {
    const packMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.75 });
    makeBox(root, 0.34, 0.42, 0.16, packMat, 0, 1.02, -torsoD / 2 - 0.08);
    makeBox(root, 0.28, 0.14, 0.05, goldMat, 0, 1.12, -torsoD / 2 - 0.17);
  }

  // === HEAD GROUP (Face, Eyes, Eyebrows, Hair/Hijab, Glasses, Beard, Hat, Headset) ===
  const head = new THREE.Group();
  head.position.set(0, 1.5, 0);
  // Cranium + HD sculpted ears + forehead contour
  makeBox(head, 0.31, 0.32, 0.31, skinMat, 0, 0, 0);
  makeBox(head, 0.04, 0.09, 0.05, skinMat, -0.165, -0.01, -0.01);
  makeBox(head, 0.04, 0.09, 0.05, skinMat, 0.165, -0.01, -0.01);
  // Eyes + Sparkle + Eyebrows + Nose + Cheek & Mouth accents
  makeBox(head, 0.058, 0.046, 0.03, trimWhiteMat, -0.075, 0.02, 0.155);
  makeBox(head, 0.058, 0.046, 0.03, trimWhiteMat, 0.075, 0.02, 0.155);
  makeBox(head, 0.032, 0.036, 0.035, darkDetailMat, -0.072, 0.02, 0.162);
  makeBox(head, 0.032, 0.036, 0.035, darkDetailMat, 0.072, 0.02, 0.162);
  makeBox(head, 0.014, 0.014, 0.037, trimWhiteMat, -0.066, 0.028, 0.165);
  makeBox(head, 0.014, 0.014, 0.037, trimWhiteMat, 0.078, 0.028, 0.165);
  makeBox(head, 0.074, 0.022, 0.03, hairMat, -0.075, 0.066, 0.158);
  makeBox(head, 0.074, 0.022, 0.03, hairMat, 0.075, 0.066, 0.158);
  makeBox(head, 0.045, 0.05, 0.04, skinMat, 0, -0.025, 0.165);
  makeBox(head, 0.05, 0.025, 0.022, skinMat, -0.095, -0.045, 0.155);
  makeBox(head, 0.05, 0.025, 0.022, skinMat, 0.095, -0.045, 0.155);
  if (gender === 'female') {
    const lipMat = new THREE.MeshStandardMaterial({ color: 0xbe123c, roughness: 0.6 });
    makeBox(head, 0.08, 0.022, 0.025, lipMat, 0, -0.09, 0.158);
  } else {
    makeBox(head, 0.085, 0.02, 0.025, darkDetailMat, 0, -0.09, 0.156);
  }

  // Beard / Mustache
  if (appearance.beard) {
    makeBox(head, 0.14, 0.03, 0.03, hairMat, 0, -0.065, 0.162);
    makeBox(head, 0.24, 0.09, 0.1, hairMat, 0, -0.125, 0.12);
  }

  // Hairstyles / Hijab
  if (hairStyle === 'hijab') {
    makeBox(head, 0.36, 0.14, 0.36, hairMat, 0, 0.13, -0.01);
    makeBox(head, 0.36, 0.36, 0.18, hairMat, 0, -0.02, -0.09);
    makeBox(head, 0.07, 0.34, 0.24, hairMat, -0.155, -0.02, 0.02);
    makeBox(head, 0.07, 0.34, 0.24, hairMat, 0.155, -0.02, 0.02);
    makeBox(head, 0.34, 0.12, 0.26, hairMat, 0, -0.18, 0.02);
  } else if (hairStyle === 'long') {
    makeBox(head, 0.34, 0.1, 0.34, hairMat, 0, 0.15, -0.01);
    makeBox(head, 0.34, 0.42, 0.14, hairMat, 0, -0.06, -0.11);
    makeBox(head, 0.06, 0.36, 0.22, hairMat, -0.15, -0.04, -0.03);
    makeBox(head, 0.06, 0.36, 0.22, hairMat, 0.15, -0.04, -0.03);
  } else if (hairStyle === 'ponytail') {
    makeBox(head, 0.33, 0.1, 0.33, hairMat, 0, 0.15, -0.01);
    makeBox(head, 0.32, 0.22, 0.1, hairMat, 0, 0.02, -0.13);
    makeBox(head, 0.1, 0.26, 0.12, hairMat, 0, -0.04, -0.22, 0.25);
  } else if (hairStyle === 'pompadour') {
    makeBox(head, 0.33, 0.09, 0.34, hairMat, 0, 0.15, -0.01);
    makeBox(head, 0.28, 0.09, 0.16, hairMat, 0, 0.19, 0.09);
    makeBox(head, 0.32, 0.18, 0.1, hairMat, 0, 0.03, -0.13);
  } else if (hairStyle === 'bald_sides') {
    makeBox(head, 0.33, 0.1, 0.22, hairMat, 0, 0.01, -0.07);
  } else {
    // Classic short hair
    makeBox(head, 0.33, 0.09, 0.33, hairMat, 0, 0.15, -0.01);
    makeBox(head, 0.32, 0.18, 0.1, hairMat, 0, 0.03, -0.13);
  }

  // Glasses
  if (appearance.glasses) {
    makeBox(head, 0.11, 0.075, 0.03, darkDetailMat, -0.075, 0.02, 0.172);
    makeBox(head, 0.11, 0.075, 0.03, darkDetailMat, 0.075, 0.02, 0.172);
    makeBox(head, 0.05, 0.02, 0.03, goldMat, 0, 0.03, 0.172);
  }

  // Sales Headset
  if (appearance.accessory === 'headset') {
    makeBox(head, 0.04, 0.12, 0.08, darkDetailMat, 0.165, 0.01, 0);
    makeBox(head, 0.03, 0.02, 0.14, darkDetailMat, 0.14, -0.05, 0.09);
  }

  // Optional Cap / Hat
  if (appearance.hatColor !== null && appearance.hatColor !== undefined) {
    const hatMat = new THREE.MeshStandardMaterial({
      color: appearance.hatColor,
      roughness: 0.6,
      flatShading: true,
    });
    makeBox(head, 0.35, 0.1, 0.36, hatMat, 0, 0.18, 0.02);
    makeBox(head, 0.32, 0.04, 0.16, hatMat, 0, 0.14, 0.2);
  }

  root.add(head);

  return { root, leftArm, rightArm, leftLeg, rightLeg, head };
}

export type NpcAnimationMood = 'idle' | 'talking' | 'happy' | 'annoyed';

export type StaffAnimationRole =
  | 'staff_mechanic'
  | 'staff_sales'
  | 'staff_detailer'
  | 'staff_accountant'
  | 'staff_stock_manager'
  | 'staff_driver'
  | 'staff_photographer'
  | 'staff_security';

export function animateCharacterRepair(
  rig: CharacterRig,
  component: string,
  elapsedSec: number,
): void {
  const rhythm = Math.sin(elapsedSec * (component === 'clean' ? 8 : 11));
  const paint = component === 'paint';
  const tire = component === 'tires';
  rig.leftArm.rotation.x = tire ? -0.55 : paint ? -1.2 : -0.95;
  rig.rightArm.rotation.x = (tire ? -0.65 : paint ? -1.35 : -1.05) + rhythm * 0.22;
  rig.leftArm.rotation.z = 0.1 + rhythm * 0.08;
  rig.rightArm.rotation.z = -0.12 - rhythm * 0.08;
  rig.head.rotation.x = 0.18 + Math.sin(elapsedSec * 3.2) * 0.04;
  rig.root.position.y = -0.035 + Math.abs(rhythm) * 0.018;
}

export function animateCharacterStaffGreeting(
  rig: CharacterRig,
  elapsedSec: number,
  waveSpeed = 8,
): void {
  rig.rightArm.rotation.x = -1.9 + Math.sin(elapsedSec * waveSpeed) * 0.18;
  rig.rightArm.rotation.z = -0.35 + Math.sin(elapsedSec * waveSpeed * 0.7) * 0.25;
  rig.leftArm.rotation.x = -0.12;
  rig.head.rotation.x = Math.sin(elapsedSec * 4) * 0.08;
}

export function animateCharacterStaffIdle(
  rig: CharacterRig,
  role: StaffAnimationRole,
  elapsedSec: number,
  homeX = rig.root.position.x,
): void {
  const sway = Math.sin(elapsedSec * 1.8);
  rig.head.rotation.x = 0;
  rig.head.rotation.y = Math.sin(elapsedSec * 1.1) * 0.07;
  rig.leftArm.rotation.x = Math.sin(elapsedSec * 2) * 0.045;
  rig.rightArm.rotation.x = -Math.sin(elapsedSec * 2) * 0.045;
  rig.root.position.x = homeX;

  if (role === 'staff_mechanic') {
    rig.head.rotation.x = 0.08 + Math.sin(elapsedSec * 2.2) * 0.05;
    rig.rightArm.rotation.x = -0.22 + Math.sin(elapsedSec * 1.9) * 0.12;
  } else if (role === 'staff_sales') {
    rig.rightArm.rotation.x = -0.16 + Math.sin(elapsedSec * 2.3) * 0.1;
  } else if (role === 'staff_detailer') {
    rig.leftArm.rotation.x = -0.35 + sway * 0.1;
    rig.rightArm.rotation.x = -0.42 - sway * 0.14;
    rig.head.rotation.x = 0.12;
  } else if (role === 'staff_accountant' || role === 'staff_stock_manager') {
    rig.leftArm.rotation.x = -0.2;
    rig.rightArm.rotation.x = -0.3 + sway * 0.08;
    rig.head.rotation.x = 0.1;
  } else if (role === 'staff_driver') {
    rig.root.position.x = homeX + Math.sin(elapsedSec * 0.6) * 0.18;
    rig.head.rotation.y = Math.sin(elapsedSec * 0.9) * 0.18;
  } else if (role === 'staff_photographer') {
    rig.rightArm.rotation.x = -0.18 - Math.max(0, Math.sin(elapsedSec * 0.7)) * 0.28;
    rig.head.rotation.x = 0.06;
  } else if (role === 'staff_security') {
    rig.head.rotation.y = Math.sin(elapsedSec * 0.75) * 0.24;
    rig.root.position.x = homeX + Math.sin(elapsedSec * 0.45) * 0.42;
  }
}

export function animateCharacterWalk(
  rig: CharacterRig,
  speedRatio: number,
  elapsedSec: number,
): void {
  if (speedRatio > 0.05) {
    const swing = Math.sin(elapsedSec * 9.5) * 0.48 * Math.min(1, speedRatio);
    rig.leftLeg.rotation.x = swing;
    rig.rightLeg.rotation.x = -swing;
    rig.leftArm.rotation.x = -swing * 0.85;
    rig.rightArm.rotation.x = swing * 0.85;
  } else {
    rig.leftLeg.rotation.x *= 0.82;
    rig.rightLeg.rotation.x *= 0.82;
    rig.leftArm.rotation.x *= 0.82;
    rig.rightArm.rotation.x *= 0.82;
  }
}

/**
 * Animates NPC body language during face-to-face showroom/neighborhood/market negotiation.
 */
export function animateCharacterNegotiation(
  rig: CharacterRig,
  mood: NpcAnimationMood,
  elapsedSec: number,
): void {
  if (mood === 'talking') {
    rig.rightArm.rotation.x = -0.65 + Math.sin(elapsedSec * 7.5) * 0.35;
    rig.leftArm.rotation.x = -0.25 + Math.cos(elapsedSec * 6.0) * 0.2;
    rig.head.rotation.x = Math.sin(elapsedSec * 5.0) * 0.14;
    rig.head.rotation.y = Math.sin(elapsedSec * 2.5) * 0.12;
  } else if (mood === 'happy') {
    rig.rightArm.rotation.x = -2.1 + Math.sin(elapsedSec * 10) * 0.25;
    rig.leftArm.rotation.x = -2.1 + Math.cos(elapsedSec * 10) * 0.25;
    rig.head.rotation.x = Math.abs(Math.sin(elapsedSec * 8)) * 0.22;
    rig.head.rotation.y = 0;
  } else if (mood === 'annoyed') {
    rig.rightArm.rotation.x = -0.5;
    rig.leftArm.rotation.x = -0.5;
    rig.head.rotation.x = 0.08;
    rig.head.rotation.y = Math.sin(elapsedSec * 11) * 0.38;
  } else {
    rig.rightArm.rotation.x = Math.sin(elapsedSec * 2.0) * 0.06;
    rig.leftArm.rotation.x = -Math.sin(elapsedSec * 2.0) * 0.06;
    rig.head.rotation.x = 0;
    rig.head.rotation.y = Math.sin(elapsedSec * 1.1) * 0.08;
  }
}

/**
 * Animates swinging a leg up and over onto a motorcycle saddle during mounting.
 */
export function animateCharacterMotoMount(
  rig: CharacterRig,
  progress: number,
): void {
  const arc = Math.sin(Math.min(1, Math.max(0, progress)) * Math.PI);
  rig.rightLeg.rotation.z = arc * 0.88;
  rig.rightLeg.rotation.x = -progress * 0.55;
  rig.leftLeg.rotation.x = -progress * 0.55;
  rig.leftLeg.rotation.z = -progress * 0.22;
  rig.leftArm.rotation.x = -progress * 0.85;
  rig.rightArm.rotation.x = -progress * 0.85;
}

/**
 * Poses the seated character gripping motorcycle handlebars and leaning into corners.
 */
export function animateCharacterMotoRide(
  rig: CharacterRig,
  steerRatio: number,
): void {
  rig.leftArm.rotation.x = -0.86;
  rig.rightArm.rotation.x = -0.86;
  rig.leftArm.rotation.z = 0.08;
  rig.rightArm.rotation.z = -0.08;
  rig.leftLeg.rotation.x = -0.58;
  rig.rightLeg.rotation.x = -0.58;
  rig.leftLeg.rotation.z = -0.22;
  rig.rightLeg.rotation.z = 0.22;
  rig.head.rotation.x = 0.06;
  rig.head.rotation.y = -steerRatio * 0.18;
  rig.root.rotation.z = -steerRatio * 0.2;
}

/**
 * Resets character limbs and root tilt back to clean standing posture after dismounting.
 */
export function resetCharacterPose(rig: CharacterRig): void {
  rig.root.rotation.x = 0;
  rig.root.rotation.z = 0;
  rig.leftArm.rotation.set(0, 0, 0);
  rig.rightArm.rotation.set(0, 0, 0);
  rig.leftLeg.rotation.set(0, 0, 0);
  rig.rightLeg.rotation.set(0, 0, 0);
  rig.head.rotation.set(0, 0, 0);
}
