import { describe, expect, it } from 'vitest';
import {
  VehicleMeshFactory,
  type VehiclePartsRig,
} from '@/scenes/VehicleMeshFactory';
import { generateMarketVehicle } from '@/vehicles/VehicleFactory';
import {
  animateCharacterMotoMount,
  animateCharacterMotoRide,
  createCharacterRig,
  resetCharacterPose,
} from '@/world/CharacterMesh';

describe('Detailed Car Windows, Doors, Engine Bay, Speedometer & Moto Mount', () => {
  it('builds articulated doors, hood, speedometer needle & steering pivot on cars', () => {
    const factory = new VehicleMeshFactory();
    const car = generateMarketVehicle(2.0, 2, 'car');
    car.type = 'sedan';

    const mesh = factory.create(car, false);
    const rig = mesh.userData.rig as VehiclePartsRig | undefined;

    expect(rig).toBeDefined();
    expect(rig?.hasDoors).toBe(true);
    expect(rig?.hasHood).toBe(true);
    expect(rig?.leftDoorPivot).not.toBeNull();
    expect(rig?.rightDoorPivot).not.toBeNull();
    expect(rig?.hoodPivot).not.toBeNull();
    expect(rig?.speedNeedlePivot).not.toBeNull();
    expect(rig?.steerWheelPivot).not.toBeNull();
    expect(rig?.cockpitViewOffset.y).toBeGreaterThan(0.9);

    factory.disposeShared();
  });

  it('adds cockpit speedometers on buses/trucks and handlebar speedometer + rider mount on motorcycles', () => {
    const factory = new VehicleMeshFactory();
    const bus = generateMarketVehicle(2.0, 2, 'bus');
    const truck = generateMarketVehicle(2.0, 2, 'truck');
    const moto = generateMarketVehicle(2.0, 2, 'moto');

    const busRig = factory.create(bus, false).userData.rig as VehiclePartsRig;
    const truckRig = factory.create(truck, false).userData.rig as VehiclePartsRig;
    const motoRig = factory.create(moto, false).userData.rig as VehiclePartsRig;

    expect(busRig.speedNeedlePivot).not.toBeNull();
    expect(busRig.steerWheelPivot).not.toBeNull();
    expect(busRig.leftDoorPivot).not.toBeNull();
    expect(busRig.rearLeftDoorPivot).not.toBeNull();
    expect(busRig.rightDoorPivot).not.toBeNull();
    expect(busRig.trunkPivot).not.toBeNull();
    expect(busRig.hasRearDoors).toBe(true);
    expect(busRig.hasTrunk).toBe(true);
    expect(truckRig.speedNeedlePivot).not.toBeNull();
    expect(truckRig.steerWheelPivot).not.toBeNull();
    expect(truckRig.leftDoorPivot).not.toBeNull();
    expect(truckRig.rightDoorPivot).not.toBeNull();
    expect(motoRig.speedNeedlePivot).not.toBeNull();
    expect(motoRig.motoHandlePivot).not.toBeNull();

    const rider = createCharacterRig({ shirtColor: 0xf59e0b });
    animateCharacterMotoMount(rider, 0.5);
    expect(rider.rightLeg.rotation.z).toBeGreaterThan(0.5);

    animateCharacterMotoRide(rider, 0.8);
    expect(rider.leftArm.rotation.x).toBeLessThan(-0.7);
    expect(rider.root.rotation.z).toBeLessThan(0);

    resetCharacterPose(rider);
    expect(rider.root.rotation.z).toBe(0);
    expect(rider.leftArm.rotation.x).toBe(0);

    factory.disposeShared();
  });
});
