import type { SoundEngine } from '@/audio/SoundEngine';
import type { GameSession } from '@/core/GameSession';
import type { ModalManager } from '@/ui/components/ModalManager';
import { renderIcon } from '@/ui/icons';
import { formatIDR } from '@/utils/format';

export interface MorningStoryOptions {
  isFirstDay: boolean;
  previousDayStats?: {
    day: number;
    revenue: number;
    expenses: number;
    profit: number;
    newOffersCount: number;
  };
  onOpenTutorial?: () => void;
}

/**
 * Compact semi-story "bangun tidur pagi hari" modal shown when waking up inside the player's
 * personal house on Day 1 or after sleeping in bed to advance to the next day.
 */
export function openMorningStoryModal(
  session: GameSession,
  sfx: SoundEngine,
  modal: ModalManager,
  opts: MorningStoryOptions,
): void {
  const state = session.store.getState();
  const playerName = state.playerProfile?.name?.trim() || 'Pemilik';
  let beatIdx = 0;

  const markIntroDone = () => {
    if (!session.store.getState().settings.tutorialCompleted) {
      session.store.update((draft) => {
        draft.settings.tutorialCompleted = true;
      }, 'tutorial:completed');
    }
  };

  if (!opts.isFirstDay && opts.previousDayStats) {
    const prev = opts.previousDayStats;
    const profitCls = prev.profit >= 0 ? 'text-high' : 'text-low';
    const card = modal.open(
      `
      <div class="modal-header">
        <div style="display:flex;align-items:center;gap:8px;">
          <span class="pill-tag text-mid">${renderIcon('sun', 13)} 06:30 Pagi · Hari ${state.day}</span>
        </div>
        <button type="button" class="modal-close" id="ms-close" aria-label="Tutup">${renderIcon('close', 16)}</button>
      </div>
      <div class="kpi-tile" style="padding:12px;">
        <strong style="font-size:14.5px;display:block;margin-bottom:4px;">Selamat Pagi, ${playerName}!</strong>
        <p class="panel-sub" style="font-size:12px;line-height:1.5;">
          Tidur nyenyak di rumah semalam. Hari ke-${state.day} telah dimulai untuk <strong>${state.showroomName}</strong>.
        </p>
      </div>
      <div class="kpi-tile" style="padding:10px;">
        <div class="kpi-label">Kabar Pasar Pagi Ini</div>
        <strong style="font-size:12.5px;display:block;margin-top:2px;">${state.dailyEvent.headline}</strong>
        <div class="panel-sub" style="margin-top:2px;">${state.dailyEvent.detail}</div>
      </div>
      <div class="kpi-row" style="grid-template-columns:1fr 1fr;gap:8px;margin-bottom:0;">
        <div class="kpi-tile" style="padding:8px;">
          <div class="kpi-label">Profit Hari ${prev.day}</div>
          <div class="kpi-val ${profitCls}" style="font-size:13px;">${prev.profit >= 0 ? '+' : ''}${formatIDR(prev.profit)}</div>
        </div>
        <div class="kpi-tile" style="padding:8px;">
          <div class="kpi-label">Tawaran Showroom</div>
          <div class="kpi-val text-high" style="font-size:13px;">${prev.newOffersCount} Penawar Baru</div>
        </div>
      </div>
      <button type="button" class="btn btn-primary btn-block" id="ms-wake">
        ${renderIcon('play', 14)}<span>Bangun &amp; Mulai Aktivitas</span>
      </button>
    `,
      markIntroDone,
    );

    card.querySelector('#ms-close')?.addEventListener('click', () => {
      sfx.play('click');
      markIntroDone();
      modal.close();
    });
    card.querySelector('#ms-wake')?.addEventListener('click', () => {
      sfx.play('click');
      markIntroDone();
      modal.close();
    });
    return;
  }

  const beats = [
    {
      badge: '06:35 Pagi · Kamar Pribadi',
      heading: `Pagi Pertama, ${playerName}`,
      story: `Cahaya mentari pagi menembus jendela kamarmu, disusul bunyi alarm ponsel pelan. Hari ini menjadi langkah awalmu menjalankan <strong>${state.showroomName}</strong> dari rumah sendiri.`,
      note: `Modal awal <strong>${formatIDR(state.balance)}</strong> dan kunci Bengkel di seberang Taman Kota sudah menunggu di atas meja.`,
    },
    {
      badge: 'Rencana Pagi · Siap Berangkat',
      heading: `Saatnya Keluar Rumah!`,
      story: `Langkahkan kaki keluar lewat pintu depan rumahmu untuk menghirup udara pagi kota, lalu mampir ke <strong>Pasar Mobil Bekas</strong>, <strong>Lapak Rongsok</strong>, atau buka <strong>Medsos COD</strong> di Ponsel.`,
      note: `Kalau hari sudah malam atau ingin istirahat, pulanglah ke kasur ini untuk tidur dan memulai hari baru.`,
    },
  ] as const;

  const renderBeat = () => {
    const b = beats[beatIdx]!;
    const isLast = beatIdx === beats.length - 1;
    const card = modal.open(
      `
      <div class="modal-header">
        <span class="pill-tag text-mid">${renderIcon('sun', 13)} ${b.badge}</span>
        <button type="button" class="modal-close" id="ms-close" aria-label="Tutup">${renderIcon('close', 16)}</button>
      </div>
      <div class="kpi-tile" style="padding:12px;">
        <strong style="font-size:15px;display:block;margin-bottom:5px;">${b.heading}</strong>
        <p class="panel-sub" style="font-size:12.5px;line-height:1.55;">${b.story}</p>
        <p class="panel-sub" style="font-size:11.5px;line-height:1.45;margin-top:6px;color:#fcd34d;">${b.note}</p>
      </div>
      <div style="display:flex;gap:8px;">
        ${
          opts.onOpenTutorial
            ? `<button type="button" class="btn" id="ms-guide">Panduan</button>`
            : `<button type="button" class="btn" id="ms-skip">Lewati</button>`
        }
        <button type="button" class="btn btn-primary" id="ms-next" style="flex:1;">
          ${isLast ? 'Keluar Rumah & Mulai Hari!' : 'Lanjut'}
        </button>
      </div>
    `,
      markIntroDone,
    );

    card.querySelector('#ms-close')?.addEventListener('click', () => {
      sfx.play('click');
      markIntroDone();
      modal.close();
    });
    card.querySelector('#ms-skip')?.addEventListener('click', () => {
      sfx.play('click');
      markIntroDone();
      modal.close();
    });
    card.querySelector('#ms-guide')?.addEventListener('click', () => {
      sfx.play('click');
      markIntroDone();
      modal.close();
      opts.onOpenTutorial?.();
    });
    card.querySelector('#ms-next')?.addEventListener('click', () => {
      sfx.play('click');
      if (!isLast) {
        beatIdx += 1;
        renderBeat();
      } else {
        markIntroDone();
        modal.close();
      }
    });
  };

  renderBeat();
}
