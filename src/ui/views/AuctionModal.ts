import type { SoundEngine } from '@/audio/SoundEngine';
import { PLAYER_BIDDER_NAME } from '@/auction/AuctionService';
import type { GameSession } from '@/core/GameSession';
import {
  calcOverallCondition,
  calcRestoredEstimate,
} from '@/economy/ValuationService';
import type { ModalManager } from '@/ui/components/ModalManager';
import { renderIcon } from '@/ui/icons';
import { formatIDR, getConditionTier } from '@/utils/format';

export function openAuctionModal(
  lotId: string,
  session: GameSession,
  sfx: SoundEngine,
  modal: ModalManager,
  onWon: (mode?: 'workshop' | 'drive_home') => void,
): void {
  let secondsLeft = 22;
  let tickTimer: number | null = null;
  let npcCooldown = 2;
  let wonSummary: { vehicleName: string; finalBid: number } | null = null;

  const stopTimer = () => {
    if (tickTimer !== null) {
      window.clearInterval(tickTimer);
      tickTimer = null;
    }
  };

  const renderModal = () => {
    if (wonSummary) {
      const wonCard = modal.open(
        `
        <div class="modal-header">
          <div class="modal-title text-high">Menang Lelang Sitaan!</div>
        </div>
        <div class="kpi-tile neg-bubble happy" style="padding:10px;margin-bottom:10px;">
          <strong style="display:block;font-size:13px;margin-bottom:3px;">Unit resmi dimenangkan!</strong>
          <div class="panel-sub">${wonSummary.vehicleName} dimenangkan dengan bid <strong class="text-high">${formatIDR(wonSummary.finalBid)}</strong>.</div>
        </div>
        <div class="menu-row-2">
          <button type="button" class="btn btn-primary" id="auc-deliver-ws">Kirim ke Bengkel</button>
          <button type="button" class="btn btn-info" id="auc-deliver-drive">${renderIcon('wheel', 14)}<span>Kendarai ke Bengkel</span></button>
        </div>
      `,
        stopTimer,
      );
      wonCard.querySelector('#auc-deliver-ws')?.addEventListener('click', () => {
        sfx.play('click');
        modal.close();
        onWon('workshop');
      });
      wonCard.querySelector('#auc-deliver-drive')?.addEventListener('click', () => {
        sfx.play('click');
        modal.close();
        onWon('drive_home');
      });
      return;
    }

    const state = session.store.getState();
    const lot = state.auctionLots.find((a) => a.id === lotId);
    if (!lot || lot.sold) {
      stopTimer();
      modal.close();
      return;
    }

    const v = lot.vehicle;
    const isPlayerLeading = lot.highestBidder === PLAYER_BIDDER_NAME;
    const isOpening = lot.highestBidder === 'Harga Awal';
    const overall = calcOverallCondition(v.cond, v.category);
    const restoredEst = calcRestoredEstimate(v);
    const garageFull = !session.inventory.hasGarageSpace();

    const bid1 = isOpening ? lot.startingPrice : lot.currentBid + 1_000_000;
    const bid2 = isOpening ? lot.startingPrice + 2_500_000 : lot.currentBid + 2_500_000;
    const bid5 = isOpening ? lot.startingPrice + 5_000_000 : lot.currentBid + 5_000_000;

    const card = modal.open(
      `
      <div class="modal-header">
        <div>
          <div class="modal-title">${lot.caseTitle}</div>
          <div class="panel-sub">${lot.formerOwnerTitle} · ${v.name} (${v.year})</div>
        </div>
        <button type="button" class="modal-close" id="auc-close" aria-label="Keluar">${renderIcon('close', 16)}</button>
      </div>

      <div class="kpi-row" style="grid-template-columns:repeat(3,1fr);margin-bottom:0;">
        <div class="kpi-tile" style="padding:10px;">
          <div class="kpi-label">Waktu Tersisa</div>
          <div style="font-size:17px;font-weight:900;margin-top:3px;" class="${secondsLeft <= 6 ? 'text-low' : 'text-mid'}" id="auc-timer">
            ${secondsLeft} dtk
          </div>
        </div>
        <div class="kpi-tile" style="padding:10px;">
          <div class="kpi-label">Bid Tertinggi</div>
          <div style="font-size:14px;font-weight:800;margin-top:3px;" class="${isPlayerLeading ? 'text-high' : 'text-mid'}" id="auc-bid">
            ${formatIDR(lot.currentBid)}
          </div>
          <div class="kpi-note" id="auc-leader">${lot.highestBidder}</div>
        </div>
        <div class="kpi-tile" style="padding:10px;">
          <div class="kpi-label">Est. Restorasi</div>
          <div style="font-size:14px;font-weight:800;margin-top:3px;color:#93c5fd;">${formatIDR(restoredEst)}</div>
          <div class="kpi-note text-${getConditionTier(overall)}">Kondisi: ${overall}%</div>
        </div>
      </div>

      <div class="kpi-tile" style="padding:10px 12px;display:flex;justify-content:space-between;align-items:center;">
        <span class="panel-sub">Saldo Anda: <strong class="text-high">${formatIDR(state.balance)}</strong></span>
        <span class="panel-sub">Saingan Aktif: <strong>${lot.npcRivalName}</strong></span>
      </div>

      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">
        <button type="button" class="btn btn-primary" data-bid-inc="1000000" ${garageFull || state.balance < bid1 || isPlayerLeading ? 'disabled' : ''}>
          ${isOpening ? `Mulai ${formatIDR(bid1)}` : `+1 Juta (${formatIDR(bid1)})`}
        </button>
        <button type="button" class="btn btn-primary" data-bid-inc="2500000" ${garageFull || state.balance < bid2 || isPlayerLeading ? 'disabled' : ''}>
          +2.5 Juta
        </button>
        <button type="button" class="btn btn-primary" data-bid-inc="5000000" ${garageFull || state.balance < bid5 || isPlayerLeading ? 'disabled' : ''}>
          +5 Juta
        </button>
      </div>

      <button type="button" class="btn btn-positive btn-block" id="auc-finish-now" ${isOpening ? 'disabled' : ''}>
        ${isPlayerLeading ? 'Kunci Menang Cepat (Ketuk Palu)' : 'Tutup Lelang Sekarang'}
      </button>
    `,
      stopTimer,
    );

    card.querySelector('#auc-close')?.addEventListener('click', () => {
      stopTimer();
      modal.close();
    });

    card.querySelectorAll<HTMLButtonElement>('[data-bid-inc]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const inc = Number(btn.dataset.bidInc);
        const res = session.auction.placePlayerBid(lot.id, inc);
        if (res.status === 'leading') {
          sfx.play('gavel');
          if (secondsLeft < 6) secondsLeft = 6;
          npcCooldown = 2;
          renderModal();
        } else {
          sfx.play('error');
        }
      });
    });

    card.querySelector('#auc-finish-now')?.addEventListener('click', () => {
      stopTimer();
      const outcome = session.auction.finalizeAuction(lot.id);
      if (outcome?.status === 'won') {
        sfx.play('cash');
        wonSummary = {
          vehicleName: outcome.vehicle.name,
          finalBid: outcome.finalBid,
        };
        renderModal();
      } else {
        modal.close();
        sfx.play('gavel');
      }
    });
  };

  renderModal();

  tickTimer = window.setInterval(() => {
    secondsLeft -= 1;
    npcCooldown -= 1;

    if (npcCooldown <= 0 && secondsLeft > 1) {
      const npcBidPlaced = session.auction.tryNpcCounterBid(lotId);
      if (npcBidPlaced) {
        sfx.play('click');
        if (secondsLeft < 5) secondsLeft = 5;
        npcCooldown = 3;
      } else {
        npcCooldown = 4;
      }
    }

    if (secondsLeft <= 0) {
      stopTimer();
      const outcome = session.auction.finalizeAuction(lotId);
      if (outcome?.status === 'won') {
        sfx.play('cash');
        wonSummary = {
          vehicleName: outcome.vehicle.name,
          finalBid: outcome.finalBid,
        };
        renderModal();
      } else {
        modal.close();
      }
      return;
    }

    renderModal();
  }, 1000);
}
