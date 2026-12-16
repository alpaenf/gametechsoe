import type { SoundEngine } from '@/audio/SoundEngine';
import type { GameSession } from '@/core/GameSession';
import type { Vehicle } from '@/core/Types';
import {
  calcMarketValue,
  calcOverallCondition,
  calcRestoredEstimate,
} from '@/economy/ValuationService';
import type { ModalManager } from '@/ui/components/ModalManager';
import { renderIcon } from '@/ui/icons';
import { formatIDR, getConditionTier } from '@/utils/format';
import { DEEP_INSPECTION_FEE } from '@/vehicles/InspectionService';
import type { NpcAnimationMood } from '@/world/CharacterMesh';

export interface InspectionModalHooks {
  onMoodChange?: (mood: NpcAnimationMood) => void;
  onClosed?: () => void;
}

export function openInspectionModal(
  vehicleId: string,
  session: GameSession,
  sfx: SoundEngine,
  modal: ModalManager,
  onPurchased: () => void,
  onClosed: () => void,
  onTestDrive?: (vehicle: Vehicle) => void,
  hooks: InspectionModalHooks = {},
): void {
  let bubbleMood: 'talking' | 'happy' | 'annoyed' = 'talking';
  let dealState: { sellerName: string; vehicleName: string; finalPrice: number } | null = null;

  const handleCloseCleanup = () => {
    hooks.onClosed?.();
    onClosed();
  };

  const showDealCelebration = (
    sellerName: string,
    vehicleName: string,
    finalPrice: number,
  ) => {
    dealState = { sellerName, vehicleName, finalPrice };
    bubbleMood = 'happy';
    hooks.onMoodChange?.('happy');
    sfx.play('cash');
    renderContent();
    window.setTimeout(() => {
      modal.close();
      onPurchased();
    }, 800);
  };

  const renderContent = () => {
    if (dealState) {
      modal.open(
        `
        <div class="modal-header">
          <div class="modal-title text-high">Deal Tercapai!</div>
        </div>
        <div class="kpi-tile neg-bubble happy" style="padding:14px;">
          <strong style="display:block;font-size:14.5px;margin-bottom:4px;">${dealState.sellerName}: "Siap bos, bungkus bawa ke bengkel!"</strong>
          <div class="panel-sub">${dealState.vehicleName} berhasil Anda beli seharga <strong class="text-high">${formatIDR(dealState.finalPrice)}</strong>.</div>
        </div>
      `,
        handleCloseCleanup,
      );
      return;
    }

    const neg = session.marketplace.getOrInitNegotiation(vehicleId);
    const state = session.store.getState();
    const v: Vehicle | undefined = state.marketListings.find(
      (item) => item.id === vehicleId,
    );
    if (!v || !neg) {
      handleCloseCleanup();
      modal.close();
      return;
    }

    const views = session.inspection.getComponentViews(v);
    const fullyInspected = session.inspection.isFullyInspected(v);
    const overall = calcOverallCondition(v.cond, v.category);
    const fairNow = calcMarketValue(v);
    const restoredEst = calcRestoredEstimate(v);
    const canAffordBuy = state.balance >= v.askingPrice;
    const canAffordInspect = state.balance >= DEEP_INSPECTION_FEE;
    const garageFull = !session.inventory.hasGarageSpace();
    const estRepair = fullyInspected
      ? session.inspection.estimateRepairCost(v, session.spareparts.getToolDiscount())
      : null;

    const patienceHtml = Array.from({ length: 3 }, (_, idx) => {
      const filled = idx < Math.max(0, neg.patience);
      return `<span class="patience-dot ${filled ? 'filled' : ''}"></span>`;
    }).join('');

    const moodClass =
      bubbleMood === 'annoyed'
        ? 'annoyed'
        : bubbleMood === 'happy'
          ? 'happy'
          : '';

    const offer5 = Math.max(2_000_000, Math.round((v.askingPrice * 0.95) / 500_000) * 500_000);
    const offer10 = Math.max(2_000_000, Math.round((v.askingPrice * 0.9) / 500_000) * 500_000);
    const offer15 = Math.max(2_000_000, Math.round((v.askingPrice * 0.85) / 500_000) * 500_000);
    const canHaggle = neg.patience > 0;

    const card = modal.open(
      `
      <div class="modal-header">
        <div>
          <div class="modal-title">${v.name} (${v.year})</div>
          <div class="panel-sub">${v.brand} · ${v.label} · ${v.mileage.toLocaleString('id-ID')} km</div>
        </div>
        <div class="patience-dots" title="Kesabaran Penjual">
          <span>${neg.sellerName} · Sabar:</span>
          ${patienceHtml}
          <button type="button" class="modal-close" id="ins-close" aria-label="Tutup" style="margin-left:8px;">${renderIcon('close', 16)}</button>
        </div>
      </div>

      <div class="kpi-tile neg-bubble ${moodClass}" style="padding:10px 12px;">
        <div style="font-size:12.5px;font-weight:700;">"${neg.lastReply ?? `Saya buka harga di ${formatIDR(v.askingPrice)}, silakan tawar.`}"</div>
        <div class="panel-sub" style="margin-top:2px;">${neg.sellerName} · ${neg.sellerStyle}</div>
      </div>

      <div style="display:flex;flex-direction:column;gap:7px;">
        ${views
          .map((comp) => {
            const tier =
              comp.value === null ? 'unknown' : getConditionTier(comp.value);
            const width = comp.value === null ? 100 : comp.value;
            return `
              <div>
                <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:2px;">
                  <span>${comp.label}</span>
                  <strong class="${comp.value === null ? 'panel-sub' : `text-${tier}`}">
                    ${comp.value === null ? 'Tersembunyi (Perlu Cek)' : `${comp.value}% (${comp.statusText})`}
                  </strong>
                </div>
                <div class="bar-track">
                  <div class="bar-fill ${tier}" style="width:${width}%"></div>
                </div>
              </div>
            `;
          })
          .join('')}
      </div>

      ${
        !fullyInspected
          ? `
        <button type="button" class="btn btn-info btn-block" id="ins-deep-btn" ${canAffordInspect ? '' : 'disabled'}>
          Inspeksi Mendalam (${formatIDR(DEEP_INSPECTION_FEE)}) — Ungkap Mesin &amp; Risiko Tersembunyi
        </button>
      `
          : `
        <div class="kpi-tile" style="padding:9px 12px;">
          <div class="kpi-label">Hasil Inspeksi Lengkap (${overall}%)</div>
          <div style="font-size:12.5px;margin-top:2px;">
            Perkiraan Biaya Restorasi Penuh: <strong class="text-mid">${formatIDR(estRepair ?? 0)}</strong>
          </div>
        </div>
      `
      }

      <div class="kpi-row" style="margin-bottom:0;">
        <div class="kpi-tile">
          <div class="kpi-label">Harga Penjual</div>
          <div class="kpi-val ${canAffordBuy ? 'text-high' : 'text-low'}">${formatIDR(v.askingPrice)}</div>
          <div class="kpi-note">Saldo Anda: ${formatIDR(state.balance)}</div>
        </div>
        <div class="kpi-tile">
          <div class="kpi-label">Est. Nilai Restorasi</div>
          <div class="kpi-val" style="color:#93c5fd;">${formatIDR(restoredEst)}</div>
          <div class="kpi-note">Nilai wajar saat ini: ${fullyInspected ? formatIDR(fairNow) : 'Perlu inspeksi'}</div>
        </div>
      </div>

      <div class="upgrade-row" style="padding:10px 12px;gap:8px;">
        <div class="kpi-label">Nego Harga ke Penjual</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button type="button" class="btn" data-ins-quick="${offer5}" ${!canHaggle || garageFull ? 'disabled' : ''}>-5% (${formatIDR(offer5)})</button>
          <button type="button" class="btn" data-ins-quick="${offer10}" ${!canHaggle || garageFull ? 'disabled' : ''}>-10% (${formatIDR(offer10)})</button>
          <button type="button" class="btn" data-ins-quick="${offer15}" ${!canHaggle || garageFull ? 'disabled' : ''}>-15% (${formatIDR(offer15)})</button>
        </div>
        <div style="display:flex;gap:8px;">
          <input type="number" id="ins-offer-input" class="input-control" step="500000" min="1000000" value="${offer10}" ${!canHaggle ? 'disabled' : ''} />
          <button type="button" class="btn btn-info" id="ins-offer-btn" ${!canHaggle || garageFull ? 'disabled' : ''}>
            ${canHaggle ? 'Tawar' : 'Harga Pas'}
          </button>
        </div>
      </div>

      <div class="menu-row-2">
        ${
          onTestDrive
            ? `<button type="button" class="btn" id="ins-testdrive">${renderIcon('wheel', 15)}<span>Test Drive (15 dtk)</span></button>`
            : '<button type="button" class="btn" id="ins-cancel">Tutup</button>'
        }
        <button type="button" class="btn btn-primary" id="ins-buy" ${!canAffordBuy || garageFull ? 'disabled' : ''}>
          ${garageFull ? 'Garasi Penuh' : !canAffordBuy ? 'Saldo Kurang' : `Beli (${formatIDR(v.askingPrice)})`}
        </button>
      </div>
    `,
      handleCloseCleanup,
    );

    const submitOffer = (amount: number) => {
      const res = session.marketplace.submitBuyOffer(v.id, amount);
      if (res.status === 'bought') {
        showDealCelebration(neg.sellerName, v.name, res.finalPrice);
      } else if (res.status === 'countered') {
        bubbleMood = res.patienceLeft <= 1 ? 'annoyed' : 'talking';
        hooks.onMoodChange?.(bubbleMood);
        sfx.play('click');
        renderContent();
      } else if (res.status === 'locked') {
        bubbleMood = 'annoyed';
        hooks.onMoodChange?.('annoyed');
        sfx.play('error');
        renderContent();
      } else {
        sfx.play('error');
      }
    };

    card.querySelector('#ins-close')?.addEventListener('click', () => modal.close());
    card.querySelector('#ins-cancel')?.addEventListener('click', () => modal.close());
    card.querySelector('#ins-testdrive')?.addEventListener('click', () => {
      sfx.play('click');
      modal.close();
      onTestDrive?.(v);
    });

    card.querySelector('#ins-deep-btn')?.addEventListener('click', () => {
      if (session.inspection.runDeepInspection(v.id)) {
        sfx.play('repair');
        renderContent();
      } else {
        sfx.play('error');
      }
    });

    card.querySelectorAll<HTMLButtonElement>('[data-ins-quick]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = Number(btn.dataset.insQuick);
        if (Number.isFinite(val)) {
          submitOffer(val);
        }
      });
    });

    card.querySelector('#ins-offer-btn')?.addEventListener('click', () => {
      const input = card.querySelector<HTMLInputElement>('#ins-offer-input');
      const val = Number(input?.value ?? 0);
      submitOffer(val);
    });

    card.querySelector('#ins-buy')?.addEventListener('click', () => {
      const bought = session.marketplace.buyVehicle(v.id);
      if (bought) {
        showDealCelebration(neg.sellerName, bought.name, bought.purchasePrice);
      } else {
        sfx.play('error');
      }
    });
  };

  renderContent();
}
