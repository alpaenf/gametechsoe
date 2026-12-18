import type { EventBus } from '@/core/EventBus';
import type { GameStore } from '@/core/GameStore';
import type {
  SocialCodListing,
  Vehicle,
  VehicleCategory,
} from '@/core/Types';
import type { EconomyService } from '@/economy/EconomyService';
import type { InventoryService } from '@/inventory/InventoryService';
import { formatIDR, uid } from '@/utils/format';
import { generateMarketVehicle } from '@/vehicles/VehicleFactory';

const COD_PROFILES: readonly {
  name: string;
  handle: string;
  style: string;
}[] = [
  { name: 'Rizky Pratama', handle: '@rizky_jdm', style: 'Anak Mobil · Fast Respon' },
  { name: 'Citra Lestari', handle: '@citra_oto', style: 'Pemilik Pertama · Rapi' },
  { name: 'Bang Jaka', handle: '@jaka_niaga', style: 'Pedagang Jujur' },
  { name: 'Rendi Putra', handle: '@rendi_garage', style: 'Butuh Dana Cepat' },
  { name: 'Bu Maya', handle: '@maya_commute', style: 'Ibu Rumah Tangga' },
];

const COD_LOCATIONS: readonly { index: 0 | 1 | 2; label: string }[] = [
  { index: 0, label: 'Plaza Bisnis Utara' },
  { index: 1, label: 'Cafe Taman Kota' },
  { index: 2, label: 'Alun-Alun Selatan' },
];

export type SocialChatOfferResult =
  | { status: 'invalid' }
  | { status: 'agreed'; agreedPrice: number }
  | { status: 'countered'; newAskingPrice: number; patienceLeft: number }
  | { status: 'locked' };

/**
 * In-phone Social Media COD Car Marketplace ("OtoGram COD"):
 * players browse postings, bargain via chat inside the Smartphone,
 * schedule a COD meetup at a 3D city spot, then inspect & close in person.
 */
export class SocialCodService {
  private readonly store: GameStore;
  private readonly economy: EconomyService;
  private readonly inventory: InventoryService;
  private readonly bus: EventBus;

  constructor(
    store: GameStore,
    economy: EconomyService,
    inventory: InventoryService,
    bus: EventBus,
  ) {
    this.store = store;
    this.economy = economy;
    this.inventory = inventory;
    this.bus = bus;
  }

  ensureListingsPopulated(): void {
    const existing = this.store.getState().socialListings;
    if (!existing || existing.length === 0) {
      const generated = this.generateListings();
      this.store.update((draft) => {
        draft.socialListings = generated;
      }, 'social:populate');
    }
  }

  generateListings(): SocialCodListing[] {
    const state = this.store.getState();
    const cats: VehicleCategory[] = ['car', 'moto', 'car', 'truck'];
    const effectiveLevel = state.gameMode === 'free' ? 5 : state.businessLevel;
    return cats.map((cat, idx) => {
      const profile = COD_PROFILES[(idx + state.day) % COD_PROFILES.length]!;
      const loc = COD_LOCATIONS[idx % COD_LOCATIONS.length]!;
      const vehicle = generateMarketVehicle(state.reputation, effectiveLevel, cat);
      const ask = Math.max(
        3_000_000,
        Math.round((vehicle.askingPrice * 0.94) / 500_000) * 500_000,
      );
      const minAcc = Math.max(
        2_500_000,
        Math.round((ask * 0.84) / 500_000) * 500_000,
      );
      const caption = `Dijual cepat ${vehicle.name} (${vehicle.year}), cek langsung & COD di ${loc.label}.`;

      return {
        id: uid('cod'),
        vehicle,
        sellerName: profile.name,
        sellerHandle: profile.handle,
        sellerStyle: profile.style,
        askingPrice: ask,
        minAcceptable: minAcc,
        codScheduled: false,
        patience: 3,
        locationIndex: loc.index,
        locationLabel: loc.label,
        caption,
        chatHistory: [
          {
            sender: 'seller',
            text: `Halo bos! ${vehicle.name} open ${formatIDR(ask)}. Siap COD di ${loc.label}, minat tawar berapa?`,
          },
        ],
      };
    });
  }

