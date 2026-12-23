import { Capacitor } from '@capacitor/core';
import type { SoundEngine } from '@/audio/SoundEngine';
import { STARTING_CAPITAL_IDR } from '@/core/GameStore';
import type { VehicleCategory } from '@/core/Types';
import {
  LANDING_PREVIEW_MODELS,
  PREVIEW_PAINTS,
} from '@/data/previewVehicles';
import {
  enterBrowserFullscreen,
  isStandaloneInstalled,
} from '@/mobile/DisplayAndInstallService';
import type { SaveSlotMetadata } from '@/storage/StoragePort';
import type {
  LandingVehiclePreviewController,
  VehiclePreviewState,
} from '@/ui/components/LandingVehiclePreview';
import { renderIcon } from '@/ui/icons';
import { formatIDR } from '@/utils/format';

export interface MainMenuCallbacks {
  savedMeta: SaveSlotMetadata | null;
  onContinue: () => Promise<void> | void;
  onNewGame: () => void;
  onOpenSettings: () => void;
  onDownloadApk: () => Promise<void> | void;
  onAddHomeScreen: () => Promise<void> | void;
}

interface BranchPreviewSpec {
  id: VehicleCategory;
  tabLabel: string;
  heading: string;
  desc: string;
  unlockNote: string;
  displayNote: string;
}

const BRANCH_SPECS: readonly BranchPreviewSpec[] = [
  {
    id: 'car',
    tabLabel: 'Mobil',
    heading: 'Showroom Utama (Mobil Harian & Sport)',
    desc: 'Sedan, Hatchback, SUV, Pickup, hingga Sports Car. Dipajang di showroom utama dengan ekspansi hingga gedung kaca VIP 6 slot.',
    unlockNote: 'Tersedia sejak Bisnis Lv.1',
    displayNote: 'Showroom Utama (hingga 6 bay)',
  },
  {
    id: 'moto',
    tabLabel: 'Motor',
    heading: 'Dealer Motor Khusus',
    desc: 'Motor harian maupun sport dapat dibeli sejak hari pertama. Setelah mencapai Level 2, bangun gedung cabang khusus Motor di South Ave.',
    unlockNote: 'Cabang terbuka di Bisnis Lv.2 (Rp 22 Jt)',
    displayNote: '4 bay pameran khusus Motor + bonus penawaran',
  },
  {
    id: 'truck',
    tabLabel: 'Truk',
    heading: 'Dealer Truk Niaga',
    desc: 'Unit angkut ringan hingga truk kargo berat. Cabang khusus Truk Niaga kini dapat dibangun langsung sejak Bisnis Lv.1.',
    unlockNote: 'Cabang terbuka sejak Bisnis Lv.1 (Rp 45 Jt)',
    displayNote: '3 bay kargo berat + bonus negosiasi',
  },
  {
    id: 'bus',
    tabLabel: 'Bus',
    heading: 'Dealer Bus & Karoseri',
    desc: 'Armada bus kota dan antar-kota bernilai tinggi. Pada Level 4, buka terminal pameran Bus khusus berkapasitas besar.',
    unlockNote: 'Cabang terbuka di Bisnis Lv.4 (Rp 70 Jt)',
    displayNote: '3 bay terminal bus + bonus penawaran',
  },
];

/**
 * Renders the web Landing Page as the entry point before entering the 3D simulator.
 * A lightweight lazy-loaded turntable previews the game's actual 3D vehicle models
 * and is fully disposed before the main 3D world boots.
 */
