import type { SoundEngine } from '@/audio/SoundEngine';
import type { GameSession } from '@/core/GameSession';
import type { Vehicle } from '@/core/Types';
import {
  calcOverallCondition,
  calcRestoredEstimate,
} from '@/economy/ValuationService';
import type { ModalManager } from '@/ui/components/ModalManager';
import { renderIcon } from '@/ui/icons';
import { formatIDR, getConditionTier } from '@/utils/format';
import { DEEP_INSPECTION_FEE } from '@/vehicles/InspectionService';
import type { NpcAnimationMood } from '@/world/CharacterMesh';

export interface NeighborhoodModalHooks {
  onTestDrive?: (vehicle: Vehicle) => void;
  onMoodChange?: (mood: NpcAnimationMood) => void;
  onSpeechChange?: (speakerName: string, message: string, mood: NpcAnimationMood) => void;
  onClosed?: () => void;
}

export function openNeighborhoodOfferModal(
  listingId: string,
  session: GameSession,
  sfx: SoundEngine,
  modal: ModalManager,
  onBought: (mode?: 'workshop' | 'drive_home') => void,
  hooks: NeighborhoodModalHooks = {},
): void {
  let bubbleMood: 'talking' | 'happy' | 'annoyed' = 'talking';
  let dealState: { ownerName: string; vehicleName: string; finalPrice: number } | null = null;

  const showDealCelebration = (
    ownerName: string,
    vehicleName: string,
    finalPrice: number,
  ) => {
    dealState = { ownerName, vehicleName, finalPrice };
    bubbleMood = 'happy';
    hooks.onMoodChange?.('happy');
    sfx.play('cash');
    renderModal();
  };

  const renderModal = () => {
    if (dealState) {
      hooks.onSpeechChange?.(
        `${dealState.ownerName} · Pemilik`,
        'Sepakat, silakan bawa unitnya!',
        'happy',
      );
      const dealCard = modal.open(
        `
        <div class="modal-header">
          <div class="modal-title text-high">Kesepakatan Pembelian!</div>
        </div>
        <div class="kpi-tile neg-bubble happy" style="padding:10px;margin-bottom:10px;">
          <strong style="display:block;font-size:13px;margin-bottom:3px;">${dealState.ownerName}: "Sepakat, silakan bawa unitnya!"</strong>
          <div class="panel-sub">${dealState.vehicleName} dibeli seharga <strong class="text-high">${formatIDR(dealState.finalPrice)}</strong>.</div>
        </div>
        <div class="menu-row-2">
          <button type="button" class="btn btn-primary" id="nbr-deliver-ws">Kirim ke Bengkel</button>
          <button type="button" class="btn btn-info" id="nbr-deliver-drive">${renderIcon('wheel', 14)}<span>Kendarai ke Bengkel</span></button>
        </div>
      `,
        hooks.onClosed,
        { dockSide: true },
      );
      dealCard.querySelector('#nbr-deliver-ws')?.addEventListener('click', () => {
        sfx.play('click');
        modal.close();
        onBought('workshop');
      });
      dealCard.querySelector('#nbr-deliver-drive')?.addEventListener('click', () => {
        sfx.play('click');
        modal.close();
        onBought('drive_home');
      });
      return;
    }

    const state = session.store.getState();
    const listing = state.neighborhoodListings.find((n) => n.id === listingId);
    if (!listing) {
      hooks.onClosed?.();
      modal.close();
      return;
    }

    const v = listing.vehicle;
    const fullyInspected = session.inspection.isFullyInspected(v);
    const views = session.inspection.getComponentViews(v);
    const overall = calcOverallCondition(v.cond, v.category);
    const restoredEst = calcRestoredEstimate(v);
    const canAffordAsk = state.balance >= listing.askingPrice;
    const canAffordInspect = state.balance >= DEEP_INSPECTION_FEE;
    const garageFull = !session.inventory.hasGarageSpace();

    const patienceHtml = Array.from({ length: 4 }, (_, idx) => {
      const filled = idx < Math.max(0, listing.patience);
      return `<span class="patience-dot ${filled ? 'filled' : ''}"></span>`;
    }).join('');

    const offerMinus1 = Math.max(2_000_000, listing.askingPrice - 1_000_000);
    const offerMinus2 = Math.max(2_000_000, listing.askingPrice - 2_500_000);
    const offerMinus4 = Math.max(2_000_000, listing.askingPrice - 4_000_000);

    hooks.onSpeechChange?.(
      `${listing.ownerName} · ${listing.ownerPersonality}`,
      listing.note,
      bubbleMood,
    );

    const card = modal.open(
      `
      <div class="modal-header">
        <div>
          <div class="modal-title">${v.name} (${v.year})</div>
          <div class="panel-sub" style="display:flex;align-items:center;gap:5px;">
            <span>${listing.ownerName} · Sabar:</span>
            <span class="patience-dots">${patienceHtml}</span>
          </div>
        </div>
        <button type="button" class="modal-close" id="nbr-close" aria-label="Tutup">${renderIcon('close', 16)}</button>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px 10px;">
        ${views
          .slice(0, 6)
          .map((comp) => {
            const tier =
              comp.value === null ? 'unknown' : getConditionTier(comp.value);
            return `
              <div style="font-size:11px;">
                <div style="display:flex;justify-content:space-between;margin-bottom:2px;">
                  <span>${comp.label}</span>
                  <strong class="${comp.value === null ? 'panel-sub' : `text-${tier}`}">
                    ${comp.value === null ? '?' : `${comp.value}%`}
                  </strong>
                </div>
                <div class="bar-track"><div class="bar-fill ${tier}" style="width:${comp.value ?? 100}%"></div></div>
              </div>
            `;
          })
          .join('')}
      </div>

      <div class="menu-row-2">
        ${
          !fullyInspected
            ? `<button type="button" class="btn btn-info" id="nbr-inspect" ${canAffordInspect ? '' : 'disabled'}>
                Cek Mesin (${formatIDR(DEEP_INSPECTION_FEE)})
              </button>`
            : `<div class="panel-sub" style="display:flex;align-items:center;">Kondisi: <strong class="text-high" style="margin-left:4px;">${overall}%</strong></div>`
        }
        <button type="button" class="btn" id="nbr-testdrive">${renderIcon('wheel', 14)}<span>Test Drive</span></button>
      </div>

      <div class="kpi-row" style="grid-template-columns:1fr 1fr;margin-bottom:0;gap:6px;">
        <div class="kpi-tile" style="padding:7px;">
          <div class="kpi-label">Harga Pemilik</div>
          <div style="font-size:13px;font-weight:800;color:#fbbf24;margin-top:2px;">${formatIDR(listing.askingPrice)}</div>
          <div class="kpi-note">Est. ${formatIDR(restoredEst)}</div>
        </div>
        <div class="kpi-tile" style="padding:7px;">
          <div class="kpi-label">Saldo Anda</div>
          <div style="font-size:13px;font-weight:800;margin-top:2px;" class="text-high">${formatIDR(state.balance)}</div>
        </div>
      </div>

      <div>
        <div style="display:flex;gap:6px;margin-bottom:6px;">
          <input type="number" id="nbr-input" class="input-control" min="1000000" step="500000" value="${offerMinus2}" />
          <button type="button" class="btn btn-primary" id="nbr-offer-btn" ${garageFull ? 'disabled' : ''}>Tawar</button>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:5px;">
          <button type="button" class="btn" data-nbr-preset="${offerMinus4}">-4 Jt</button>
          <button type="button" class="btn" data-nbr-preset="${offerMinus2}">-2.5 Jt</button>
          <button type="button" class="btn" data-nbr-preset="${offerMinus1}">-1 Jt</button>
        </div>
      </div>

      <button type="button" class="btn btn-positive btn-block" id="nbr-accept-ask" ${!canAffordAsk || garageFull ? 'disabled' : ''}>
        ${garageFull ? 'Garasi Penuh' : `Beli (${formatIDR(listing.askingPrice)})`}
      </button>
    `,
      hooks.onClosed,
      { dockSide: true },
    );

    card.querySelector('#nbr-close')?.addEventListener('click', () => modal.close());

    card.querySelector('#nbr-testdrive')?.addEventListener('click', () => {
      sfx.play('click');
      modal.close();
      hooks.onTestDrive?.(v);
    });

    card.querySelector('#nbr-inspect')?.addEventListener('click', () => {
      if (session.inspection.runDeepInspection(v.id)) {
        sfx.play('repair');
        renderModal();
      } else {
        sfx.play('error');
      }
    });

    card.querySelectorAll<HTMLButtonElement>('[data-nbr-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = Number(btn.dataset.nbrPreset);
        const input = card.querySelector<HTMLInputElement>('#nbr-input');
        if (input && Number.isFinite(val)) {
          input.value = String(val);
        }
        sfx.play('click');
      });
    });

    card.querySelector('#nbr-offer-btn')?.addEventListener('click', () => {
      const val = Number(
        card.querySelector<HTMLInputElement>('#nbr-input')?.value ?? 0,
      );
      const res = session.neighborhood.submitBuyOffer(listing.id, val);
      if (res.status === 'bought') {
        showDealCelebration(listing.ownerName, v.name, res.finalPrice);
      } else if (res.status === 'rejected') {
        hooks.onMoodChange?.('annoyed');
        sfx.play('error');
        modal.close();
      } else if (res.status === 'countered') {
        bubbleMood = 'annoyed';
        hooks.onMoodChange?.('annoyed');
        sfx.play('click');
        renderModal();
        window.setTimeout(() => hooks.onMoodChange?.('talking'), 800);
      } else {
        sfx.play('error');
      }
    });

    card.querySelector('#nbr-accept-ask')?.addEventListener('click', () => {
      const res = session.neighborhood.acceptAskingPrice(listing.id);
      if (res.status === 'bought') {
        showDealCelebration(listing.ownerName, v.name, res.finalPrice);
      } else {
        sfx.play('error');
      }
    });
  };

  hooks.onMoodChange?.('talking');
  renderModal();
}
