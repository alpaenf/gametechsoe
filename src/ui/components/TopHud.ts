import type { SoundEngine } from '@/audio/SoundEngine';
import type { GameSession } from '@/core/GameSession';
import type { AppView } from '@/core/Types';
import {
  canShowFullscreenControl,
  isCurrentlyFullscreen,
  toggleBrowserFullscreen,
} from '@/mobile/DisplayAndInstallService';
import { renderIcon } from '@/ui/icons';
import { renderPlayerPortrait } from '@/ui/components/PlayerProfileVisuals';
import { formatIDR } from '@/utils/format';
import type { DayTimeSnapshot } from '@/world/DayNightCycle';

export interface TopHudCallbacks {
  onTogglePhone: () => void;
  onBackToMenu: () => void;
  onOpenSettings: () => void;
  onNextDay: () => void;
  onShowIosFullscreenGuide?: () => void;
  onOpenProfile: () => void;
}

export class TopHud {
  private readonly el: HTMLElement;
  private readonly session: GameSession;
  private readonly sfx: SoundEngine;
  private readonly callbacks: TopHudCallbacks;
  private activeView: AppView = 'explore';
  private phoneOpen = false;
  private collapsed = false;
  private lastTimeSnap: DayTimeSnapshot = {
    hour: 7,
    formattedTime: '07:00',
    phase: 'Pagi',
    isNight: false,
  };

  constructor(
    session: GameSession,
    sfx: SoundEngine,
    callbacks: TopHudCallbacks,
  ) {
    this.session = session;
    this.sfx = sfx;
    this.callbacks = callbacks;

    this.el = document.createElement('header');
    this.el.id = 'top-hud';
    this.el.innerHTML = `
      <div class="hud-group">
        <button type="button" class="hud-brand" id="hud-menu-btn" title="Menu Utama">AUTO</button>
        <button type="button" class="hud-player-profile" id="hud-profile-btn" aria-label="Buka profil pemain">
          <span class="hud-player-avatar" id="hud-player-avatar"></span>
        </button>
        <span class="hud-stat money" id="hud-balance"></span>
        <span class="hud-stat rep" id="hud-rep"></span>
      </div>
      <div class="hud-group">
        <button type="button" class="btn btn-phone" id="hud-phone-btn" aria-label="Buka Smartphone Pemilik">
          ${renderIcon('smartphone', 16)}
          <span>Ponsel</span>
          <span class="nav-count" id="hud-phone-badge" style="display:none;">0</span>
        </button>
        <button type="button" class="btn btn-info" id="hud-next-day">${renderIcon('nextDay', 15)}<span>Hari +1</span></button>
        ${
          canShowFullscreenControl()
            ? `<button type="button" class="btn" id="hud-fullscreen-btn" aria-label="Layar Penuh" title="Layar Penuh">${renderIcon('maximize', 16)}</button>`
            : ''
        }
        <button type="button" class="btn" id="hud-sound-btn" aria-label="Suara">${renderIcon('soundOn', 16)}</button>
        <button type="button" class="btn" id="hud-settings-btn" aria-label="Pengaturan">${renderIcon('settings', 16)}</button>
        <button type="button" class="btn" id="hud-collapse-btn" aria-label="Tutup Bilah Atas" title="Tutup Bilah Atas">${renderIcon('chevronUp', 16)}</button>
      </div>
      <button type="button" class="hud-reopen-pill" id="hud-reopen-btn" aria-label="Buka Bilah Atas" title="Buka Menu Atas">
        ${renderIcon('chevronDown', 14)}
        <span>Menu</span>
        <span class="nav-count" id="hud-reopen-badge" style="display:none;">0</span>
      </button>
    `;

    this.el.querySelector('#hud-profile-btn')?.addEventListener('click', () => {
      this.sfx.play('click');
      this.callbacks.onOpenProfile();
    });


    this.el.querySelector('#hud-menu-btn')?.addEventListener('click', () => {
      this.sfx.play('click');
      this.callbacks.onBackToMenu();
    });

    this.el.querySelector('#hud-phone-btn')?.addEventListener('click', () => {
      this.sfx.play('click');
      this.callbacks.onTogglePhone();
    });

    this.el.querySelector('#hud-next-day')?.addEventListener('click', () => {
      this.sfx.play('click');
      this.callbacks.onNextDay();
    });

    this.el.querySelector('#hud-sound-btn')?.addEventListener('click', () => {
      this.session.store.update((draft) => {
        draft.settings.sound = !draft.settings.sound;
      }, 'settings:toggle_sound');
      this.sfx.enabled = this.session.store.getState().settings.sound;
      if (this.sfx.enabled) this.sfx.play('click');
      this.refresh();
    });

    this.el.querySelector('#hud-settings-btn')?.addEventListener('click', () => {
      this.sfx.play('click');
      this.callbacks.onOpenSettings();
    });

    this.el.querySelector('#hud-collapse-btn')?.addEventListener('click', () => {
      this.sfx.play('click');
      this.setCollapsed(true);
    });

    this.el.querySelector('#hud-reopen-btn')?.addEventListener('click', () => {
      this.sfx.play('click');
      this.setCollapsed(false);
    });

    const fsBtn = this.el.querySelector<HTMLButtonElement>('#hud-fullscreen-btn');
    if (fsBtn) {
      fsBtn.addEventListener('click', () => {
        this.sfx.play('click');
        const mode = toggleBrowserFullscreen();
        this.refreshFullscreenButton();
        if (mode === 'ios_guide') {
          this.callbacks.onShowIosFullscreenGuide?.();
        }
      });
      const syncFsIcon = () => this.refreshFullscreenButton();
      document.addEventListener('fullscreenchange', syncFsIcon);
      document.addEventListener('webkitfullscreenchange', syncFsIcon);
      this.refreshFullscreenButton();
    }
  }

