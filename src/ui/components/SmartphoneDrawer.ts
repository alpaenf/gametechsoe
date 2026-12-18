import type { SoundEngine } from '@/audio/SoundEngine';
import type { GameSession } from '@/core/GameSession';
import type { AppView, SocialCodListing } from '@/core/Types';
import { calcOverallCondition } from '@/economy/ValuationService';
import { renderIcon, type IconName } from '@/ui/icons';
import { formatIDR } from '@/utils/format';
import type { DayTimeSnapshot } from '@/world/DayNightCycle';

export type QuickZoneId =
  | 'home'
  | 'workshop'
  | 'showroom'
  | 'market'
  | 'parts'
  | 'neighborhood'
  | 'auction'
  | 'dealer_moto'
  | 'dealer_truck'
  | 'dealer_bus'
  | 'downtown'
  | 'city_park'
  | 'south_plaza'
  | 'junkyard';

export interface SmartphoneCallbacks {
  onOpenApp: (view: AppView) => void;
  onTeleportZone: (zone: QuickZoneId) => void;
  onRecallParked: () => void;
  getParkedCount: () => number;
  onClose: () => void;
  onSoundToggled: () => void;
}

const PHONE_APPS: readonly {
  id: AppView;
  label: string;
  sub: string;
  icon: IconName;
  tone: string;
}[] = [
  { id: 'showroom', label: 'Showroom', sub: 'Pajang & Nego', icon: 'showroom', tone: 'amber' },
  { id: 'workshop', label: 'Bengkel', sub: 'Restorasi', icon: 'workshop', tone: 'blue' },
  { id: 'marketplace', label: 'Bursa', sub: 'Cari Unit', icon: 'market', tone: 'emerald' },
  { id: 'store', label: 'Sparepart', sub: 'Suku Cadang', icon: 'parts', tone: 'purple' },
  { id: 'dashboard', label: 'Bisnis', sub: 'Staf & Upgrade', icon: 'dashboard', tone: 'slate' },
  { id: 'finance', label: 'Keuangan', sub: 'Arus Kas', icon: 'finance', tone: 'teal' },
];

const GPS_ZONES: readonly { id: QuickZoneId; label: string }[] = [
  { id: 'home', label: 'Rumahku' },
  { id: 'workshop', label: 'Bengkel' },
  { id: 'showroom', label: 'Showroom' },
  { id: 'market', label: 'Pasar Mobil' },
  { id: 'parts', label: 'Toko Part' },
  { id: 'neighborhood', label: 'Perumahan' },
  { id: 'auction', label: 'Lelang Sitaan' },
  { id: 'downtown', label: 'Kota Utara' },
  { id: 'city_park', label: 'Taman Kota' },
  { id: 'south_plaza', label: 'Alun-Alun' },
  { id: 'junkyard', label: 'Lapak Rongsok' },
  { id: 'dealer_moto', label: 'Dealer Motor' },
  { id: 'dealer_truck', label: 'Dealer Truk' },
  { id: 'dealer_bus', label: 'Dealer Bus' },
];

type PhoneScreen = 'home' | 'social_list' | 'social_chat' | 'online_sell';

function getCodZoneId(locationIndex: number): QuickZoneId {
  if (locationIndex === 0) return 'downtown';
  if (locationIndex === 1) return 'city_park';
  return 'south_plaza';
}

/**
 * In-game owner Smartphone overlay uniting business apps, Medsos COD chat
 * marketplace, and GPS quick travel on mobile landscape screens.
 */
export class SmartphoneDrawer {
  private readonly el: HTMLElement;
  private readonly session: GameSession;
  private readonly sfx: SoundEngine;
  private readonly callbacks: SmartphoneCallbacks;
  private visible = false;
  private screen: PhoneScreen = 'home';
  private activeListingId: string | null = null;
  private timeSnap: DayTimeSnapshot = {
    hour: 8,
    formattedTime: '08:00',
    phase: 'Pagi',
    isNight: false,
  };

  constructor(
    session: GameSession,
    sfx: SoundEngine,
    callbacks: SmartphoneCallbacks,
  ) {
    this.session = session;
    this.sfx = sfx;
    this.callbacks = callbacks;

    this.el = document.createElement('aside');
    this.el.id = 'smartphone-overlay';
    this.el.className = 'smartphone-overlay';
    this.el.setAttribute('aria-label', 'Smartphone Pemilik Showroom');
    this.el.style.display = 'none';

    this.el.addEventListener('click', (e) => {
      if (e.target === this.el) {
        this.sfx.play('click');
        this.close();
      }
    });
  }

