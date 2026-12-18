import type { EventBus } from '@/core/EventBus';
import type { GameStore } from '@/core/GameStore';
import type { EconomyService } from '@/economy/EconomyService';
import { calcOverallCondition } from '@/economy/ValuationService';
import type { ProgressionService } from '@/systems/ProgressionService';
import { clamp, formatIDR } from '@/utils/format';

export type CounterResult =
  | { status: 'sold'; finalPrice: number; profit: number }
  | { status: 'countered'; newOfferPrice: number; patienceLeft: number }
  | { status: 'walked_away' }
  | { status: 'invalid' };

/**
 * Handles offer acceptance, rejection, counter-offer validation, and final sale settlement.
 */
export class NegotiationService {
  private readonly store: GameStore;
  private readonly economy: EconomyService;
  private readonly progression: ProgressionService;
  private readonly bus: EventBus;

  constructor(
    store: GameStore,
    economy: EconomyService,
    progression: ProgressionService,
    bus: EventBus,
  ) {
    this.store = store;
    this.economy = economy;
    this.progression = progression;
    this.bus = bus;
  }

  acceptOffer(offerId: string): boolean {
    const offer = this.store.getState().offers.find((o) => o.id === offerId);
    if (!offer) return false;
    return this.completeSale(offer.id, offer.offerPrice);
  }

  declineOffer(offerId: string): boolean {
    const offer = this.store.getState().offers.find((o) => o.id === offerId);
    if (!offer) return false;

    this.store.update((draft) => {
      draft.offers = draft.offers.filter((o) => o.id !== offerId);
    }, 'negotiation:decline');

    this.bus.emit('toast:show', {
      message: `Menolak penawaran dari ${offer.customerName}.`,
      level: 'info',
    });
    return true;
  }

  submitCounterOffer(offerId: string, rawCounter: number): CounterResult {
    if (!Number.isFinite(rawCounter) || rawCounter <= 0) {
      this.bus.emit('toast:show', {
        message: 'Masukkan nominal penawaran balik yang valid (> Rp0).',
        level: 'error',
      });
      return { status: 'invalid' };
    }

    const state = this.store.getState();
    const offer = state.offers.find((o) => o.id === offerId);
    const vehicle = offer
      ? state.vehicles.find((v) => v.id === offer.vehicleId)
      : undefined;
    if (!offer || !vehicle) return { status: 'invalid' };

    const counter = Math.max(
      500_000,
      Math.round(rawCounter / 500_000) * 500_000,
    );

    if (counter <= offer.offerPrice) {
      this.completeSale(offer.id, counter);
      return { status: 'sold', finalPrice: counter, profit: counter - vehicle.invested };
    }

    if (counter <= offer.maxWilling) {
      this.completeSale(offer.id, counter);
      return { status: 'sold', finalPrice: counter, profit: counter - vehicle.invested };
    }

    const nextPatience = offer.patience - 1;
    if (nextPatience <= 0) {
      this.store.update((draft) => {
        draft.offers = draft.offers.filter((o) => o.id !== offer.id);
      }, 'negotiation:walked_away');

      this.bus.emit('toast:show', {
        message: `${offer.customerName} membatalkan niat beli karena harga terlalu tinggi!`,
        level: 'error',
      });
      return { status: 'walked_away' };
    }

    const bumped = Math.max(
      offer.offerPrice,
      Math.min(
        offer.maxWilling,
        Math.round(((offer.offerPrice + offer.maxWilling) / 2) / 500_000) * 500_000,
      ),
    );

    this.store.update((draft) => {
      const target = draft.offers.find((o) => o.id === offer.id);
      if (!target) return;
      target.patience = nextPatience;
      target.offerPrice = bumped;
      target.note = `Harga tersebut masih berat bagi saya. Maksimal saat ini saya bisa di ${formatIDR(bumped)}.`;
    }, 'negotiation:countered');

    return {
      status: 'countered',
      newOfferPrice: bumped,
      patienceLeft: nextPatience,
    };
  }

  completeSale(offerId: string, finalPrice: number): boolean {
    if (!Number.isFinite(finalPrice) || finalPrice <= 0) return false;

    const state = this.store.getState();
    const offer = state.offers.find((o) => o.id === offerId);
    if (!offer) return false;

    const vehicle = state.vehicles.find((v) => v.id === offer.vehicleId);
    if (!vehicle) return false;

    const profit = finalPrice - vehicle.invested;
    const overall = calcOverallCondition(vehicle.cond, vehicle.category);
    const repDelta = overall >= 85 ? 0.25 : overall >= 65 ? 0.12 : -0.05;

    this.bus.emit('negotiation:deal', {
      offerId: offer.id,
      vehicleId: vehicle.id,
      customerName: offer.customerName,
    });

    this.store.update((draft) => {
      draft.totalProfit += profit;
      draft.vehiclesSold += 1;
      draft.reputation = clamp(+(draft.reputation + repDelta).toFixed(2), 1.0, 5.0);
      draft.vehicles = draft.vehicles.filter((v) => v.id !== vehicle.id);
      draft.offers = draft.offers.filter((o) => o.vehicleId !== vehicle.id);
      if (vehicle.isJunkyard) draft.missionProgress.junkyardSold += 1;
      if (overall >= 85) draft.missionProgress.highConditionSold += 1;
    }, 'negotiation:sale_settled');

    this.economy.earn(
      finalPrice,
      `Terjual ${vehicle.name} ke ${offer.customerName} (Profit ${formatIDR(profit)})`,
      'sale',
      vehicle.id,
    );

    this.bus.emit('vehicle:selected', { vehicleId: null });
    this.bus.emit('toast:show', {
      message: `${vehicle.name} terjual ${formatIDR(finalPrice)}! Profit Bersih: ${formatIDR(profit)}`,
      level: 'success',
    });

    this.progression.evaluateLevelUp();
    return true;
  }
}
