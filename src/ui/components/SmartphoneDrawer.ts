import type { SoundEngine } from '@/audio/SoundEngine';
import type { GameSession } from '@/core/GameSession';
import type { AppView } from '@/core/Types';
import { renderIcon, type IconName } from '@/ui/icons';
import { formatIDR } from '@/utils/format';
import type { DayTimeSnapshot } from '@/world/DayNightCycle';

export type QuickZoneId =
  | 'workshop'
  | 'showroom'
  | 'market'
  | 'parts'
  | 'neighborhood'
  | 'auction'
  | 'dealer_moto'
  | 'dealer_truck'
  | 'dealer_bus';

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
  { id: 'workshop', label: 'Bengkel' },
  { id: 'showroom', label: 'Showroom' },
  { id: 'market', label: 'Pasar Mobil' },
  { id: 'parts', label: 'Toko Part' },
  { id: 'neighborhood', label: 'Perumahan' },
  { id: 'auction', label: 'Lelang Sitaan' },
  { id: 'dealer_moto', label: 'Dealer Motor' },
  { id: 'dealer_truck', label: 'Dealer Truk' },
  { id: 'dealer_bus', label: 'Dealer Bus' },
];

/**
 * In-game owner Smartphone overlay uniting business apps and GPS quick travel,
 * keeping the 3D simulator HUD clean and immersive on mobile landscape screens.
 */
export class SmartphoneDrawer {
  private readonly el: HTMLElement;
  private readonly session: GameSession;
  private readonly sfx: SoundEngine;
  private readonly callbacks: SmartphoneCallbacks;
  private visible = false;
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
    this.visible = true;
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

  private render(): void {
    const state = this.session.store.getState();
    const srOffers = state.offers.length;
    const wsUnits = state.vehicles.filter((v) => v.location === 'workshop').length;
    const parkedCount = this.callbacks.getParkedCount();

    const queueText =
      srOffers > 0
        ? `${srOffers} pembeli menunggu di Showroom — ketuk untuk nego`
        : wsUnits > 0
          ? `${wsUnits} unit di Bengkel siap diservis — ketuk untuk buka`
          : '';
    const queueTarget: AppView = srOffers > 0 ? 'showroom' : 'workshop';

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
              ${renderIcon(state.settings.sound ? 'soundOn' : 'soundOff', 14)}
            </button>
            <button type="button" class="phone-mini-btn" id="phone-close-btn" aria-label="Tutup Ponsel">
              ${renderIcon('close', 14)}
            </button>
          </div>
        </div>

        <div class="phone-screen-scroll">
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
                ? `<button type="button" class="phone-queue-pill" data-phone-app="${queueTarget}">${queueText}</button>`
                : ''
            }
          </div>

          <div class="phone-section-label">Aplikasi Showroom</div>
          <div class="phone-app-grid">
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
        </div>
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
}