  getElement(): HTMLElement {
    return this.el;
  }

  isOpen(): boolean {
    return this.visible;
  }

  open(): void {
    this.session.socialCod.ensureListingsPopulated();
    this.visible = true;
    this.screen = 'home';
    this.el.style.display = 'flex';
    this.render();
  }

  close(): void {
    if (!this.visible) return;
    this.visible = false;
    this.el.style.display = 'none';
    this.callbacks.onClose();
  }

  toggle(): void {
    if (this.visible) {
      this.close();
    } else {
      this.open();
    }
  }

  updateTime(snap: DayTimeSnapshot): void {
    this.timeSnap = snap;
    if (!this.visible) return;
    const clockEl = this.el.querySelector('#phone-clock');
    if (clockEl) {
      clockEl.innerHTML = `${renderIcon(snap.isNight ? 'moon' : 'sun', 12)}<span>${snap.formattedTime} · ${snap.phase}</span>`;
    }
  }

  refresh(): void {
    if (this.visible) {
      this.render();
    }
  }

  private renderHomeContent(): string {
    const state = this.session.store.getState();
    const srOffers = state.offers.length;
    const wsUnits = state.vehicles.filter((v) => v.location === 'workshop').length;
    const socialList = state.socialListings ?? [];
    const scheduledCodCount = socialList.filter((s) => s.codScheduled).length;
    const onlineCount = state.vehicles.filter(
      (v) => v.location === 'showroom' && v.listedOnline,
    ).length;
    const parkedCount = this.callbacks.getParkedCount();

    const queueText =
      srOffers > 0
        ? `${srOffers} pembeli menunggu di Showroom — ketuk untuk nego`
        : scheduledCodCount > 0
          ? `${scheduledCodCount} jadwal COD Medsos menunggu ditemui`
          : wsUnits > 0
            ? `${wsUnits} unit di Bengkel siap diservis — ketuk untuk buka`
            : '';
    const queueTarget: AppView = srOffers > 0 ? 'showroom' : 'workshop';

    return `
      <div class="phone-owner-card">
        <div class="phone-owner-top">
          <div>
            <div class="phone-owner-name">${state.showroomName}</div>
            <div class="phone-owner-meta">Hari ${state.day} · Lv.${state.businessLevel} · Rep ${state.reputation.toFixed(1)}</div>
          </div>
          <div class="phone-owner-cash">${formatIDR(state.balance)}</div>
        </div>
        <div class="phone-news-line">${state.dailyEvent.headline}</div>
        ${
          queueText
            ? scheduledCodCount > 0 && srOffers === 0
              ? `<button type="button" class="phone-queue-pill" id="phone-open-social-pill">${queueText}</button>`
              : `<button type="button" class="phone-queue-pill" data-phone-app="${queueTarget}">${queueText}</button>`
            : ''
        }
      </div>

      <div class="phone-section-label">Aplikasi Showroom & Medsos</div>
      <div class="phone-app-grid">
        <button type="button" class="phone-app-tile" id="phone-app-social">
          <span class="phone-app-icon tone-rose">
            ${renderIcon('social', 20)}
            ${scheduledCodCount > 0 || socialList.length > 0 ? `<span class="phone-app-badge">${scheduledCodCount > 0 ? scheduledCodCount : socialList.length}</span>` : ''}
          </span>
          <span class="phone-app-label">Medsos COD</span>
          <span class="phone-app-sub">Chat & Ketemuan</span>
        </button>
        <button type="button" class="phone-app-tile" id="phone-app-online-sell">
          <span class="phone-app-icon tone-teal">
            ${renderIcon('market', 20)}
            ${onlineCount > 0 ? `<span class="phone-app-badge">${onlineCount}</span>` : ''}
          </span>
          <span class="phone-app-label">Toko Online</span>
          <span class="phone-app-sub">Iklan & Jual Unit</span>
        </button>
        ${PHONE_APPS.map((app) => {
          const badge =
            app.id === 'showroom'
              ? srOffers
              : app.id === 'workshop'
                ? wsUnits
                : 0;
          return `
            <button type="button" class="phone-app-tile" data-phone-app="${app.id}">
              <span class="phone-app-icon tone-${app.tone}">
                ${renderIcon(app.icon, 20)}
                ${badge > 0 ? `<span class="phone-app-badge">${badge}</span>` : ''}
              </span>
              <span class="phone-app-label">${app.label}</span>
              <span class="phone-app-sub">${app.sub}</span>
            </button>
          `;
        }).join('')}
      </div>

      <div class="phone-section-label">GPS · Pindah Lokasi Cepat</div>
      <div class="phone-gps-grid">
        ${GPS_ZONES.map(
          (z) => `
          <button type="button" class="phone-gps-btn" data-phone-zone="${z.id}">
            ${renderIcon('mapPin', 13)}
            <span>${z.label}</span>
          </button>
        `,
        ).join('')}
      </div>
      ${
        parkedCount > 0
          ? `
        <button type="button" class="btn btn-info btn-block" id="phone-recall-btn" style="min-height:36px;font-size:11.5px;">
          ${renderIcon('resetCam', 14)}<span>Tarik ${parkedCount} Unit Parkir ke Slot</span>
        </button>
      `
          : ''
      }
    `;
  }