  private refreshFullscreenButton(): void {
    const fsBtn = this.el.querySelector<HTMLButtonElement>('#hud-fullscreen-btn');
    if (!fsBtn) return;
    const active = isCurrentlyFullscreen();
    fsBtn.classList.toggle('active', active);
    fsBtn.setAttribute('aria-label', active ? 'Keluar Layar Penuh' : 'Layar Penuh');
    fsBtn.setAttribute('title', active ? 'Keluar Layar Penuh' : 'Layar Penuh');
    fsBtn.innerHTML = renderIcon(active ? 'minimize' : 'maximize', 16);
  }

  setCollapsed(collapsed: boolean): void {
    this.collapsed = collapsed;
    this.el.classList.toggle('is-collapsed', collapsed);
    this.el.parentElement?.classList.toggle('hud-collapsed', collapsed);
  }

  isCollapsed(): boolean {
    return this.collapsed;
  }

  getElement(): HTMLElement {
    return this.el;
  }

  setActiveState(view: AppView, phoneOpen: boolean): void {
    this.activeView = view;
    this.phoneOpen = phoneOpen;
    const phoneBtn = this.el.querySelector<HTMLButtonElement>('#hud-phone-btn');
    if (phoneBtn) {
      phoneBtn.classList.toggle('active', phoneOpen || view !== 'explore');
    }
  }

  updateTime(snap: DayTimeSnapshot): void {
    this.lastTimeSnap = snap;
  }

  refresh(): void {
    const state = this.session.store.getState();
    const balEl = this.el.querySelector<HTMLElement>('#hud-balance');
    const repEl = this.el.querySelector('#hud-rep');
    const sndEl = this.el.querySelector('#hud-sound-btn');
    const profileBtn = this.el.querySelector<HTMLButtonElement>('#hud-profile-btn');
    const profileAvatar = this.el.querySelector<HTMLElement>('#hud-player-avatar');

    if (profileBtn) {
      profileBtn.setAttribute('aria-label', `Buka profil pemain ${state.playerProfile.name}`);
      profileBtn.title = `Profil ${state.playerProfile.name}`;
    }
    if (profileAvatar) {
      profileAvatar.innerHTML = renderPlayerPortrait(
        state.playerProfile.gender,
        state.playerProfile.character,
      );
    }
    if (balEl) {
      balEl.textContent = formatIDR(state.balance);
      balEl.classList.toggle('is-debt', state.balance < 0);
      balEl.title = state.balance < 0 ? 'Saldo minus · utang operasional' : 'Saldo kas';
    }
    if (repEl) {
      repEl.innerHTML = `${renderIcon('star', 13)}<span>Reputasi · ${state.reputation.toFixed(1)}</span>`;
    }
    this.updateTime(this.lastTimeSnap);
    if (sndEl) {
      sndEl.innerHTML = renderIcon(
        state.settings.sound ? 'soundOn' : 'soundOff',
        16,
      );
    }

    const totalNotices =
      state.offers.length +
      state.vehicles.filter((v) => v.location === 'workshop').length;
    const phoneBadge = this.el.querySelector<HTMLElement>('#hud-phone-badge');
    if (phoneBadge) {
      phoneBadge.style.display = totalNotices > 0 ? 'inline-block' : 'none';
      phoneBadge.textContent = String(totalNotices);
    }
    const reopenBadge = this.el.querySelector<HTMLElement>('#hud-reopen-badge');
    if (reopenBadge) {
      reopenBadge.style.display = totalNotices > 0 ? 'inline-block' : 'none';
      reopenBadge.textContent = String(totalNotices);
    }

    this.setActiveState(this.activeView, this.phoneOpen);
  }
}
