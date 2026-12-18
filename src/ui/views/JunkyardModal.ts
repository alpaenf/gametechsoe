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

export function openJunkyardModal(
  listingId: string,
  session: GameSession,
  sfx: SoundEngine,
  modal: ModalManager,
  onBought: (boughtVehicle?: Vehicle) => void,
): void {
  const render = () => {
    const state = session.store.getState();
    const lot = (state.junkyardListings ?? []).find((j) => j.id === listingId);
    if (!lot) {
      modal.close();
      return;
    }

    const v = lot.vehicle;
    const overall = calcOverallCondition(v.cond, v.category);
    const tier = getConditionTier(overall);
    const tierLabel = tier === 'high' ? 'Prima' : tier === 'mid' ? 'Sedang' : 'Rongsok Berat';
    const restoredEst = calcRestoredEstimate(v);
    const hasTowTruck = session.junkyard.hasTowTruck();
    const canAfford = state.balance >= lot.price;
    const canAffordTow = state.balance >= 28_000_000;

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
          <div class="panel-sub">Lapak Mobil Rongsok · ${v.mileage.toLocaleString('id-ID')} km</div>
        </div>
        <button type="button" class="modal-close" id="junk-close" aria-label="Tutup">${renderIcon('close', 16)}</button>
      </div>

      <div class="kpi-tile" style="padding:8px 10px;border-color:rgba(245,158,11,0.45);background:rgba(180,83,9,0.18);margin-bottom:8px;">
        <strong style="display:block;font-size:11.5px;color:#fcd34d;">Kondisi Lapak: ${lot.scrapReason}</strong>
        <div class="panel-sub" style="margin-top:2px;">Biaya restorasi & suku cadang di Bengkel dikenakan <strong>tarif ekstra +65%</strong>. Unit rongsok tidak dapat dikendarai & wajib diangkut <strong>Mobil Derek</strong>.</div>
      </div>

      ${
        !hasTowTruck
          ? `
        <div class="kpi-tile" style="padding:8px 10px;border-color:rgba(239,68,68,0.5);background:rgba(127,29,29,0.25);margin-bottom:8px;">
          <strong style="display:block;font-size:11.5px;color:#fca5a5;">Wajib Memiliki Mobil Derek (Rp 28.000.000)</strong>
          <div class="panel-sub" style="margin:2px 0 6px;">Mobil rongsok mogok total dan tidak bisa dikendarai ke bengkel. Beli Mobil Derek dulu untuk menderek unit lapak ini.</div>
          <button type="button" class="btn btn-primary btn-block" id="junk-buy-tow" ${!canAffordTow ? 'disabled' : ''}>
            ${canAffordTow ? 'Beli Mobil Derek Sekarang (Rp 28.000.000)' : 'Saldo Kurang untuk Mobil Derek'}
          </button>
        </div>
      `
          : ''
      }

      <div class="kpi-row" style="grid-template-columns:1fr 1fr;gap:6px;margin-bottom:8px;">
        <div class="kpi-tile" style="padding:8px;">
          <div class="kpi-label">HARGA RONGSOK</div>
          <div class="kpi-val ${canAfford ? 'text-high' : 'text-low'}">${formatIDR(lot.price)}</div>
          <div class="kpi-note">Saldo: ${formatIDR(state.balance)}</div>
        </div>
        <div class="kpi-tile" style="padding:8px;">
          <div class="kpi-label">KONDISI & EST. RESTORASI</div>
          <div class="kpi-val">${overall}% (${tierLabel})</div>
          <div class="kpi-note">Est. 100%: ${formatIDR(restoredEst)}</div>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:5px 10px;margin-bottom:10px;">
        ${rows
          .map(
            (r) => `
          <div style="font-size:11px;">
            <div style="display:flex;justify-content:space-between;margin-bottom:2px;">
              <span>${r.label}</span>
              <strong class="text-${getConditionTier(r.val)}">${Math.round(r.val)}%</strong>
            </div>
            <div class="bar-track"><div class="bar-fill ${getConditionTier(r.val)}" style="width:${r.val}%"></div></div>
          </div>
        `,
          )
          .join('')}
      </div>

      <div style="display:flex;gap:8px;">
        <button type="button" class="btn" id="junk-cancel">Tutup</button>
        <button type="button" class="btn btn-primary" id="junk-buy" style="flex:1;" ${!hasTowTruck || !canAfford ? 'disabled' : ''}>
          ${!hasTowTruck ? 'Wajib Punya Mobil Derek' : canAfford ? `Derek Rongsok ke Bengkel (${formatIDR(lot.price)})` : 'Saldo Tidak Cukup'}
        </button>
      </div>
    `,
      undefined,
      { dockSide: true },
    );

    root.querySelector('#junk-close')?.addEventListener('click', () => {
      sfx.play('click');
      modal.close();
    });
    root.querySelector('#junk-cancel')?.addEventListener('click', () => {
      sfx.play('click');
      modal.close();
    });
    root.querySelector('#junk-buy-tow')?.addEventListener('click', () => {
      const ok = session.progression.buyBusinessUpgrade('tow_truck');
      sfx.play(ok ? 'cash' : 'error');
      render();
    });
    root.querySelector('#junk-buy')?.addEventListener('click', () => {
      const bought = session.junkyard.buyJunkyardVehicle(lot.id);
      if (!bought) {
        sfx.play('error');
        return;
      }
      sfx.play('cash');
      modal.close();
      onBought(bought);
    });
  };

  render();
}