  private renderSocialListContent(): string {
    const listings = this.session.store.getState().socialListings ?? [];
    return `
      <div class="phone-subhead">
        <button type="button" class="phone-back-btn" id="phone-social-home">
          ${renderIcon('left', 13)}<span>Beranda</span>
        </button>
        <div class="phone-subhead-title">Medsos Marketplace COD</div>
        <button type="button" class="phone-mini-btn" id="phone-social-refresh" aria-label="Segarkan Iklan">
          ${renderIcon('spin', 13)}
        </button>
      </div>
      <div class="phone-social-list">
        ${listings
          .map((item) => {
            const v = item.vehicle;
            const shownPrice = item.agreedPrice ?? item.askingPrice;
            return `
            <button type="button" class="phone-social-card" data-social-id="${item.id}">
              <div class="phone-social-top">
                <strong>${v.name} (${v.year})</strong>
                <span class="phone-social-status ${item.codScheduled ? 'scheduled' : ''}">
                  ${item.codScheduled ? 'COD Siap' : 'Chat Penjual'}
                </span>
              </div>
              <div class="phone-social-caption">${item.caption}</div>
              <div class="phone-social-foot">
                <span class="phone-social-price">${formatIDR(shownPrice)}</span>
                <span>${item.sellerHandle} · ${item.locationLabel}</span>
              </div>
            </button>
          `;
          })
          .join('')}
      </div>
    `;
  }

  private renderSocialChatContent(listing: SocialCodListing): string {
    const v = listing.vehicle;
    const targetPrice = listing.agreedPrice ?? listing.askingPrice;
    const offerLow = Math.round((targetPrice * 0.88) / 500_000) * 500_000;
    const offerMid = Math.round((targetPrice * 0.94) / 500_000) * 500_000;

    return `
      <div class="phone-subhead">
        <button type="button" class="phone-back-btn" id="phone-social-back">
          ${renderIcon('left', 13)}<span>Feed</span>
        </button>
        <div class="phone-subhead-title">${listing.sellerName} (${listing.sellerHandle})</div>
      </div>

      <div class="phone-chat-unit">
        <div>
          <strong>${v.name} (${v.year})</strong>
          <div class="phone-owner-meta">${v.mileage.toLocaleString('id-ID')} km · ${listing.locationLabel}</div>
        </div>
        <div class="phone-social-price">${formatIDR(targetPrice)}</div>
      </div>

      <div class="phone-chat-thread" id="phone-chat-thread">
        ${listing.chatHistory
          .map(
            (msg) => `
          <div class="phone-chat-msg ${msg.sender}">
            <span>${msg.text}</span>
          </div>
        `,
          )
          .join('')}
      </div>

      ${
        listing.codScheduled
          ? `
        <div class="phone-cod-ready">
          <div class="phone-owner-meta" style="color:#6ee7b7;font-weight:700;">
            COD Terjadwal di ${listing.locationLabel} (${formatIDR(targetPrice)})
          </div>
          <div style="display:flex;gap:6px;margin-top:6px;">
            <button type="button" class="btn btn-emerald" id="phone-cod-gps" style="flex:1;min-height:34px;font-size:11px;">
              ${renderIcon('mapPin', 13)}<span>GPS ke Lokasi COD</span>
            </button>
            <button type="button" class="btn btn-danger" id="phone-cod-cancel" style="min-height:34px;font-size:11px;">
              Batal
            </button>
          </div>
        </div>
      `
          : `
        <div class="phone-chat-actions">
          <div class="phone-chat-offers">
            <button type="button" class="btn btn-dark phone-offer-chip" data-offer-val="${offerLow}">
              Tawar ${formatIDR(offerLow)}
            </button>
            <button type="button" class="btn btn-dark phone-offer-chip" data-offer-val="${offerMid}">
              Tawar ${formatIDR(offerMid)}
            </button>
          </div>
          <div style="display:flex;gap:5px;">
            <input type="number" id="phone-custom-offer" class="phone-chat-input" value="${offerMid}" step="500000" min="1000000" aria-label="Nominal Tawaran"/>
            <button type="button" class="btn btn-info" id="phone-send-offer" style="min-height:32px;font-size:11px;">Tawar</button>
          </div>
          <button type="button" class="btn btn-emerald btn-block" id="phone-schedule-cod" style="min-height:34px;font-size:11.5px;">
            Deal & Jadwalkan COD (${formatIDR(targetPrice)})
          </button>
        </div>
      `
      }
    `;
  }