  submitChatOffer(listingId: string, offerPrice: number): SocialChatOfferResult {
    const state = this.store.getState();
    const target = (state.socialListings ?? []).find((s) => s.id === listingId);
    if (!target || !Number.isFinite(offerPrice) || offerPrice <= 0) {
      return { status: 'invalid' };
    }

    const rounded = Math.round(offerPrice / 500_000) * 500_000;
    if (rounded <= 0) return { status: 'invalid' };

    if (rounded >= target.minAcceptable || rounded >= target.askingPrice) {
      const finalPrice = Math.min(rounded, target.askingPrice);
      this.store.update((draft) => {
        const item = draft.socialListings?.find((s) => s.id === listingId);
        if (!item) return;
        item.agreedPrice = finalPrice;
        item.askingPrice = finalPrice;
        item.codScheduled = true;
        item.chatHistory.push(
          { sender: 'player', text: `Masuk di ${formatIDR(finalPrice)}, gas COD?` },
          {
            sender: 'seller',
            text: `Deal bos di ${formatIDR(finalPrice)}! Unit sudah saya bawa ke ${item.locationLabel}, langsung merapat ya!`,
          },
        );
      }, 'social:cod_agreed');

      this.bus.emit('toast:show', {
        message: `COD disepakati! Temui ${target.sellerName} di ${target.locationLabel}.`,
        level: 'success',
      });
      return { status: 'agreed', agreedPrice: finalPrice };
    }

    if (target.patience <= 0) {
      this.store.update((draft) => {
        const item = draft.socialListings?.find((s) => s.id === listingId);
        if (!item) return;
        item.chatHistory.push(
          { sender: 'player', text: `Boleh ${formatIDR(rounded)}?` },
          {
            sender: 'seller',
            text: `Maaf bos, harga sudah mentok di ${formatIDR(item.askingPrice)} net.`,
          },
        );
      }, 'social:cod_locked');
      return { status: 'locked' };
    }

    let updatedAsk = target.askingPrice;
    let nextPatience = target.patience - 1;
    this.store.update((draft) => {
      const item = draft.socialListings?.find((s) => s.id === listingId);
      if (!item) return;
      item.patience = Math.max(0, item.patience - 1);
      nextPatience = item.patience;
      const stepDown = Math.max(
        500_000,
        Math.round(((item.askingPrice - item.minAcceptable) * 0.45) / 500_000) * 500_000,
      );
      item.askingPrice = Math.max(item.minAcceptable, item.askingPrice - stepDown);
      updatedAsk = item.askingPrice;
      item.chatHistory.push(
        { sender: 'player', text: `Nawar ${formatIDR(rounded)} bisa bos?` },
        {
          sender: 'seller',
          text:
            item.patience === 0
              ? `Aduh kejauhan bos. Mentok ${formatIDR(updatedAsk)} net, kalau cocok langsung ketemu COD!`
              : `Belum dapet segitu bos. Saya turunin ke ${formatIDR(updatedAsk)}, naik dikit lagi deh!`,
        },
      );
    }, 'social:cod_counter');

    return {
      status: 'countered',
      newAskingPrice: updatedAsk,
      patienceLeft: nextPatience,
    };
  }

  scheduleDirectCod(listingId: string): boolean {
    const state = this.store.getState();
    const target = (state.socialListings ?? []).find((s) => s.id === listingId);
    if (!target) return false;

    this.store.update((draft) => {
      const item = draft.socialListings?.find((s) => s.id === listingId);
      if (!item) return;
      item.agreedPrice = item.agreedPrice ?? item.askingPrice;
      item.codScheduled = true;
      item.chatHistory.push({
        sender: 'seller',
        text: `Siap! Saya tunggu di ${item.locationLabel} bawa unitnya (${formatIDR(item.agreedPrice)}).`,
      });
    }, 'social:cod_scheduled');

    this.bus.emit('toast:show', {
      message: `Titik COD aktif di ${target.locationLabel}.`,
      level: 'info',
    });
    return true;
  }

  cancelCodMeetup(listingId: string): void {
    this.store.update((draft) => {
      const item = draft.socialListings?.find((s) => s.id === listingId);
      if (!item) return;
      item.codScheduled = false;
    }, 'social:cod_cancelled');
  }

  completeCodPurchase(listingId: string): Vehicle | null {
    const state = this.store.getState();
    const listing = (state.socialListings ?? []).find((s) => s.id === listingId);
    if (!listing) return null;

    if (!this.inventory.hasGarageSpace()) {
      this.bus.emit('toast:show', {
        message: 'Kapasitas bengkel/garasi penuh! Jual unit dulu atau upgrade kapasitas.',
        level: 'error',
      });
      return null;
    }

    const finalPrice = listing.agreedPrice ?? listing.askingPrice;
    const paid = this.economy.spend(
      finalPrice,
      `Beli COD Medsos: ${listing.vehicle.name}`,
      'purchase',
      listing.vehicle.id,
    );
    if (!paid) return null;

    let boughtVehicle: Vehicle | null = null;
    this.store.update((draft) => {
      draft.socialListings = (draft.socialListings ?? []).filter(
        (s) => s.id !== listingId,
      );
      const bought: Vehicle = {
        ...listing.vehicle,
        location: 'workshop',
        purchasePrice: finalPrice,
        invested: finalPrice,
      };
      draft.vehicles.push(bought);
      draft.missionProgress.socialCodCompleted += 1;
      boughtVehicle = bought;
    }, 'social:cod_purchased');

    this.bus.emit('toast:show', {
      message: `Transaksi COD ${listing.vehicle.name} selesai (${formatIDR(finalPrice)})! Unit masuk Bengkel.`,
      level: 'success',
    });
    return boughtVehicle;
  }
}