export function renderMainMenu(
  root: HTMLElement,
  sfx: SoundEngine,
  callbacks: MainMenuCallbacks,
): () => void {
  const meta = callbacks.savedMeta;
  const isNativeAndroid = Capacitor.isNativePlatform();
  const isInstalledApp = isStandaloneInstalled();
  let activeCategory: VehicleCategory = 'car';
  let activeModelIndex = 0;
  let activeColorHex = LANDING_PREVIEW_MODELS.car[0]!.defaultColor;
  let previewDisposed = false;
  let previewCtrl: LandingVehiclePreviewController | null = null;

  root.className = 'landing-root';
  root.innerHTML = `
    <div class="lp-shell">
      <header class="lp-header">
        <div class="lp-container lp-nav-row">
          <a class="lp-brand" href="#top" aria-label="Automotive Empire Beranda">
            <img
              class="lp-brand-logo"
              src="/images/logo.png"
              alt="Automotive Empire x Techsoe"
              width="1024"
              height="347"
              fetchpriority="high"
            />
          </a>
          <nav class="lp-nav-links" aria-label="Navigasi Landing Page">
            <a class="lp-nav-anchor" href="#distrik">Distrik 3D</a>
            <a class="lp-nav-anchor" href="#alur">Alur Bisnis</a>
          </nav>
          <div class="lp-nav-actions">
            <button type="button" class="btn lp-icon-compact" id="menu-settings" aria-label="Pengaturan Game">
              ${renderIcon('settings', 16)}<span class="lp-nav-btn-label">Pengaturan</span>
            </button>
            <button type="button" class="btn btn-primary lp-header-cta" id="menu-header-play">
              ${renderIcon('play', 15)}<span>${meta ? 'Lanjutkan' : 'Mulai Main'}</span>
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        <section class="lp-hero">
          <div class="lp-container lp-hero-grid">
            <div class="lp-hero-copy">
              <div class="lp-kicker">Simulator Dealership &amp; Restorasi 3D</div>
              <h1 class="lp-title">Bangun kerajaan showroom otomotif dari garasi kecil.</h1>
              <p class="lp-lead">
                Mulai dengan modal ${formatIDR(STARTING_CAPITAL_IDR)}. Beli kendaraan dari pasar, perumahan, atau lelang, siapkan di bengkel, lalu pajang dan negosiasikan tawaran pembeli. Gaji staf dan bunga pinjaman ikut dihitung dalam arus kas harian.
              </p>
              <div class="lp-cta-row">
                ${
                  meta
                    ? `<button type="button" class="btn btn-positive lp-cta-main" id="menu-continue">
                        ${renderIcon('play', 16)}
                        <span>Lanjutkan Bisnis · Hari ${meta.day} (${formatIDR(meta.balance)})</span>
                      </button>
                      <button type="button" class="btn lp-cta-main" id="menu-play">
                        <span>Mulai Bisnis Baru</span>
                      </button>`
                    : `<button type="button" class="btn btn-primary lp-cta-main" id="menu-play">
                        ${renderIcon('play', 16)}
                        <span>Mulai Bermain</span>
                      </button>`
                }
                ${
                  isInstalledApp
                    ? ''
                    : `<button type="button" class="btn lp-cta-main" id="menu-home-screen">
                        ${renderIcon('homePlus', 16)}
                        <span>Tambahkan ke Layar Utama</span>
                      </button>`
                }
                ${
                  isNativeAndroid
                    ? ''
                    : `<button type="button" class="btn lp-cta-main" id="menu-download-apk">
                        ${renderIcon('download', 16)}
                        <span>Download APK</span>
                      </button>`
                }
              </div>
              <p class="lp-save-note">
                Game dikembangkan oleh <a class="lp-inline-link" href="https://www.techsoe.com" target="_blank" rel="noopener noreferrer">www.techsoe.com</a> · Berjalan langsung di browser &amp; Android (mode lanskap) dengan penyimpanan lokal otomatis.
              </p>
            </div>

            <aside class="lp-spec-card" aria-label="Pratinjau Model Kendaraan 3D">
              <div class="lp-spec-head">
                <div>
                  <div class="lp-spec-title">Pratinjau Model 3D</div>
                  <div class="lp-spec-sub">Geser untuk memutar · pilih kategori, unit, &amp; warna cat</div>
                </div>
              </div>
              <div class="lp-tab-row" role="tablist" aria-label="Kategori Kendaraan">
                ${BRANCH_SPECS.map(
                  (spec) => `
                  <button
                    type="button"
                    class="lp-tab-btn"
                    role="tab"
                    data-cat="${spec.id}"
                    aria-selected="${spec.id === activeCategory ? 'true' : 'false'}"
                  >${spec.tabLabel}</button>
                `,
                ).join('')}
              </div>

              <div class="lp-preview-stage">
                <div class="lp-preview-viewport-wrap">
                  <div
                    class="lp-preview-viewport"
                    id="lp-preview-viewport"
                    role="img"
                    aria-label="Preview 3D interaktif kendaraan Automotive Empire"
                  >
                    <div class="lp-preview-fallback">Memuat model 3D...</div>
                  </div>
                  <button
                    type="button"
                    class="lp-preview-arrow lp-preview-prev"
                    id="lp-preview-prev"
                    aria-label="Model sebelumnya"
                  >${renderIcon('left', 16)}</button>
                  <button
                    type="button"
                    class="lp-preview-arrow lp-preview-next"
                    id="lp-preview-next"
                    aria-label="Model berikutnya"
                  >${renderIcon('right', 16)}</button>
                  <div class="lp-preview-count" id="lp-preview-count">1 / 5</div>
                </div>

                <div class="lp-preview-info">
                  <div class="lp-preview-model-name" id="lp-preview-name">Veloce GT-R8</div>
                  <div class="lp-preview-tagline" id="lp-preview-tagline">Showroom VIP · 2 Pintu &amp; Kap Mesin</div>
                </div>

                <div class="lp-preview-controls">
                  <div class="lp-swatch-row" role="group" aria-label="Pilih warna cat">
                    ${PREVIEW_PAINTS.map(
                      (paint) => `
                      <button
                        type="button"
                        class="lp-swatch"
                        data-color="${paint.hex}"
                        title="${paint.label}"
                        aria-label="Warna ${paint.label}"
                        aria-pressed="${paint.hex === activeColorHex ? 'true' : 'false'}"
                        style="--swatch-color: ${paint.hex};"
                      ></button>
                    `,
                    ).join('')}
                  </div>
                  <div class="lp-preview-toggles">
                    <button type="button" class="lp-mini-btn" id="lp-preview-doors" aria-pressed="false">
                      <span>Buka Pintu</span>
                    </button>
                    <button type="button" class="lp-mini-btn is-active" id="lp-preview-lights" aria-pressed="true">
                      ${renderIcon('sun', 14)}
                      <span>Lampu</span>
                    </button>
                  </div>
                </div>
              </div>

              <div class="lp-spec-body" id="lp-spec-panel"></div>
              <div class="lp-spec-stats">
                <div>
                  <div class="lp-stat-label">Modal Awal</div>
                  <div class="lp-stat-val">Rp 100 Jt</div>
                </div>
                <div>
                  <div class="lp-stat-label">Zona Kota 3D</div>
                  <div class="lp-stat-val">10 Distrik</div>
                </div>
                <div>
                  <div class="lp-stat-label">Simpan Data</div>
                  <div class="lp-stat-val">IndexedDB</div>
                </div>
              </div>
            </aside>
          </div>
        </section>

        <section class="lp-section" id="distrik">
          <div class="lp-container lp-split">
            <div>
              <h2 class="lp-section-title">Kota 3D dengan siklus siang-malam dan kokpit interaktif.</h2>
              <p class="lp-section-copy">
                Atur nama, gender, dan tampilan karakter. Jelajahi kota, periksa kendaraan dengan membuka kap dan pintu, lalu kemudikan unit memakai kamera orang ketiga atau kokpit dengan speedometer aktif.
              </p>
              <p class="lp-section-copy">
                Staf berjalan menuju pos kerja sesuai perannya selama jam operasional, lalu kembali ke area rumah setelah shift. Gunakan Smartphone untuk membuka Bengkel, Bursa, Sparepart, Keuangan, atau GPS.
              </p>
            </div>
            <ul class="lp-zone-list">
              <li class="lp-zone-item">
                <div class="lp-zone-name">Bengkel &amp; Toko Part</div>
                <div class="lp-zone-role">Servis bodi, mesin, interior, cat kustom, dan ganti ban atau aki dari stok sparepart.</div>
              </li>
              <li class="lp-zone-item">
                <div class="lp-zone-name">Showroom Utama</div>
                <div class="lp-zone-role">Pasang nama showroom sendiri, terima pembeli NPC, dan upgrade hingga Showroom VIP.</div>
              </li>
              <li class="lp-zone-item">
                <div class="lp-zone-name">Pasar, Perumahan &amp; Lelang</div>
                <div class="lp-zone-role">Tawar mobil warga kompleks, negosiasi penjual pasar, atau ikut lelang aset sitaan.</div>
              </li>
              <li class="lp-zone-item">
                <div class="lp-zone-name">Cabang Motor, Truk &amp; Bus</div>
                <div class="lp-zone-role">Bangun dealer Truk mulai Bisnis Lv.1, Motor di Lv.2, dan Bus di Lv.4.</div>
              </li>
              <li class="lp-zone-item">
                <div class="lp-zone-name">Bank Sentral &amp; Keuangan</div>
                <div class="lp-zone-role">Ajukan kredit dengan bunga dan tenor berbeda, bayar pinjaman, lalu pantau gaji dan transaksi usaha.</div>
              </li>
              <li class="lp-zone-item">
                <div class="lp-zone-name">SPBU &amp; Lintasan Uji Coba</div>
                <div class="lp-zone-role">Cuci dan cek cepat unit sebelum dipajang, atau uji performa langsung di sirkuit selatan.</div>
              </li>
            </ul>
          </div>
        </section>

        <section class="lp-section" id="alur">
          <div class="lp-container">
            <h2 class="lp-section-title">Alur Bisnis Dealership</h2>
            <div class="lp-loop-grid">
              <article class="lp-step">
                <div class="lp-step-num">01</div>
                <h3 class="lp-step-title">Inspeksi &amp; Beli Murah</h3>
                <p class="lp-step-desc">Cek riwayat serta kondisi fisik di Pasar, Komplek Perumahan, atau Lelang Sitaan sebelum menawar.</p>
              </article>
              <article class="lp-step">
                <div class="lp-step-num">02</div>
                <h3 class="lp-step-title">Restorasi di Bengkel</h3>
                <p class="lp-step-desc">Pulihkan bodi, mesin, kabin, ban, dan kilau cat agar nilai pasar kendaraan melonjak.</p>
              </article>
              <article class="lp-step">
                <div class="lp-step-num">03</div>
                <h3 class="lp-step-title">Pajang &amp; Negosiasi</h3>
                <p class="lp-step-desc">Tetapkan harga jual dan hadapi pembeli dengan tingkat kesabaran serta karakter berbeda.</p>
              </article>
              <article class="lp-step">
                <div class="lp-step-num">04</div>
                <h3 class="lp-step-title">Kelola Staf &amp; Arus Kas</h3>
                <p class="lp-step-desc">Rekrut staf tanpa biaya awal, bayar gaji setiap hari, dan manfaatkan keahlian mereka. Ikuti fokus usaha dari persiapan hingga penjualan, atau ajukan pinjaman Bank Sentral untuk kebutuhan modal.</p>
              </article>
            </div>
          </div>
        </section>
      </main>

      <footer class="lp-container lp-footer">
        <div class="lp-footer-meta">
          Automotive Empire · Game dikembangkan oleh <a class="lp-inline-link" href="https://www.techsoe.com" target="_blank" rel="noopener noreferrer">www.techsoe.com</a>
        </div>
        <div class="lp-footer-actions">
          ${
            isInstalledApp
              ? ''
              : `<button type="button" class="btn lp-footer-btn" id="menu-footer-home">
                  ${renderIcon('homePlus', 15)}<span>Layar Utama</span>
                </button>`
          }
          ${
            isNativeAndroid
              ? ''
              : `<button type="button" class="btn lp-footer-btn" id="menu-footer-apk">
                  ${renderIcon('download', 15)}<span>Download APK</span>
                </button>`
          }
          <button type="button" class="btn lp-footer-btn" id="menu-footer-settings">Pengaturan</button>
          <button type="button" class="btn btn-primary lp-footer-btn lp-footer-cta" id="menu-footer-play">
            <span>${meta ? 'Lanjutkan Bisnis' : 'Mulai Main'}</span>
          </button>
        </div>
      </footer>
    </div>
  `;

  const specPanel = root.querySelector<HTMLElement>('#lp-spec-panel');
  const previewViewport = root.querySelector<HTMLElement>('#lp-preview-viewport');
  const previewNameEl = root.querySelector<HTMLElement>('#lp-preview-name');
  const previewTaglineEl = root.querySelector<HTMLElement>('#lp-preview-tagline');
  const previewCountEl = root.querySelector<HTMLElement>('#lp-preview-count');
  const doorsBtn = root.querySelector<HTMLButtonElement>('#lp-preview-doors');
  const lightsBtn = root.querySelector<HTMLButtonElement>('#lp-preview-lights');
  const swatchBtns = root.querySelectorAll<HTMLButtonElement>('.lp-swatch');

  const getCurrentModels = () => LANDING_PREVIEW_MODELS[activeCategory];
  const getCurrentModel = () => {
    const list = getCurrentModels();
    return list[activeModelIndex % list.length] ?? list[0]!;
  };

  const syncSwatches = () => {
    swatchBtns.forEach((btn) => {
      btn.setAttribute(
        'aria-pressed',
        btn.dataset.color === activeColorHex ? 'true' : 'false',
      );
    });
  };

  const syncPreviewToggles = (state: VehiclePreviewState) => {
    if (doorsBtn) {
      doorsBtn.disabled = !state.canOpenParts;
      doorsBtn.classList.toggle('is-active', state.doorsOpen);
      doorsBtn.setAttribute('aria-pressed', state.doorsOpen ? 'true' : 'false');
      const span = doorsBtn.querySelector('span');
      if (span) {
        span.textContent = !state.canOpenParts
          ? 'Tanpa Pintu'
          : state.doorsOpen
            ? 'Tutup Pintu'
            : 'Buka Pintu';
      }
    }
    if (lightsBtn) {
      lightsBtn.classList.toggle('is-active', state.lightsOn);
      lightsBtn.setAttribute('aria-pressed', state.lightsOn ? 'true' : 'false');
    }
  };

  const updateModelMeta = () => {
    const list = getCurrentModels();
    const spec = getCurrentModel();
    if (previewNameEl) previewNameEl.textContent = spec.modelName;
    if (previewTaglineEl) previewTaglineEl.textContent = spec.tagline;
    if (previewCountEl) previewCountEl.textContent = `${activeModelIndex + 1} / ${list.length}`;
    if (previewViewport) {
      previewViewport.setAttribute(
        'aria-label',
        `Preview 3D interaktif ${spec.modelName}`,
      );
    }
    syncSwatches();
  };

  const applyActiveVehicle = (resetColor = true) => {
    const spec = getCurrentModel();
    if (resetColor) {
      activeColorHex = spec.defaultColor;
    }
    updateModelMeta();
    if (previewCtrl) {
      const nextState = previewCtrl.setVehicle(spec, activeColorHex);
      syncPreviewToggles(nextState);
    }
  };

  const renderSpec = (cat: VehicleCategory) => {
    const spec = BRANCH_SPECS.find((s) => s.id === cat) ?? BRANCH_SPECS[0]!;
    if (!specPanel) return;
    specPanel.innerHTML = `
      <div class="lp-spec-cat-title">${spec.heading}</div>
      <div class="lp-spec-kv">
        <div><span>Status:</span> ${spec.unlockNote}</div>
        <div><span>Kapasitas:</span> ${spec.displayNote}</div>
      </div>
    `;
  };
  renderSpec(activeCategory);
  updateModelMeta();

  if (previewViewport) {
    void import('@/ui/components/LandingVehiclePreview')
      .then((mod) => {
        if (previewDisposed) return;
        const mounted = mod.mountLandingVehiclePreview(
          previewViewport,
          getCurrentModel(),
          activeColorHex,
          syncPreviewToggles,
        );
        if (!mounted) {
          previewViewport.innerHTML =
            '<div class="lp-preview-fallback">Pratinjau 3D tidak tersedia di perangkat ini.</div>';
          return;
        }
        previewCtrl = mounted;
      })
      .catch(() => {
        if (!previewDisposed && previewViewport) {
          previewViewport.innerHTML =
            '<div class="lp-preview-fallback">Gagal memuat pratinjau model 3D.</div>';
        }
      });
  }

  const tabBtns = root.querySelectorAll<HTMLButtonElement>('.lp-tab-btn');
  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const cat = btn.dataset.cat as VehicleCategory | undefined;
      if (!cat) return;
      sfx.play('click');
      activeCategory = cat;
      activeModelIndex = 0;
      tabBtns.forEach((other) => {
        other.setAttribute('aria-selected', other === btn ? 'true' : 'false');
      });
      renderSpec(cat);
      applyActiveVehicle(true);
    });
  });

  root.querySelector('#lp-preview-prev')?.addEventListener('click', () => {
    const list = getCurrentModels();
    sfx.play('click');
    activeModelIndex = (activeModelIndex - 1 + list.length) % list.length;
    applyActiveVehicle(true);
  });

  root.querySelector('#lp-preview-next')?.addEventListener('click', () => {
    const list = getCurrentModels();
    sfx.play('click');
    activeModelIndex = (activeModelIndex + 1) % list.length;
    applyActiveVehicle(true);
  });

  swatchBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const hex = btn.dataset.color;
      if (!hex) return;
      sfx.play('click');
      activeColorHex = hex;
      syncSwatches();
      previewCtrl?.setColor(hex);
    });
  });

  doorsBtn?.addEventListener('click', () => {
    if (!previewCtrl || doorsBtn.disabled) return;
    sfx.play('click');
    previewCtrl.togglePartsOpen();
  });

  lightsBtn?.addEventListener('click', () => {
    if (!previewCtrl) return;
    sfx.play('click');
    previewCtrl.toggleLights();
  });

  const setLoadingState = (
    btn: HTMLButtonElement | null,
    loadingText: string,
  ): (() => void) => {
    if (!btn) return () => {};
    btn.disabled = true;
    const span = btn.querySelector('span');
    const prev = span ? span.textContent ?? '' : btn.textContent ?? '';
    if (span) {
      span.textContent = loadingText;
    } else {
      btn.textContent = loadingText;
    }
    return () => {
      btn.disabled = false;
      if (span) {
        span.textContent = prev;
      } else {
        btn.textContent = prev;
      }
    };
  };

  const triggerContinue = async (sourceBtn: HTMLButtonElement | null) => {
    sfx.play('click');
    enterBrowserFullscreen();
    const restoreBtn = setLoadingState(sourceBtn, 'Memuat Simulator 3D...');
    try {
      await callbacks.onContinue();
    } catch {
      restoreBtn();
    }
  };

  const triggerPrimaryAction = (sourceBtn: HTMLButtonElement | null) => {
    if (meta) {
      void triggerContinue(sourceBtn);
    } else {
      sfx.play('click');
      callbacks.onNewGame();
    }
  };

  root.querySelector<HTMLButtonElement>('#menu-continue')?.addEventListener('click', (e) => {
    void triggerContinue(e.currentTarget as HTMLButtonElement);
  });

  root.querySelector<HTMLButtonElement>('#menu-play')?.addEventListener('click', () => {
    sfx.play('click');
    callbacks.onNewGame();
  });

  root.querySelector<HTMLButtonElement>('#menu-header-play')?.addEventListener('click', (e) => {
    triggerPrimaryAction(e.currentTarget as HTMLButtonElement);
  });

  root.querySelector<HTMLButtonElement>('#menu-footer-play')?.addEventListener('click', (e) => {
    triggerPrimaryAction(e.currentTarget as HTMLButtonElement);
  });

  root.querySelector('#menu-settings')?.addEventListener('click', () => {
    sfx.play('click');
    callbacks.onOpenSettings();
  });

  root.querySelector('#menu-footer-settings')?.addEventListener('click', () => {
    sfx.play('click');
    callbacks.onOpenSettings();
  });

  const handleApkClick = () => {
    sfx.play('click');
    void callbacks.onDownloadApk();
  };

  const handleHomeScreenClick = () => {
    sfx.play('click');
    void callbacks.onAddHomeScreen();
  };

  root.querySelector('#menu-download-apk')?.addEventListener('click', handleApkClick);
  root.querySelector('#menu-footer-apk')?.addEventListener('click', handleApkClick);
  root.querySelector('#menu-home-screen')?.addEventListener('click', handleHomeScreenClick);
  root.querySelector('#menu-footer-home')?.addEventListener('click', handleHomeScreenClick);

  return () => {
    previewDisposed = true;
    previewCtrl?.dispose();
    previewCtrl = null;
  };
}