  private render(): void {
    const activeListing =
      this.activeListingId != null
        ? (this.session.store
            .getState()
            .socialListings?.find((s) => s.id === this.activeListingId) ?? null)
        : null;

    if (this.screen === 'social_chat' && !activeListing) {
      this.screen = 'social_list';
    }

    const bodyHtml =
      this.screen === 'social_chat' && activeListing
        ? this.renderSocialChatContent(activeListing)
        : this.screen === 'social_list'
          ? this.renderSocialListContent()
          : this.screen === 'online_sell'
            ? this.renderOnlineSellContent()
            : this.renderHomeContent();

    const soundEnabled = this.session.store.getState().settings.sound;

    this.el.innerHTML = `
      <div class="phone-device" role="dialog" aria-modal="true" aria-label="Ponsel Pemilik">
        <div class="phone-notch" aria-hidden="true"></div>
        <div class="phone-statusbar">
          <span class="phone-clock" id="phone-clock">
            ${renderIcon(this.timeSnap.isNight ? 'moon' : 'sun', 12)}
            <span>${this.timeSnap.formattedTime} · ${this.timeSnap.phase}</span>
          </span>
          <div class="phone-status-actions">
            <button type="button" class="phone-mini-btn" id="phone-sound-btn" aria-label="Suara">
              ${renderIcon(soundEnabled ? 'soundOn' : 'soundOff', 14)}
            </button>
            <button type="button" class="phone-mini-btn" id="phone-close-btn" aria-label="Tutup Ponsel">
              ${renderIcon('close', 14)}
            </button>
          </div>
        </div>
        <div class="phone-screen-scroll">${bodyHtml}</div>
      </div>
    `;

    this.el.querySelector('#phone-close-btn')?.addEventListener('click', () => {
      this.sfx.play('click');
      this.close();
    });

    this.el.querySelector('#phone-sound-btn')?.addEventListener('click', () => {
      this.session.store.update((draft) => {
        draft.settings.sound = !draft.settings.sound;
      }, 'settings:toggle_sound');
      this.sfx.enabled = this.session.store.getState().settings.sound;
      if (this.sfx.enabled) this.sfx.play('click');
      this.callbacks.onSoundToggled();
      this.render();
    });

    this.bindHomeHandlers();
    this.bindSocialListHandlers();
    this.bindOnlineSellHandlers();
    if (activeListing) {
      this.bindSocialChatHandlers(activeListing);
    }
  }

