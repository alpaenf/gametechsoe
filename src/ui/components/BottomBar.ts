import type { SoundEngine } from '@/audio/SoundEngine';
import type { GameSession } from '@/core/GameSession';
import type { Vehicle } from '@/core/Types';
import { calcOverallCondition } from '@/economy/ValuationService';
import { getConditionTier } from '@/utils/format';

import { renderIcon } from '@/ui/icons';

export interface BottomBarCallbacks {
  onSelectVehicle: (vehicleId: string) => void;
  onOpenPhone: () => void;
  onReturnToWalk: () => void;
}

export class BottomBar {
  private readonly el: HTMLElement;
  private readonly session: GameSession;
  private readonly sfx: SoundEngine;
  private readonly callbacks: BottomBarCallbacks;

  constructor(
    session: GameSession,
    sfx: SoundEngine,
    callbacks: BottomBarCallbacks,
  ) {
    this.session = session;
    this.sfx = sfx;
    this.callbacks = callbacks;

    this.el = document.createElement('footer');
    this.el.id = 'bottom-bar';
  }

  getElement(): HTMLElement {
    return this.el;
  }

  render(
    mode: 'workshop' | 'showroom' | 'other',
    selectedVehicleId: string | null,
  ): void {
    const state = this.session.store.getState();
    const list: Vehicle[] =
      mode === 'showroom'
        ? state.vehicles.filter((v) => v.location === 'showroom')
        : mode === 'workshop'
          ? state.vehicles
          : [];

    const stripHtml =
      list.length > 0
        ? `
      <div class="vehicle-strip" aria-label="Pilih Kendaraan">
        ${list
          .map((v) => {
            const overall = calcOverallCondition(v.cond, v.category);
            const tier = getConditionTier(overall);
            return `
              <button type="button" class="v-chip ${v.id === selectedVehicleId ? 'active' : ''}" data-pick-veh="${v.id}">
                <div style="display:flex;justify-content:space-between;gap:8px;font-size:12px;font-weight:700;">
                  <span>${v.name}</span>
                  <span class="text-${tier}">${overall}%</span>
                </div>
                <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--text-secondary);margin-top:2px;">
                  <span>${v.label}</span>
                  <span>${v.location === 'showroom' ? 'Showroom' : 'Bengkel'}</span>
                </div>
              </button>
            `;
          })
          .join('')}
      </div>
    `
        : '<div></div>';

    this.el.innerHTML = `
      ${stripHtml}
      <div class="cam-controls">
        <button type="button" class="btn" id="bar-open-phone">${renderIcon('smartphone', 15)}<span>Menu HP</span></button>
        <button type="button" class="btn btn-primary" id="bar-back-walk">${renderIcon('close', 15)}<span>Jalan 3D</span></button>
      </div>
    `;

    this.el.querySelectorAll<HTMLButtonElement>('[data-pick-veh]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.pickVeh;
        if (!id) return;
        this.sfx.play('click');
        this.callbacks.onSelectVehicle(id);
      });
    });

    this.el.querySelector('#bar-open-phone')?.addEventListener('click', () => {
      this.sfx.play('click');
      this.callbacks.onOpenPhone();
    });

    this.el.querySelector('#bar-back-walk')?.addEventListener('click', () => {
      this.sfx.play('click');
      this.callbacks.onReturnToWalk();
    });
  }
}
