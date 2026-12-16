import type { SoundEngine } from '@/audio/SoundEngine';
import type { GameSession } from '@/core/GameSession';
import type { ModalManager } from '@/ui/components/ModalManager';
import { renderIcon } from '@/ui/icons';

const TUTORIAL_STEPS = [
  {
    title: '1. Jalan-Jalan & Smartphone Pemilik',
    body: 'Gunakan Joystick kiri (atau WASD) untuk berjalan, geser kanan layar untuk menoleh, dan buka tombol Ponsel di kanan atas kapan saja untuk memakai aplikasi Bisnis, Showroom, Bengkel, Bursa, serta GPS Pindah Cepat.',
  },
  {
    title: '2. Cari Mobil Bekas di Lot Pasar',
    body: 'Seberangi jalan ke Lot Pasar Kendaraan Bekas, dekati mobil yang terparkir, lalu tekan tombol Interaksi untuk memeriksa komponen dan membelinya.',
  },
  {
    title: '3. Restorasi di Bengkel & Beli Sparepart',
    body: 'Kendaraan yang dibeli otomatis masuk ke Bengkel Anda. Kunjungi Toko Sparepart di pinggir jalan, lalu dekati kendaraan di Bengkel untuk perbaikan & cat ulang.',
  },
  {
    title: '4. Dirikan Showroom & Negosiasi NPC',
    body: 'Pajang kendaraan di Showroom Anda. Pembeli NPC akan datang berdiri di dekat mobil—dekati mereka untuk negosiasi tatap muka. Anda juga bisa membangun Gedung Showroom Kaca dari papan konstruksi!',
  },
] as const;

export function openTutorialModal(
  session: GameSession,
  sfx: SoundEngine,
  modal: ModalManager,
): void {
  let stepIdx = 0;

  const markDone = () => {
    session.store.update((draft) => {
      draft.settings.tutorialCompleted = true;
    }, 'tutorial:completed');
  };

  const renderStep = () => {
    const step = TUTORIAL_STEPS[stepIdx]!;
    const isLast = stepIdx === TUTORIAL_STEPS.length - 1;

    const card = modal.open(
      `
      <div class="modal-header">
        <div>
          <div class="modal-title">Panduan Singkat</div>
          <div class="panel-sub">Langkah ${stepIdx + 1} dari ${TUTORIAL_STEPS.length}</div>
        </div>
        <button type="button" class="modal-close" id="tut-close" aria-label="Tutup">${renderIcon('close', 16)}</button>
      </div>

      <div class="kpi-tile" style="padding:14px;">
        <strong style="font-size:15px;display:block;margin-bottom:6px;">${step.title}</strong>
        <p class="panel-sub" style="font-size:13px;line-height:1.55;">${step.body}</p>
      </div>

      <div class="menu-row-2">
        <button type="button" class="btn" id="tut-skip">${stepIdx === 0 ? 'Lewati' : 'Sebelumnya'}</button>
        <button type="button" class="btn btn-primary" id="tut-next">
          ${isLast ? 'Mulai Bisnis!' : 'Lanjut'}
        </button>
      </div>
    `,
      markDone,
    );

    card.querySelector('#tut-close')?.addEventListener('click', () => {
      sfx.play('click');
      modal.close();
    });

    card.querySelector('#tut-skip')?.addEventListener('click', () => {
      sfx.play('click');
      if (stepIdx === 0) {
        modal.close();
      } else {
        stepIdx -= 1;
        renderStep();
      }
    });

    card.querySelector('#tut-next')?.addEventListener('click', () => {
      sfx.play('click');
      if (isLast) {
        modal.close();
      } else {
        stepIdx += 1;
        renderStep();
      }
    });
  };

  renderStep();
}
