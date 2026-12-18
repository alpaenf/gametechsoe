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
import type { NpcAnimationMood } from '@/world/CharacterMesh';

export interface SocialCodModalHooks {
  onTestDrive?: (vehicle: Vehicle) => void;
  onMoodChange?: (mood: NpcAnimationMood) => void;
  onSpeechChange?: (speakerName: string, message: string, mood: NpcAnimationMood) => void;
  onClosed?: () => void;
}

export function openSocialCodMeetupModal(
  listingId: string,
  session: GameSession,
  sfx: SoundEngine,
  modal: ModalManager,
  onCompleted: (mode?: 'workshop' | 'drive_home') => void,
  hooks: SocialCodModalHooks = {},
): void {
  let dealDone: { sellerName: string; vehicleName: string; price: number } | null = null;

  const renderModal = () => {
    if (dealDone) {
      hooks.onSpeechChange?.(
        `${dealDone.sellerName} · Penjual COD`,
        'Serah terima selesai, selamat merawat unitnya!',
        'happy',
      );
      const dealCard = modal.open(
        `
        <div class="modal-header">
          <div class="modal-title text-high">COD Medsos Berhasil!</div>
        </div>
        <div class="kpi-tile neg-bubble happy" style="padding:10px;margin-bottom:10px;">
          <strong style="display:block;font-size:13px;margin-bottom:3px;">${dealDone.sellerName}: "Serah terima selesai, terima kasih!"</strong>
          <div class="panel-sub">${dealDone.vehicleName} resmi dibeli seharga <strong class="text-high">${formatIDR(dealDone.price)}</strong>.</div>
        </div>
        <div class="menu-row-2">
          <button type="button" class="btn btn-primary" id="codm-deliver-ws">Kirim ke Bengkel</button>
          <button type="button" class="btn btn-info" id="codm-deliver-drive">${renderIcon('wheel', 14)}<span>Kendarai ke Bengkel</span></button>
        </div>
      `,
        hooks.onClosed,
        { dockSide: true },
      );
      dealCard.querySelector('#codm-deliver-ws')?.addEventListener('click', () => {
        sfx.play('click');
        modal.close();
        onCompleted('workshop');
      });
      dealCard.querySelector('#codm-deliver-drive')?.addEventListener('click', () => {
        sfx.play('click');
        modal.close();
        onCompleted('drive_home');
      });
      return;
    }

    const state = session.store.getState();
    const listing = (state.socialListings ?? []).find((s) => s.id === listingId);
    if (!listing) {
      hooks.onClosed?.();
      modal.close();
      return;
    }

    const v = listing.vehicle;
    const price = listing.agreedPrice ?? listing.askingPrice;
    const overall = calcOverallCondition(v.cond, v.category);
    const tier = getConditionTier(overall);
    const tierLabel = tier === 'high' ? 'Prima' : tier === 'mid' ? 'Sedang' : 'Perlu Rawat';
    const restored = calcRestoredEstimate(v);
    const canAfford = state.balance >= price;

    hooks.onSpeechChange?.(
      `${listing.sellerName} · ${listing.sellerHandle}`,
      `Ini unit ${v.name} sesuai chat di ${listing.locationLabel}. Silakan cek fisik dulu!`,
      'talking',
    );

    const rows = [
      { label: 'Mesin', val: v.cond.engine },
      { label: 'Ban', val: v.cond.tires },
      { label: 'Bodi', val: v.cond.body },
      { label: 'Cat', val: v.cond.paint },
      { label: 'Kebersihan', val: v.cond.clean },
    ];

    const root = modal.open(
      `
      <div class="modal-header">
        <div>
          <div class="modal-title">${v.name} (${v.year})</div>
          <div class="panel-sub">COD ${listing.locationLabel} · ${listing.sellerName} (${listing.sellerHandle})</div>
        </div>
        <button type="button" class="modal-close" id="codm-close" aria-label="Tutup">${renderIcon('close', 16)}</button>
      </div>

      <div class="kpi-grid-2" style="margin-bottom:8px;">
        <div class="kpi-tile">
          <div class="kpi-label">HARGA COD SEPAKAT</div>
          <div class="kpi-val ${canAfford ? 'text-high' : 'text-low'}">${formatIDR(price)}</div>
          <div class="panel-sub">Saldo: ${formatIDR(state.balance)}</div>
        </div>
        <div class="kpi-tile">
          <div class="kpi-label">KONDISI & EST. JUAL</div>
          <div class="kpi-val">${overall}% (${tierLabel})</div>
          <div class="panel-sub">Est. 100%: ${formatIDR(restored)}</div>
        </div>
      </div>

      <div class="cond-grid" style="margin-bottom:8px;">
        ${rows
          .map(
            (r) => `
          <div class="cond-row">
            <div class="cond-label"><span>${r.label}</span><span>${Math.round(r.val)}%</span></div>
            <div class="bar-track"><div class="bar-fill ${getConditionTier(r.val)}" style="width:${r.val}%"></div></div>
          </div>
        `,
          )
          .join('')}
      </div>

      <div style="display:flex;gap:6px;flex-wrap:wrap;">
        ${
          hooks.onTestDrive
            ? `<button type="button" class="btn btn-info" id="codm-testdrive">${renderIcon('wheel', 14)} Test Drive</button>`
            : ''
        }
        <button type="button" class="btn btn-emerald" id="codm-buy" style="flex:1;" ${!canAfford ? 'disabled' : ''}>
          ${canAfford ? 'Bayar COD & Kirim ke Bengkel' : 'Saldo Kurang'}
        </button>
        <button type="button" class="btn btn-danger" id="codm-cancel">Batal COD</button>
      </div>
    `,
      hooks.onClosed,
      { dockSide: true },
    );

    root.querySelector('#codm-close')?.addEventListener('click', () => {
      sfx.play('click');
      modal.close();
      hooks.onClosed?.();
    });

    root.querySelector('#codm-testdrive')?.addEventListener('click', () => {
      sfx.play('click');
      modal.close();
      hooks.onTestDrive?.(v);
    });

    root.querySelector('#codm-buy')?.addEventListener('click', () => {
      const bought = session.socialCod.completeCodPurchase(listing.id);
      if (!bought) {
        sfx.play('error');
        return;
      }
      dealDone = { sellerName: listing.sellerName, vehicleName: bought.name, price };
      hooks.onMoodChange?.('happy');
      sfx.play('cash');
      renderModal();
    });

    root.querySelector('#codm-cancel')?.addEventListener('click', () => {
      sfx.play('click');
      session.socialCod.cancelCodMeetup(listing.id);
      modal.close();
      hooks.onClosed?.();
    });
  };

  renderModal();
}