  private renderOnlineSellContent(): string {
    const state = this.session.store.getState();
    const showroomUnits = state.vehicles.filter((v) => v.location === 'showroom');
    const workshopUnits = state.vehicles.filter((v) => v.location === 'workshop');

    return `
      <div class="phone-subhead">
        <button type="button" class="phone-back-btn" id="phone-online-home">
          ${renderIcon('left', 13)}<span>Beranda</span>
        </button>
        <div class="phone-subhead-title">Toko Online · Jual Unit</div>
        <span></span>
      </div>
      <div class="phone-owner-card" style="padding:8px 10px;margin-bottom:8px;">
        <div class="phone-news-line" style="margin:0;">
          Tayangkan unit Showroom ke Toko Online agar pembeli datang berjalan ke Showroom untuk tawar-menawar.
        </div>
      </div>
      <div class="phone-social-list">
        ${
          showroomUnits.length === 0
            ? `
          <div class="phone-owner-card" style="padding:10px;text-align:center;">
            <div class="phone-news-line" style="margin-bottom:8px;">
              ${
                workshopUnits.length > 0
                  ? `${workshopUnits.length} unit masih di Bengkel. Pajang dulu di Showroom untuk dijual online.`
                  : 'Belum ada kendaraan di Showroom. Beli unit dulu di Bursa, Perumahan, Lelang, atau COD.'
              }
            </div>
            ${
              workshopUnits.length > 0
                ? `<button type="button" class="btn btn-primary btn-block" data-phone-app="workshop" style="min-height:34px;font-size:11px;">Buka Bengkel</button>`
                : ''
            }
          </div>
        `
            : showroomUnits
                .map((v) => {
                  const overall = calcOverallCondition(v.cond, v.category);
                  const isLive = Boolean(v.listedOnline);
                  return `
                  <div class="phone-social-card" style="cursor:default;">
                    <div class="phone-social-top">
                      <strong>${v.name} (${v.year})</strong>
                      <span class="phone-social-status ${isLive ? 'scheduled' : ''}">
                        ${isLive ? 'LIVE ONLINE' : `Kondisi ${overall}%`}
                      </span>
                    </div>
                    <div style="display:flex;gap:6px;align-items:center;margin:6px 0;">
                      <input type="number" class="input-control" data-online-price="${v.id}" value="${v.askingPrice}" step="500000" min="2000000" style="flex:1;padding:5px 8px;font-size:11.5px;min-height:32px;" />
                      <button type="button" class="btn ${isLive ? 'btn-danger' : 'btn-primary'}" data-online-toggle="${v.id}" style="min-height:32px;padding:4px 10px;font-size:11px;">
                        ${isLive ? 'Tarik Iklan' : 'Iklankan'}
                      </button>
                    </div>
                    ${
                      isLive
                        ? `
                      <div style="display:flex;gap:6px;align-items:center;justify-content:space-between;">
                        <span class="phone-social-price">${formatIDR(v.askingPrice)}</span>
                        <button type="button" class="btn btn-emerald" data-online-find="${v.id}" style="min-height:30px;padding:4px 10px;font-size:11px;">
                          Cari Pembeli Online
                        </button>
                      </div>
                    `
                        : `<div class="phone-social-foot"><span>Harga jual: ${formatIDR(v.askingPrice)}</span><span>Showroom</span></div>`
                    }
                  </div>
                `;
                })
                .join('')
        }
      </div>
    `;
  }

