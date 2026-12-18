import type { SoundEngine } from '@/audio/SoundEngine';
import type { GameSession } from '@/core/GameSession';
import type { StaffId } from '@/core/Types';
import type { StaffProposal } from '@/systems/StaffAdvisorService';
import type { ModalManager } from '@/ui/components/ModalManager';
import { renderIcon } from '@/ui/icons';
import { formatIDR } from '@/utils/format';
import type { NpcAnimationMood } from '@/world/CharacterMesh';

export interface StaffConsultHooks {
  onMoodChange?: (mood: NpcAnimationMood) => void;
  onSpeechChange?: (speakerName: string, message: string, mood: NpcAnimationMood) => void;
  onExecuted?: (proposal: StaffProposal) => void;
  onClosed?: () => void;
}

/**
 * Interactive consultation dialog for any hired staff member, displaying their
 * realistic recommendation with Ya (Approve) / Tidak (Decline or Adjust Budget) answers.
 */
export function openStaffConsultModal(
  staffId: StaffId,
  session: GameSession,
  sfx: SoundEngine,
  modal: ModalManager,
  hooks: StaffConsultHooks = {},
): void {
  let skipIndex = 0;
  let lastReply: { title: string; message: string; ok: boolean } | null = null;

  const renderModal = () => {
    const state = session.store.getState();
    const progress = session.staff.getProgress(staffId);
    const prop = session.staffAdvisor.buildProposal(staffId, skipIndex);

    if (lastReply) {
      hooks.onSpeechChange?.(
        `${prop.staffName} · ${prop.staffRole}`,
        lastReply.message,
        lastReply.ok ? 'happy' : 'idle',
      );
      const card = modal.open(
        `
        <div class="modal-header">
          <div>
            <div class="modal-title">${prop.staffName}</div>
            <div class="panel-sub">${prop.staffRole} · Morale ${progress.morale}%</div>
          </div>
          <button type="button" class="modal-close" id="sc-close" aria-label="Tutup">${renderIcon('close', 16)}</button>
        </div>
        <div class="kpi-tile ${lastReply.ok ? 'neg-bubble happy' : ''}" style="padding:10px;">
          <strong style="display:block;font-size:13px;margin-bottom:3px;">${lastReply.title}</strong>
          <div class="panel-sub" style="line-height:1.45;">"${lastReply.message}"</div>
        </div>
        <div style="display:flex;gap:6px;">
          <button type="button" class="btn btn-info" id="sc-again" style="flex:1;">Cek Saran Lain</button>
          <button type="button" class="btn btn-primary" id="sc-done">Selesai</button>
        </div>
      `,
        hooks.onClosed,
        { dockSide: true },
      );

      card.querySelector('#sc-close')?.addEventListener('click', () => {
        sfx.play('click');
        modal.close();
        hooks.onClosed?.();
      });
      card.querySelector('#sc-done')?.addEventListener('click', () => {
        sfx.play('click');
        modal.close();
        hooks.onClosed?.();
      });
      card.querySelector('#sc-again')?.addEventListener('click', () => {
        sfx.play('click');
        lastReply = null;
        skipIndex += 1;
        hooks.onMoodChange?.('talking');
        renderModal();
      });
      return;
    }

    hooks.onSpeechChange?.(
      `${prop.staffName} · ${prop.staffRole}`,
      prop.speechMessage,
      'talking',
    );

    const card = modal.open(
      `
      <div class="modal-header">
        <div>
          <div class="modal-title">${prop.staffName}</div>
          <div class="panel-sub">${prop.staffRole} · Pengalaman ${progress.experience} hr · Morale ${progress.morale}%</div>
        </div>
        <button type="button" class="modal-close" id="sc-close" aria-label="Tutup">${renderIcon('close', 16)}</button>
      </div>

      <div class="kpi-tile" style="padding:9px 10px;border-left:3px solid var(--accent-primary);">
        <strong style="display:block;font-size:12.5px;margin-bottom:3px;">${prop.proposalTitle}</strong>
        <div class="panel-sub" style="font-size:11.5px;line-height:1.45;">${prop.proposalDetail}</div>
      </div>

      <div class="kpi-row" style="grid-template-columns:1fr 1fr;gap:6px;margin-bottom:2px;">
        <div class="kpi-tile" style="padding:7px;">
          <div class="kpi-label">ESTIMASI BIAYA</div>
          <div class="kpi-val ${prop.canAfford ? 'text-high' : 'text-low'}" style="font-size:13px;">
            ${prop.cost > 0 ? formatIDR(prop.cost) : 'Gratis'}
          </div>
        </div>
        <div class="kpi-tile" style="padding:7px;">
          <div class="kpi-label">SALDO KAS ANDA</div>
          <div class="kpi-val" style="font-size:13px;">${formatIDR(state.balance)}</div>
        </div>
      </div>

      <div style="display:flex;flex-direction:column;gap:6px;">
        ${
          prop.hasAction
            ? `
          <div style="display:flex;gap:6px;">
            <button type="button" class="btn btn-emerald" id="sc-yes" style="flex:1;" ${!prop.canAfford ? 'disabled' : ''}>
              ${prop.acceptLabel}
            </button>
            <button type="button" class="btn btn-dark" id="sc-no">
              ${prop.canSkipNext ? 'Tidak · Saran Lain' : 'Tidak · Hemat'}
            </button>
          </div>
          ${
            prop.canSkipNext
              ? `<button type="button" class="btn" id="sc-reject-all" style="min-height:34px;font-size:11.5px;">Tidak Perlu Dulu (Simpan Budget)</button>`
              : ''
          }
        `
            : `<button type="button" class="btn btn-primary btn-block" id="sc-close-btn">${prop.acceptLabel}</button>`
        }
      </div>
    `,
      hooks.onClosed,
      { dockSide: true },
    );

    const finishDecline = () => {
      sfx.play('click');
      lastReply = {
        title: 'Budget Dihemat',
        message: 'Baik Bos, tidak masalah. Kabari saja kalau budgetnya sudah siap nanti!',
        ok: false,
      };
      hooks.onMoodChange?.('idle');
      renderModal();
    };

    card.querySelector('#sc-close')?.addEventListener('click', () => {
      sfx.play('click');
      modal.close();
      hooks.onClosed?.();
    });
    card.querySelector('#sc-close-btn')?.addEventListener('click', () => {
      sfx.play('click');
      modal.close();
      hooks.onClosed?.();
    });
    card.querySelector('#sc-reject-all')?.addEventListener('click', finishDecline);

    card.querySelector('#sc-no')?.addEventListener('click', () => {
      if (prop.canSkipNext) {
        sfx.play('click');
        skipIndex += 1;
        renderModal();
      } else {
        finishDecline();
      }
    });

    card.querySelector('#sc-yes')?.addEventListener('click', () => {
      const res = session.staffAdvisor.executeProposal(prop);
      if (res.success) {
        sfx.play(prop.actionKind === 'repair_component' ? 'repair' : 'cash');
        hooks.onMoodChange?.('happy');
        hooks.onExecuted?.(prop);
        lastReply = {
          title: 'Instruksi Dijalankan!',
          message: res.replyMessage,
          ok: true,
        };
      } else {
        sfx.play('error');
        lastReply = {
          title: 'Belum Bisa Dijalankan',
          message: res.replyMessage,
          ok: false,
        };
      }
      renderModal();
    });
  };

  renderModal();
}
