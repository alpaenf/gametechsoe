import type { EventBus } from '@/core/EventBus';
import type { GameStore } from '@/core/GameStore';
import type { CustomerOffer, Vehicle } from '@/core/Types';
import { CUSTOMER_PROFILES } from '@/data/customers.config';
import {
  calcMarketValue,
  calcOverallCondition,
} from '@/economy/ValuationService';
import type { StaffService } from '@/systems/StaffService';
import { clamp, formatIDR, randPick, uid } from '@/utils/format';

export const MAX_OFFERS_PER_VEHICLE = 2;

/**
 * Manages showroom display pricing and customer offer generation.
 */
export class ShowroomService {
  private readonly store: GameStore;
  private readonly staff: StaffService;
  private readonly bus: EventBus;

  constructor(store: GameStore, staff: StaffService, bus: EventBus) {
    this.store = store;
    this.staff = staff;
    this.bus = bus;
  }

  setAskingPrice(vehicleId: string, rawPrice: number): boolean {
    if (!Number.isFinite(rawPrice) || rawPrice < 1_000_000) {
      this.bus.emit('toast:show', {
        message: 'Harga jual minimal Rp1.000.000.',
        level: 'error',
      });
      return false;
    }

    const rounded = Math.round(rawPrice / 500_000) * 500_000;
    const exists = this.store
      .getState()
      .vehicles.some((v) => v.id === vehicleId && v.location === 'showroom');
    if (!exists) return false;

    this.store.update((draft) => {
      const v = draft.vehicles.find((x) => x.id === vehicleId);
      if (v) v.askingPrice = rounded;
    }, 'showroom:set_price');

    this.bus.emit('toast:show', {
      message: `Harga pajangan diperbarui ke ${formatIDR(rounded)}.`,
      level: 'success',
    });
    return true;
  }

  generateOfferForVehicle(
    vehicle: Vehicle,
    guaranteed = false,
  ): CustomerOffer | null {
    const state = this.store.getState();
    const activeForVehicle = state.offers.filter(
      (o) => o.vehicleId === vehicle.id,
    ).length;
    if (activeForVehicle >= MAX_OFFERS_PER_VEHICLE) return null;

    const fair = calcMarketValue(vehicle);
    const overall = calcOverallCondition(vehicle.cond, vehicle.category);
    const ratio = vehicle.askingPrice / Math.max(1, fair);
    const marketingBoost = state.upgrades.includes('marketing_1') ? 0.08 : 0;
    const showroomVipChance = state.upgrades.includes('showroom_3') ? 0.12 : 0;
    const showroomVipWilling = state.upgrades.includes('showroom_3') ? 0.1 : 0;
    const repBoost = (state.reputation - 1.5) * 0.03;
    const chanceBonus = this.staff.getOfferChanceBonus();
    const willingnessBonus = this.staff.getOfferWillingnessBonus();
    const demandBonus =
      (state.dailyEvent.effect === 'car_demand' && vehicle.category === 'car') ||
      (state.dailyEvent.effect === 'moto_demand' && vehicle.category === 'moto') ||
      (state.dailyEvent.effect === 'bus_demand' && vehicle.category === 'bus') ||
      (state.dailyEvent.effect === 'truck_demand' && vehicle.category === 'truck')
        ? 0.11
        : 0;

    const matchingProfiles = CUSTOMER_PROFILES.filter((c) =>
      c.preferredCategories.includes(vehicle.category),
    );
    const profile = randPick(
      matchingProfiles.length > 0 ? matchingProfiles : CUSTOMER_PROFILES,
    );

    const hasSpecializedBranch =
      (vehicle.category === 'moto' && state.upgrades.includes('dealer_moto')) ||
      (vehicle.category === 'truck' && state.upgrades.includes('dealer_truck')) ||
      (vehicle.category === 'bus' && state.upgrades.includes('dealer_bus'));
    const branchChance = hasSpecializedBranch ? 0.1 : 0;
    const branchWilling = hasSpecializedBranch
      ? vehicle.category === 'bus'
        ? 0.12
        : 0.1
      : 0;

    const conditionPenalty =
      overall < profile.minConditionPreferred ? -0.06 : 0.03;
    const chance = clamp(
      0.84 -
        (ratio - 1.0) * 1.1 +
        marketingBoost +
        showroomVipChance +
        branchChance +
        repBoost +
        chanceBonus +
        conditionPenalty,
      0.12,
      0.96,
    );

    if (!guaranteed && Math.random() > chance) return null;

    const maxWilling = Math.max(
      2_500_000,
      Math.round(
        (fair *
          (profile.mult +
            marketingBoost +
            showroomVipWilling +
            branchWilling +
            repBoost +
            willingnessBonus +
            demandBonus +
            conditionPenalty)) /
          500_000,
      ) * 500_000,
    );

    const initOffer = Math.max(
      2_000_000,
      Math.round(
        (Math.min(vehicle.askingPrice, maxWilling) *
          (0.86 + Math.random() * 0.1)) /
          500_000,
      ) * 500_000,
    );

    const offer: CustomerOffer = {
      id: uid('off'),
      vehicleId: vehicle.id,
      customerName: profile.name,
      customerType: profile.type,
      preferredCategories: [...profile.preferredCategories],
      offerPrice: initOffer,
      maxWilling,
      patience: profile.patience,
      day: state.day,
      note: `Saya tertarik dengan ${vehicle.name} Anda. Bagaimana jika kita sepakat di ${formatIDR(initOffer)}?`,
    };

    this.store.update((draft) => {
      draft.offers.push(offer);
    }, 'showroom:new_offer');

    return offer;
  }
}