  private bindOnlineSellHandlers(): void {
    this.el.querySelector('#phone-online-home')?.addEventListener('click', () => {
      this.sfx.play('click');
      this.screen = 'home';
      this.render();
    });

    this.el.querySelectorAll<HTMLButtonElement>('[data-online-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const vehicleId = btn.dataset.onlineToggle;
        if (!vehicleId) return;
        const v = this.session.store
          .getState()
          .vehicles.find((item) => item.id === vehicleId);
        if (!v) return;
        const priceInput = this.el.querySelector<HTMLInputElement>(
          `[data-online-price="${vehicleId}"]`,
        );
        const rawPrice = Number(priceInput?.value ?? v.askingPrice);
        const ok = this.session.showroom.setOnlineListing(
          vehicleId,
          !v.listedOnline,
          Number.isFinite(rawPrice) && rawPrice > 0 ? rawPrice : undefined,
        );
        this.sfx.play(ok ? 'click' : 'error');
        this.render();
      });
    });

    this.el.querySelectorAll<HTMLButtonElement>('[data-online-find]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const vehicleId = btn.dataset.onlineFind;
        if (!vehicleId) return;
        const v = this.session.store
          .getState()
          .vehicles.find((item) => item.id === vehicleId);
        if (!v) return;
        const priceInput = this.el.querySelector<HTMLInputElement>(
          `[data-online-price="${vehicleId}"]`,
        );
        const rawPrice = Number(priceInput?.value ?? v.askingPrice);
        if (Number.isFinite(rawPrice) && rawPrice > 0 && rawPrice !== v.askingPrice) {
          this.session.showroom.setOnlineListing(v.id, true, rawPrice);
        }
        const offer = this.session.showroom.generateOnlineOfferForVehicle(
          this.session.store.getState().vehicles.find((item) => item.id === vehicleId) ?? v,
        );
        if (!offer) {
          this.sfx.play('error');
          this.session.bus.emit('toast:show', {
            message: 'Pembeli Showroom sedang penuh untuk hari ini.',
            level: 'info',
          });
          return;
        }
        this.sfx.play('cash');
        this.session.bus.emit('toast:show', {
          message: `Order online masuk! ${offer.customerName} sedang berjalan ke Showroom.`,
          level: 'success',
        });
        this.render();
      });
    });
  }

  private bindHomeHandlers(): void {
    const openSocial = () => {
      this.sfx.play('click');
      this.session.socialCod.ensureListingsPopulated();
      this.screen = 'social_list';
      this.render();
    };
    this.el.querySelector('#phone-app-social')?.addEventListener('click', openSocial);
    this.el.querySelector('#phone-open-social-pill')?.addEventListener('click', openSocial);

    this.el.querySelector('#phone-app-online-sell')?.addEventListener('click', () => {
      this.sfx.play('click');
      this.screen = 'online_sell';
      this.render();
    });

    this.el.querySelectorAll<HTMLButtonElement>('[data-phone-app]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const view = btn.dataset.phoneApp as AppView;
        this.sfx.play('click');
        this.visible = false;
        this.el.style.display = 'none';
        this.callbacks.onOpenApp(view);
      });
    });

    this.el.querySelectorAll<HTMLButtonElement>('[data-phone-zone]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const zone = btn.dataset.phoneZone as QuickZoneId;
        this.sfx.play('click');
        this.visible = false;
        this.el.style.display = 'none';
        this.callbacks.onClose();
        this.callbacks.onTeleportZone(zone);
      });
    });

    this.el.querySelector('#phone-recall-btn')?.addEventListener('click', () => {
      this.sfx.play('repair');
      this.callbacks.onRecallParked();
      this.render();
    });
  }

  private bindSocialListHandlers(): void {
    this.el.querySelector('#phone-social-home')?.addEventListener('click', () => {
      this.sfx.play('click');
      this.screen = 'home';
      this.render();
    });

    this.el.querySelector('#phone-social-refresh')?.addEventListener('click', () => {
      this.sfx.play('click');
      this.session.socialCod.generateListings();
      this.render();
    });

    this.el.querySelectorAll<HTMLButtonElement>('[data-social-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.sfx.play('click');
        this.activeListingId = btn.dataset.socialId ?? null;
        this.screen = 'social_chat';
        this.render();
      });
    });
  }

  private bindSocialChatHandlers(listing: SocialCodListing): void {
    const threadEl = this.el.querySelector('#phone-chat-thread');
    if (threadEl) threadEl.scrollTop = threadEl.scrollHeight;

    this.el.querySelector('#phone-social-back')?.addEventListener('click', () => {
      this.sfx.play('click');
      this.screen = 'social_list';
      this.render();
    });

    const submitOffer = (offerVal: number) => {
      const res = this.session.socialCod.submitChatOffer(listing.id, offerVal);
      if (res.status === 'agreed') {
        this.sfx.play('cash');
      } else if (res.status === 'countered') {
        this.sfx.play('click');
      } else {
        this.sfx.play('error');
      }
      this.render();
    };

    this.el.querySelectorAll<HTMLButtonElement>('[data-offer-val]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = Number(btn.dataset.offerVal);
        if (val > 0) submitOffer(val);
      });
    });

    this.el.querySelector('#phone-send-offer')?.addEventListener('click', () => {
      const inp = this.el.querySelector<HTMLInputElement>('#phone-custom-offer');
      const val = Number(inp?.value ?? 0);
      submitOffer(val);
    });

    this.el.querySelector('#phone-schedule-cod')?.addEventListener('click', () => {
      const ok = this.session.socialCod.scheduleDirectCod(listing.id);
      this.sfx.play(ok ? 'cash' : 'error');
      this.render();
    });

    this.el.querySelector('#phone-cod-gps')?.addEventListener('click', () => {
      this.sfx.play('click');
      this.visible = false;
      this.el.style.display = 'none';
      this.callbacks.onClose();
      this.callbacks.onTeleportZone(getCodZoneId(listing.locationIndex));
    });

    this.el.querySelector('#phone-cod-cancel')?.addEventListener('click', () => {
      this.sfx.play('click');
      this.session.socialCod.cancelCodMeetup(listing.id);
      this.render();
    });
  }
}
