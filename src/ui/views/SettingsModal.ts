import type { SoundEngine } from '@/audio/SoundEngine';
import type { GameSession } from '@/core/GameSession';
import type { QualityPreset } from '@/core/Types';
import {
  DEFAULT_SAVE_SLOT,
  MANUAL_SAVE_SLOT,
} from '@/storage/IndexedDbStorage';
import type { GameStorageRepository } from '@/storage/StoragePort';
import type { ModalManager } from '@/ui/components/ModalManager';
import { renderIcon } from '@/ui/icons';
import { formatIDR } from '@/utils/format';

export interface QualityControlTarget {
  setQuality: (preset: QualityPreset) => void;
}

export interface SettingsModalOptions {
  inGame: boolean;
  storage: GameStorageRepository;
  onLoadedManualSave: () => void;
  onOpenTutorial: () => void;
  onAfterReset: () => void;
}

export function openSettingsModal(
  session: GameSession,
  scene: QualityControlTarget,
  sfx: SoundEngine,
  modal: ModalManager,
  opts: SettingsModalOptions,
): void {
  const render = async () => {
    const settings = session.store.getState().settings;
    const saves = await opts.storage.listSaves();
    const manualMeta = saves.find((s) => s.slotId === MANUAL_SAVE_SLOT);
    const manualLabel = manualMeta
      ? `Hari ${manualMeta.day} · ${formatIDR(manualMeta.balance)}`
      : 'Belum ada simpanan manual';

    const card = modal.open(`
      <div class="modal-header">
        <div class="modal-title">Pengaturan &amp; Penyimpanan</div>
        <button type="button" class="modal-close" id="set-close" aria-label="Tutup">${renderIcon('close', 16)}</button>
      </div>

      <div class="setting-row" style="cursor:default;">
        <div>
          <strong>Kualitas Grafis 3D</strong>
          <div class="panel-sub">Low/Medium disarankan untuk HP Android RAM 4 GB</div>
        </div>
        <select id="set-quality" class="select-control">
          <option value="low" ${settings.quality === 'low' ? 'selected' : ''}>Low (Ringan)</option>
          <option value="medium" ${settings.quality === 'medium' ? 'selected' : ''}>Medium (Seimbang)</option>
          <option value="high" ${settings.quality === 'high' ? 'selected' : ''}>High (Bayangan Aktif)</option>
        </select>
      </div>

      <label class="setting-row">
        <div>
          <strong>Efek Suara</strong>
          <div class="panel-sub">Audio bengkel, kas, dan navigasi</div>
        </div>
        <input type="checkbox" id="set-sound" ${settings.sound ? 'checked' : ''} style="width:22px;height:22px;accent-color:#f59e0b;" />
      </label>

      ${
        opts.inGame
          ? `<div class="kpi-tile" style="padding:12px;">
              <div class="kpi-label">Nama Showroom Anda</div>
              <div style="display:flex;gap:8px;margin-top:6px;">
                <input type="text" id="set-sr-name" class="input-control" maxlength="28" value="${session.store.getState().showroomName}" />
                <button type="button" class="btn btn-primary" id="set-sr-save">Simpan</button>
              </div>
            </div>`
          : ''
      }

      <div class="kpi-tile" style="padding:12px;">
        <div class="kpi-label">Slot Simpanan Manual (IndexedDB)</div>
        <div class="panel-sub" style="margin:4px 0 8px;">${manualLabel}</div>
        <div class="menu-row-2">
          ${
            opts.inGame
              ? `<button type="button" class="btn btn-primary" id="set-manual-save">Simpan Manual</button>`
              : '<div></div>'
          }
          <button type="button" class="btn btn-info" id="set-manual-load" ${manualMeta ? '' : 'disabled'}>Muat Manual</button>
        </div>
      </div>

      ${
        opts.inGame
          ? `<button type="button" class="btn btn-block" id="set-tutorial">Buka Panduan Singkat</button>`
          : ''
      }
      <button type="button" class="btn btn-danger btn-block" id="set-reset">Reset Progres Bisnis</button>
    `);

    card.querySelector('#set-close')?.addEventListener('click', () => modal.close());

    card
      .querySelector<HTMLSelectElement>('#set-quality')
      ?.addEventListener('change', (e) => {
        const val = (e.currentTarget as HTMLSelectElement).value as QualityPreset;
        scene.setQuality(val);
        session.store.update((draft) => {
          draft.settings.quality = val;
        }, 'settings:quality');
      });

    card
      .querySelector<HTMLInputElement>('#set-sound')
      ?.addEventListener('change', (e) => {
        const checked = (e.currentTarget as HTMLInputElement).checked;
        sfx.enabled = checked;
        session.store.update((draft) => {
          draft.settings.sound = checked;
        }, 'settings:sound');
        if (checked) sfx.play('click');
      });

    card.querySelector('#set-sr-save')?.addEventListener('click', () => {
      const val =
        card.querySelector<HTMLInputElement>('#set-sr-name')?.value ?? '';
      if (val.trim()) {
        session.setShowroomName(val);
        sfx.play('click');
        session.bus.emit('toast:show', {
          message: `Nama showroom diubah menjadi "${session.store.getState().showroomName}".`,
          level: 'success',
        });
      }
    });

    card.querySelector('#set-manual-save')?.addEventListener('click', async () => {
      try {
        await opts.storage.saveGame(session.store.getState(), MANUAL_SAVE_SLOT);
        sfx.play('cash');
        session.bus.emit('toast:show', {
          message: 'Progres berhasil disimpan ke slot manual!',
          level: 'success',
        });
        await render();
      } catch {
        sfx.play('error');
        session.bus.emit('toast:show', {
          message: 'Gagal menyimpan progres manual.',
          level: 'error',
        });
      }
    });

    card.querySelector('#set-manual-load')?.addEventListener('click', async () => {
      const loaded = await opts.storage.loadSave(MANUAL_SAVE_SLOT);
      if (!loaded) {
        sfx.play('error');
        session.bus.emit('toast:show', {
          message: 'Data simpanan manual tidak valid atau kosong.',
          level: 'error',
        });
        return;
      }
      session.store.replaceState(loaded, 'storage:manual_load');
      await opts.storage.saveGame(loaded, DEFAULT_SAVE_SLOT);
      sfx.play('cash');
      modal.close();
      session.bus.emit('toast:show', {
        message: `Simpanan manual dimuat (Hari ${loaded.day}).`,
        level: 'success',
      });
      opts.onLoadedManualSave();
    });

    card.querySelector('#set-tutorial')?.addEventListener('click', () => {
      sfx.play('click');
      modal.close();
      opts.onOpenTutorial();
    });

    card.querySelector('#set-reset')?.addEventListener('click', () => {
      const confirmCard = modal.open(`
        <div class="modal-header">
          <div class="modal-title">Konfirmasi Reset Progres</div>
          <button type="button" class="modal-close" id="rc-close" aria-label="Tutup">${renderIcon('close', 16)}</button>
        </div>
        <p class="panel-sub" style="line-height:1.5;">
          Seluruh saldo, inventori kendaraan, showroom, sparepart, dan simpanan otomatis akan direset ke Hari 1 dengan modal awal Rp100.000.000.
        </p>
        <div class="menu-row-2">
          <button type="button" class="btn" id="rc-cancel">Batal</button>
          <button type="button" class="btn btn-danger" id="rc-confirm">Ya, Reset Semua</button>
        </div>
      `);

      confirmCard.querySelector('#rc-close')?.addEventListener('click', () => modal.close());
      confirmCard.querySelector('#rc-cancel')?.addEventListener('click', () => modal.close());
      confirmCard.querySelector('#rc-confirm')?.addEventListener('click', async () => {
        await opts.storage.deleteSave(DEFAULT_SAVE_SLOT);
        session.startNewGame();
        await opts.storage.saveGame(session.store.getState(), DEFAULT_SAVE_SLOT);
        modal.close();
        session.bus.emit('toast:show', {
          message: 'Progres direset. Memulai ulang dari Hari 1 (Rp100.000.000).',
          level: 'info',
        });
        opts.onAfterReset();
      });
    });
  };

  void render();
}
