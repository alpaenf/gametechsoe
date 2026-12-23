import type { SoundEngine } from '@/audio/SoundEngine';
import {
  triggerApkDownload,
  type ApkAvailability,
} from '@/mobile/ApkDownloadService';
import type { ModalManager } from '@/ui/components/ModalManager';
import { renderIcon } from '@/ui/icons';

export function openApkDownloadModal(
  apk: ApkAvailability,
  sfx: SoundEngine,
  modal: ModalManager,
): void {
  const ready = apk.available && apk.url;
  const card = modal.open(`
    <div class="modal-header">
      <div class="modal-title">Download Aplikasi Android (.apk)</div>
      <button type="button" class="modal-close" id="apk-close" aria-label="Tutup">${renderIcon('close', 16)}</button>
    </div>

    <div class="kpi-tile" style="padding:12px;">
      <div class="kpi-label">Paket: com.automotiveempire.sim · v${apk.version} (${apk.minAndroid})</div>
      <div class="kpi-val ${ready ? 'text-high' : 'text-mid'}">
        ${ready ? 'File APK siap diunduh' : 'File .apk belum terpasang di server'}
      </div>
    </div>

    ${
      ready
        ? `
      <p class="panel-sub" style="line-height:1.5;">
        Unduh installer Android (.apk) untuk bermain <strong>100% offline</strong>. Jika diminta izin oleh Android, aktifkan instalasi dari sumber tidak dikenal. Jika pembaruan gagal karena konflik paket, hapus dulu versi APK sebelumnya.
      </p>
      <a class="btn btn-positive btn-block" id="apk-direct-dl" href="${apk.url}" download="Automotive-Empire-v${apk.version}.apk">
        ${renderIcon('download', 16)}
        <span>Unduh Automotive-Empire-v${apk.version}.apk</span>
      </a>
    `
        : `
      <p class="panel-sub" style="line-height:1.5;">
        Agar tombol Download APK mengunduh file asli (bukan error 404), lengkapi salah satu cara berikut:
      </p>
      <ol class="panel-sub" style="line-height:1.55; padding-left:18px; display:flex; flex-direction:column; gap:6px;">
        <li>
          <strong>Build otomatis via GitHub:</strong> Push project ini ke GitHub. Workflow <code>.github/workflows/build-apk.yml</code> akan meng-compile <code>automotive-empire.apk</code> di GitHub Releases, lalu isi <code>apkUrl</code> pada <code>public/downloads/apk-source.json</code>.
        </li>
        <li>
          <strong>Build dari Android Studio:</strong> Jalankan <code>npm run cap:open</code>, pilih <em>Build &gt; Build APK(s)</em>, lalu taruh hasilnya ke <code>public/downloads/automotive-empire.apk</code> sebelum deploy ke Vercel.
        </li>
      </ol>
      <div>
        <label class="panel-sub" for="apk-custom-url" style="display:block;margin-bottom:6px;">Atau masukkan URL langsung file .apk (mis. dari GitHub Releases):</label>
        <input type="url" id="apk-custom-url" class="input-control" placeholder="https://github.com/user/repo/releases/download/latest/automotive-empire.apk" />
      </div>
      <div class="menu-row-2">
        <button type="button" class="btn" id="apk-cancel">Tutup</button>
        <button type="button" class="btn btn-primary" id="apk-url-dl">Unduh dari URL</button>
      </div>
    `
    }
  `);

  card.querySelector('#apk-close')?.addEventListener('click', () => modal.close());
  card.querySelector('#apk-cancel')?.addEventListener('click', () => modal.close());

  card.querySelector('#apk-direct-dl')?.addEventListener('click', () => {
    sfx.play('cash');
    modal.close();
  });

  card.querySelector('#apk-url-dl')?.addEventListener('click', () => {
    const input = card.querySelector<HTMLInputElement>('#apk-custom-url');
    const url = input?.value.trim() ?? '';
    if (!url.startsWith('https://') && !url.startsWith('/')) {
      sfx.play('error');
      input?.focus();
      return;
    }
    sfx.play('cash');
    triggerApkDownload(url, apk.version);
    modal.close();
  });
}
