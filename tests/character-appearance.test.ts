import { describe, expect, it } from 'vitest';
import {
  animateCharacterWalk,
  createCharacterRig,
  resolveNpcAppearance,
} from '@/world/CharacterMesh';
import { PlayerController } from '@/world/PlayerController';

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

  it('applies the selected player gender and character preset to the 3D rig', () => {
    const player = new PlayerController();
    const firstRig = player.rig;

    player.setProfile({ name: 'Dewi', gender: 'female', character: 'mechanic' });

    expect(player.rig).not.toBe(firstRig);
    expect(player.rig.root.visible).toBe(true);
    expect(player.rig.head.children.length).toBeGreaterThan(8);
    player.dispose();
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
