import { describe, expect, it } from 'vitest';
import {
  animateCharacterWalk,
  createCharacterRig,
  resolveNpcAppearance,
} from '@/world/CharacterMesh';

describe('Detailed NPC Gender, Age, Clothing & Accessories', () => {
  it('applies distinct age scaling, facial/hair groups, and clothing details', () => {
    const youngFemale = createCharacterRig({
      gender: 'female',
      ageGroup: 'young',
      shirtColor: 0xec4899,
      hairStyle: 'ponytail',
      clothing: 'dress_skirt',
      accessory: 'backpack',
    });
    const seniorMale = createCharacterRig({
      gender: 'male',
      ageGroup: 'senior',
      shirtColor: 0x1e293b,
      hairStyle: 'bald_sides',
      clothing: 'suit',
      glasses: true,
      beard: true,
      accessory: 'briefcase',
    });

    expect(youngFemale.root.scale.x).toBeCloseTo(0.94, 2);
    expect(seniorMale.root.scale.x).toBeCloseTo(0.97, 2);
    expect(youngFemale.head.children.length).toBeGreaterThan(8);
    expect(seniorMale.leftArm.children.length).toBeGreaterThan(3);

    animateCharacterWalk(youngFemale, 1.0, 0.35);
    expect(youngFemale.leftLeg.rotation.x).not.toBe(0);
  });

  it('resolves named sellers, homeowners, and buyers to distinct profiles', () => {
    const dewi = resolveNpcAppearance('Bu Dewi');
    const hendra = resolveNpcAppearance('Hendra Wijaya');
    const rina = resolveNpcAppearance('Rina Kusuma');
    const hartono = resolveNpcAppearance('Pak Hartono');

    expect(dewi.gender).toBe('female');
    expect(dewi.hairStyle).toBe('hijab');
    expect(hendra.ageGroup).toBe('senior');
    expect(hendra.clothing).toBe('suit');
    expect(rina.ageGroup).toBe('young');
    expect(rina.accessory).toBe('backpack');
    expect(hartono.beard).toBe(true);
    expect(hartono.glasses).toBe(true);
  });
});
