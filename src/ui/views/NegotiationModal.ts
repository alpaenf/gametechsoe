import type { SoundEngine } from '@/audio/SoundEngine';
import type { GameSession } from '@/core/GameSession';
import type { ModalManager } from '@/ui/components/ModalManager';
import { renderIcon } from '@/ui/icons';
import { formatIDR } from '@/utils/format';
import type { NpcAnimationMood } from '@/world/CharacterMesh';

export interface NegotiationModalHooks {
  onMoodChange?: (mood: NpcAnimationMood) => void;
  onClosed?: () => void;
}

export function openNegotiationModal(
  offerId: string,
  session: GameSession,
  sfx: SoundEngine,
  modal: ModalManager,
  onSettled: () => void,
  hooks: NegotiationModalHooks = {},
): void {
  let bubbleMood: 'talking' | 'happy' | 'annoyed' = 'talking';
  let dealState: { customerName: string; vehicleName: string; finalPrice: number } | null = null;

  const showDealCelebration = (
    customerName: string,
    vehicleName: string,
    finalPrice: number,
  ) => {
    dealState = { customerName, vehicleName, finalPrice };
    bubbleMood = 'happy';
    hooks.onMoodChange?.('happy');
    sfx.play('cash');
    renderModal();
    window.setTimeout(() => {
      modal.close();
      onSettled();
    }, 850);
  };

  const renderModal = () => {
    if (dealState) {
      modal.open(
        `
        <div class="modal-header">
          <div class="modal-title text-high">Kesepakatan Tercapai!</div>
        </div>
        <div class="kpi-tile neg-bubble happy" style="padding:14px;">
          <strong style="display:block;font-size:14.5px;margin-bottom:4px;">${dealState.customerName}: "Deal! Saya ambil!"</strong>
          <div class="panel-sub">${dealState.vehicleName} resmi terjual seharga <strong class="text-high">${formatIDR(dealState.finalPrice)}</strong>. Menyiapkan dokumen...</div>
        </div>
      `,
        hooks.onClosed,
      );
      return;
    }

    const state = session.store.getState();
    const off = state.offers.find((o) => o.id === offerId);
    const v = off
      ? state.vehicles.find((x) => x.id === off.vehicleId)
      : undefined;

    if (!off || !v) {
      hooks.onClosed?.();
      modal.close();
      onSettled();
      return;
    }

    const midCounter = Math.min(
      v.askingPrice,
      Math.max(
        off.offerPrice + 500_000,
        Math.round(((off.offerPrice + v.askingPrice) / 2) / 500_000) * 500_000,
      ),
    );
    const bumpOne = off.offerPrice + 1_000_000;
    const patienceHtml = Array.from({ length: 4 }, (_, idx) => {
      const filled = idx < Math.max(0, off.patience);
      return `<span class="patience-dot ${filled ? 'filled' : ''}"></span>`;
    }).join('');

    const moodClass =
      bubbleMood === 'annoyed'
        ? 'annoyed'
        : bubbleMood === 'happy'
          ? 'happy'
          : '';

    const card = modal.open(
      `
      <div class="modal-header">
        <div>
          <div class="modal-title">Negosiasi: ${off.customerName}</div>
          <div class="panel-sub" style="display:flex;align-items:center;gap:6px;">
            <span>${off.customerType} · Kesabaran:</span>
            <span class="patience-dots" aria-label="Kesabaran ${off.patience} dari 4">${patienceHtml}</span>
          </div>
        </div>
        <button type="button" class="modal-close" id="neg-close" aria-label="Tutup">${renderIcon('close', 16)}</button>
      </div>

      <div class="kpi-tile neg-bubble ${moodClass}" style="padding:12px;">
        <div style="font-size:13px;line-height:1.5;">"${off.note}"</div>
      </div>

      <div class="kpi-row" style="grid-template-columns:repeat(3,1fr);margin-bottom:0;">
        <div class="kpi-tile" style="padding:10px;">
          <div class="kpi-label">Modal Anda</div>
          <div style="font-size:13px;font-weight:800;margin-top:3px;">${formatIDR(v.invested)}</div>
        </div>
        <div class="kpi-tile" style="padding:10px;">
          <div class="kpi-label">Harga Minta</div>
          <div style="font-size:13px;font-weight:800;margin-top:3px;color:#fbbf24;">${formatIDR(v.askingPrice)}</div>
        </div>
        <div class="kpi-tile" style="padding:10px;">
          <div class="kpi-label">Tawaran Pembeli</div>
          <div style="font-size:13px;font-weight:800;margin-top:3px;" class="text-high">${formatIDR(off.offerPrice)}</div>
        </div>
      </div>

      <div>
        <label class="panel-sub" for="neg-input" style="display:block;margin-bottom:6px;">
          Ajukan Harga Balasan (IDR):
        </label>
        <div style="display:flex;gap:8px;margin-bottom:8px;">
          <input type="number" id="neg-input" class="input-control" min="500000" step="500000" value="${midCounter}" />
          <button type="button" class="btn btn-info" id="neg-counter-btn">Tawar</button>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;">
          <button type="button" class="btn" data-preset="${bumpOne}">+1 Juta (${formatIDR(bumpOne)})</button>
          <button type="button" class="btn" data-preset="${midCounter}">Tengah (${formatIDR(midCounter)})</button>
          <button type="button" class="btn" data-preset="${v.askingPrice}">Harga Minta</button>
        </div>
      </div>

      <div class="menu-row-2">
        <button type="button" class="btn btn-danger" id="neg-decline">Tolak Tawaran</button>
        <button type="button" class="btn btn-positive" id="neg-accept">Terima (${formatIDR(off.offerPrice)})</button>
      </div>
    `,
      hooks.onClosed,
    );

    card.querySelector('#neg-close')?.addEventListener('click', () => modal.close());

    card.querySelectorAll<HTMLButtonElement>('[data-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = Number(btn.dataset.preset);
        const input = card.querySelector<HTMLInputElement>('#neg-input');
        if (input && Number.isFinite(val)) {
          input.value = String(val);
        }
        sfx.play('click');
      });
    });

    card.querySelector('#neg-accept')?.addEventListener('click', () => {
      if (session.negotiation.acceptOffer(off.id)) {
        showDealCelebration(off.customerName, v.name, off.offerPrice);
      }
    });

    card.querySelector('#neg-decline')?.addEventListener('click', () => {
      hooks.onMoodChange?.('annoyed');
      session.negotiation.declineOffer(off.id);
      sfx.play('click');
      modal.close();
      onSettled();
    });

    card.querySelector('#neg-counter-btn')?.addEventListener('click', () => {
      const input = card.querySelector<HTMLInputElement>('#neg-input');
      const val = Number(input?.value ?? 0);
      const res = session.negotiation.submitCounterOffer(off.id, val);

      if (res.status === 'invalid') {
        sfx.play('error');
        return;
      }
      if (res.status === 'sold') {
        showDealCelebration(off.customerName, v.name, res.finalPrice);
        return;
      }
      if (res.status === 'walked_away') {
        hooks.onMoodChange?.('annoyed');
        sfx.play('error');
        modal.close();
        onSettled();
        return;
      }
      bubbleMood = 'annoyed';
      hooks.onMoodChange?.('annoyed');
      sfx.play('click');
      renderModal();
      window.setTimeout(() => hooks.onMoodChange?.('talking'), 800);
    });
  };

  hooks.onMoodChange?.('talking');
  renderModal();
}
