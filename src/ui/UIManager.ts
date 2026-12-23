import type { SoundEngine } from '@/audio/SoundEngine';
import type { GameSession } from '@/core/GameSession';
import type {
  AppView,
  PaintFinish,
  PlayerCharacterId,
  PlayerGender,
  TransactionType,
  Vehicle,
} from '@/core/Types';
import { PAINT_SWATCHES } from '@/data/paints.config';
import { BUSINESS_UPGRADES } from '@/data/progression.config';
import { calcOverallCondition } from '@/economy/ValuationService';
import type { MarketFilter, MarketSort } from '@/marketplace/MarketplaceService';
import {
  resolveApkAvailability,
  triggerApkDownload,
} from '@/mobile/ApkDownloadService';
import {
  enterBrowserFullscreen,
  promptAddToHomeScreen,
} from '@/mobile/DisplayAndInstallService';
import { triggerHaptic } from '@/mobile/HapticsBridge';
import type {
  InteractionTarget,
  WorldSceneManager,
} from '@/scenes/WorldSceneManager';
import {
  DEFAULT_SAVE_SLOT,
  getAutoSaveSlotForMode,
} from '@/storage/IndexedDbStorage';
import type {
  GameStorageRepository,
  PreferencesRepository,
} from '@/storage/StoragePort';
import { BottomBar } from '@/ui/components/BottomBar';
import { MiniMap } from '@/ui/components/MiniMap';
import { ModalManager } from '@/ui/components/ModalManager';
import { SmartphoneDrawer } from '@/ui/components/SmartphoneDrawer';
import { ToastManager } from '@/ui/components/ToastManager';
import { TopHud } from '@/ui/components/TopHud';
import { PLAYER_CHARACTERS, renderPlayerPortrait } from '@/ui/components/PlayerProfileVisuals';
import { VirtualJoystick } from '@/ui/components/VirtualJoystick';
import { renderIcon } from '@/ui/icons';
import { openAuctionModal } from '@/ui/views/AuctionModal';
import { openApkDownloadModal } from '@/ui/views/ApkDownloadModal';
import { openDailySummaryModal } from '@/ui/views/DailySummaryModal';
import { renderDashboardView } from '@/ui/views/DashboardView';
import { renderFinanceView } from '@/ui/views/FinanceView';
import { openInspectionModal } from '@/ui/views/InspectionModal';
import { openJunkyardModal } from '@/ui/views/JunkyardModal';
import { openMorningStoryModal } from '@/ui/views/MorningStoryModal';
import { renderMainMenu } from '@/ui/views/MainMenuView';
import { renderMarketplaceView } from '@/ui/views/MarketplaceView';
import { openNegotiationModal } from '@/ui/views/NegotiationModal';
import { openNeighborhoodOfferModal } from '@/ui/views/NeighborhoodOfferModal';
import { openSettingsModal } from '@/ui/views/SettingsModal';
import { openSocialCodMeetupModal } from '@/ui/views/SocialCodMeetupModal';
import { openStaffConsultModal } from '@/ui/views/StaffConsultModal';
import { renderShowroomView } from '@/ui/views/ShowroomView';
import {
  renderSparepartStoreView,
  type PartsFilter,
} from '@/ui/views/SparepartStoreView';
import { openTutorialModal } from '@/ui/views/TutorialModal';
import {
  renderWorkshopView,
  type WorkshopViewState,
} from '@/ui/views/WorkshopView';
import { TOW_TRUCK_FUEL_ID } from '@/workshop/WorkshopService';
import { formatIDR } from '@/utils/format';

/**
 * Coordinates the walkable & drivable 3D simulator HUD, Minimap, Test Drive,
 * animated NPC negotiations, and Business Tablet overlay views.
 */
export class UIManager {
  private readonly session: GameSession;
  private readonly loadWorldScene: () => Promise<WorldSceneManager>;
  private worldSceneOrNull: WorldSceneManager | null = null;
  private worldScenePromise: Promise<WorldSceneManager> | null = null;
  private readonly sfx: SoundEngine;
  private readonly storage: GameStorageRepository;
  private readonly prefs: PreferencesRepository;
  private readonly uiRoot: HTMLElement;
  private readonly modal: ModalManager;
  private readonly toast: ToastManager;
  private readonly hud: TopHud;
  private readonly bottomBar: BottomBar;
  private readonly smartphone: SmartphoneDrawer;
  private readonly joystick: VirtualJoystick;
  private readonly minimap: MiniMap;

  private inGame = false;
  private enteringGame = false;
  private landingPreviewCleanup: (() => void) | null = null;
  private currentView: AppView = 'explore';
  private marketFilter: MarketFilter = 'all';
  private marketSort: MarketSort = 'price_asc';
  private partsFilter: PartsFilter = 'all';
  private financeFilter: 'all' | TransactionType = 'all';

  private stageEl: HTMLElement | null = null;
  private simControlsEl: HTMLElement | null = null;
  private driveControlsEl: HTMLElement | null = null;
  private testDriveBannerEl: HTMLElement | null = null;
  private interactBtn: HTMLButtonElement | null = null;
  private driveBtn: HTMLButtonElement | null = null;
  private camToggleBtn: HTMLButtonElement | null = null;
  private driveCamBtn: HTMLButtonElement | null = null;
  private carInspectStripEl: HTMLElement | null = null;
  private carHoodBtn: HTMLButtonElement | null = null;
  private carDoorBtn: HTMLButtonElement | null = null;
  private carTrunkBtn: HTMLButtonElement | null = null;
  private carInteriorBtn: HTMLButtonElement | null = null;
  private driveSpeedEl: HTMLElement | null = null;
  private driveFuelFillEl: HTMLElement | null = null;
  private driveFuelPctEl: HTMLElement | null = null;
  private driveSpbuBtn: HTMLButtonElement | null = null;
  private driveRecallBtn: HTMLButtonElement | null = null;
  private lastDrivenVehicleId: string | null = null;
  private activeTarget: InteractionTarget | null = null;
  private readonly driveHoldResetters: Array<() => void> = [];
  private readonly onKeyDownBound: (e: KeyboardEvent) => void;
  private readonly onWindowBlurBound: () => void;
  private readonly onDocVisibilityBound: () => void;

  private saveTimer: number | null = null;
  private uiSyncInterval: number | null = null;
  private buyerArrivalInterval: number | null = null;
  private testDriveCountdownTimer: number | null = null;
  private testDriveOnReturn: (() => void) | null = null;

  private readonly workshopState: WorkshopViewState = {
    selectedVehicleId: null,
    selectedComponent: 'engine',
    selectedPaintHex: PAINT_SWATCHES[0]!.hex,
    selectedFinish: 'gloss',
    isRepairing: false,
  };

  constructor(
    session: GameSession,
    loadWorldScene: () => Promise<WorldSceneManager>,
    sfx: SoundEngine,
    storage: GameStorageRepository,
    prefs: PreferencesRepository,
    uiRoot: HTMLElement,
    modalBackdrop: HTMLElement,
    toastContainer: HTMLElement,
  ) {
    this.session = session;
    this.loadWorldScene = loadWorldScene;
    this.sfx = sfx;
    this.storage = storage;
    this.prefs = prefs;
    this.uiRoot = uiRoot;
    this.modal = new ModalManager(modalBackdrop);
    this.toast = new ToastManager(toastContainer, session.bus);
    this.minimap = new MiniMap({
      onTeleportZone: (zone) => {
        this.sfx.play('click');
        this.exitDrivingCleanly();
        this.worldScene.teleportPlayerTo(zone);
        this.navigate('explore');
      },
      onToggleExpand: () => {
        this.sfx.play('click');
      },
    });

    this.joystick = new VirtualJoystick((x, y) => {
      this.worldSceneOrNull?.player.setJoystickInput(x, y);
    });

    this.smartphone = new SmartphoneDrawer(session, sfx, {
      onOpenApp: (view) => this.navigate(view),
      onTeleportZone: (zone) => {
        this.exitDrivingCleanly();
        this.worldScene.teleportPlayerTo(zone);
        this.navigate('explore');
      },
      onRecallParked: () => {
        const recalled = this.worldScene.recallAllParkedVehicles(
          this.session.store.getState(),
        );
        if (recalled > 0) {
          this.session.bus.emit('toast:show', {
            message: `${recalled} kendaraan diparkirkan kembali ke slot Bengkel/Showroom.`,
            level: 'info',
          });
        }
      },
      getParkedCount: () => this.worldScene.getParkedOverrideIds().length,
      onClose: () => {
        this.hud.setActiveState(this.currentView, false);
      },
      onSoundToggled: () => {
        this.hud.refresh();
      },
    });

    this.hud = new TopHud(session, sfx, {
      onTogglePhone: () => this.toggleSmartphone(),
      onBackToMenu: () => {
        this.exitDrivingCleanly();
        void this.flushAutoSave().then(() => this.showMainMenu());
      },
      onOpenSettings: () => this.openSettings(),
      onOpenProfile: () => this.openPlayerProfile(),
      onShowIosFullscreenGuide: () => this.openIosFullscreenModal(),
      onNextDay: () => {
        this.exitDrivingCleanly();
        const res = this.session.advanceDay();
        this.worldScene.resetMorning();
        this.worldScene.syncWorldState(this.session.store.getState());
        this.refreshControlLayers();
        this.renderActiveView();

        openDailySummaryModal(
          {
            previousDay: res.previousDaySummary.day,
            revenue: res.previousDaySummary.revenue,
            expenses: res.previousDaySummary.expenses,
            profit: res.previousDaySummary.profit,
            newDay: res.day,
            newOffersCount: res.newOffersCount,
            event: this.session.store.getState().dailyEvent,
          },
          this.sfx,
          this.modal,
        );
      },
    });

    this.bottomBar = new BottomBar(session, sfx, {
      onSelectVehicle: (vehicleId) => {
        if (this.workshopState.selectedVehicleId && this.workshopState.selectedVehicleId !== vehicleId) {
          this.worldScene.clearVehiclePaintPreview(this.workshopState.selectedVehicleId);
        }
        this.workshopState.selectedVehicleId = vehicleId;
        this.workshopState.lastResultNote = undefined;
        const picked = this.session.store
          .getState()
          .vehicles.find((v) => v.id === vehicleId);
        if (picked) {
          this.workshopState.selectedPaintHex = picked.color;
          this.workshopState.selectedFinish = picked.finish;
        }
        this.renderActiveView();
      },
      onOpenPhone: () => {
        this.navigate('explore');
        this.openSmartphone();
      },
      onReturnToWalk: () => this.navigate('explore'),
    });

    this.session.bus.on('negotiation:deal', ({ offerId, vehicleId, customerName }) => {
      this.worldSceneOrNull?.startCustomerVehicleDeparture(
        offerId,
        vehicleId,
        customerName,
      );
    });

    this.session.bus.on('state:changed', ({ reason }) => {
      this.worldSceneOrNull?.syncWorldState(this.session.store.getState(), reason);
      if (this.inGame) {
        this.hud.refresh();
        this.smartphone.refresh();
        this.scheduleAutoSave();
      }
      if (reason === 'negotiation:sale_settled' || reason === 'auction:won') {
        triggerHaptic('medium');
      }
      if (reason.startsWith('settings:') || reason === 'tutorial:completed') {
        void this.prefs.saveSettings(this.session.store.getState().settings);
      }
    });

    this.session.bus.on('vehicle:selected', ({ vehicleId }) => {
      this.workshopState.selectedVehicleId = vehicleId;
      const picked = vehicleId
        ? this.session.store.getState().vehicles.find((v) => v.id === vehicleId)
        : undefined;
      if (picked) {
        this.workshopState.selectedPaintHex = picked.color;
        this.workshopState.selectedFinish = picked.finish;
      }
    });

    this.onKeyDownBound = (e: KeyboardEvent) => {
      if (!this.inGame) return;
      const target = e.target;
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement
      ) {
        return;
      }

      if (e.code === 'Escape') {
        if (
          this.worldSceneOrNull?.isTowingInProgress() ||
          this.minimap.isExpanded() ||
          this.modal.isOpen() ||
          this.smartphone.isOpen() ||
          this.worldSceneOrNull?.isInspectingInterior() ||
          (this.inGame && this.currentView !== 'explore')
        ) {
          e.preventDefault();
          this.handleHardwareBack();
        }
        return;
      }

      if (this.modal.isOpen() || this.minimap.isExpanded() || !this.inGame) return;

      if (e.code === 'KeyP' || e.code === 'Tab') {
        e.preventDefault();
        this.sfx.play('click');
        this.toggleSmartphone();
        return;
      }

      if (this.smartphone.isOpen() || this.currentView !== 'explore') return;

      if (e.code === 'KeyE' && !this.worldScene.isDriving() && this.activeTarget) {
        e.preventDefault();
        this.handleInteract();
        return;
      }

      if (e.code === 'KeyF') {
        if (this.worldScene.isDriving()) {
          e.preventDefault();
          this.sfx.play('click');
          this.exitDrivingCleanly();
        } else if (
          this.activeTarget &&
          (this.activeTarget.kind === 'workshop_vehicle' ||
            this.activeTarget.kind === 'showroom_vehicle' ||
            this.activeTarget.kind === 'tow_truck_parked')
        ) {
          e.preventDefault();
          this.tryEnterTargetVehicle(this.activeTarget.id);
        }
      }
    };

    window.addEventListener('keydown', this.onKeyDownBound);
    this.onWindowBlurBound = () => this.resetAllTouchInputs();
    this.onDocVisibilityBound = () => {
      if (document.hidden) this.resetAllTouchInputs();
    };
    window.addEventListener('blur', this.onWindowBlurBound);
    document.addEventListener('visibilitychange', this.onDocVisibilityBound);
    window.addEventListener('pagehide', () => {
      this.resetAllTouchInputs();
      if (this.inGame) void this.flushAutoSave();
    });
  }

  private scheduleAutoSave(): void {
    if (this.saveTimer !== null) {
      window.clearTimeout(this.saveTimer);
    }
    this.saveTimer = window.setTimeout(() => {
      this.saveTimer = null;
      void this.flushAutoSave();
    }, 250);
  }

  async flushAutoSave(): Promise<void> {
    try {
      const state = this.session.store.getState();
      await this.storage.saveGame(
        state,
        getAutoSaveSlotForMode(state.gameMode),
      );
    } catch {
      // Ignore transient storage write failures
    }
  }

  private get worldScene(): WorldSceneManager {
    if (!this.worldSceneOrNull) {
      throw new Error('WorldSceneManager requested before game session started.');
    }
    return this.worldSceneOrNull;
  }

  private async ensureWorldScene(): Promise<WorldSceneManager> {
    if (this.worldSceneOrNull) return this.worldSceneOrNull;
    if (!this.worldScenePromise) {
      this.worldScenePromise = this.loadWorldScene()
        .then((scene) => {
          scene.setOnProximityTargetChange((target) => {
            this.activeTarget = target;
            this.refreshInteractButton();
          });
          scene.setOnTimeUpdate((snap) => {
            if (this.inGame) {
              this.hud.updateTime(snap);
              this.smartphone.updateTime(snap);
            }
          });
          scene.setOnDayEnd(() => {
            if (!this.inGame) return;
            const result = this.session.advanceDay();
            this.renderActiveView();
            this.session.bus.emit('toast:show', {
              message: `Hari ${result.day} dimulai otomatis. Gaji staf dan biaya harian telah diproses.`,
              level: 'info',
            });
          });
          scene.setOnFuelUpdate((vehicleId, nextFuel, isEmptyJustHit) => {
            this.session.store.updateSilent((draft) => {
              if (vehicleId === TOW_TRUCK_FUEL_ID) {
                draft.towTruckFuel = nextFuel;
              } else {
                const target = draft.vehicles.find((v) => v.id === vehicleId);
                if (target) target.fuel = nextFuel;
              }
            });
            if (isEmptyJustHit) {
              this.sfx.play('error');
              this.session.bus.emit('toast:show', {
                message: 'Bensin habis! Kecepatan merangkak — menuju SPBU untuk isi bensin.',
                level: 'error',
              });
            }
          });
          scene.setOnNearSpbuDuringDrive((near) => {
            if (this.driveSpbuBtn) {
              this.driveSpbuBtn.style.display = near ? 'inline-flex' : 'none';
            }
          });
          this.worldSceneOrNull = scene;
          return scene;
        })
        .catch((err) => {
          this.worldScenePromise = null;
          throw err;
        });
    }
    return this.worldScenePromise;
  }

  private preloadWorldScene(): void {
    void this.ensureWorldScene().catch(() => {});
  }

  isInGameSession(): boolean {
    return this.inGame;
  }

  handleHardwareBack(): boolean {
    if (this.worldSceneOrNull?.isTowingInProgress()) {
      this.worldSceneOrNull.skipTowAnimation();
      return true;
    }
    if (this.minimap.isExpanded()) {
      this.minimap.collapse();
      return true;
    }
    if (this.modal.isOpen()) {
      this.modal.close();
      return true;
    }
    if (this.smartphone.isOpen()) {
      this.smartphone.close();
      return true;
    }
    if (this.worldSceneOrNull?.isInspectingInterior()) {
      this.worldSceneOrNull.exitInteriorInspect();
      this.refreshInteractButton();
      return true;
    }
    if (this.worldSceneOrNull?.isDriving()) {
      this.exitDrivingCleanly();
      return true;
    }
    if (this.inGame) {
      if (this.currentView !== 'explore') {
        this.navigate('explore');
        return true;
      }
      void this.flushAutoSave().then(() => this.showMainMenu());
      return true;
    }
    return false;
  }

  async boot(): Promise<void> {
    await this.showMainMenu();
  }

  private disposeLandingPreview(): void {
    const cleanup = this.landingPreviewCleanup;
    this.landingPreviewCleanup = null;
    cleanup?.();
  }

  private async showMainMenu(): Promise<void> {
    this.disposeLandingPreview();
    this.inGame = false;
    document.body.classList.remove('in-game-mode');
    this.smartphone.close();
    this.stopUiSyncLoop();
    this.joystick.reset();
    this.sfx.stopEngineLoop();
    if (this.worldSceneOrNull) {
      this.worldSceneOrNull.setExploreMode(false);
      this.worldSceneOrNull.pause();
    }

    const saves = await this.storage.listSaves();
    const autoSaves = saves.filter(
      (s) => s.slotId === DEFAULT_SAVE_SLOT || s.slotId === 'autosave_free',
    );
    autoSaves.sort((a, b) => b.updatedAt - a.updatedAt);
    const autoMeta = autoSaves[0] ?? null;

    this.disposeLandingPreview();
    this.landingPreviewCleanup = renderMainMenu(this.uiRoot, this.sfx, {
      savedMeta: autoMeta,
      onContinue: async () => {
        try {
          const targetSlot = autoMeta?.slotId ?? DEFAULT_SAVE_SLOT;
          const saved = await this.storage.loadSave(targetSlot);
          if (saved) {
            this.session.store.replaceState(saved, 'storage:continue');
            this.session.marketplace.ensureListingsPopulated();
            this.session.neighborhood.ensureListingsPopulated();
            this.session.auction.ensureLotsPopulated();
            this.session.socialCod.ensureListingsPopulated();
            this.session.junkyard.ensureLotsPopulated();
          }
          await this.enterGame();
        } catch (err) {
          this.session.bus.emit('toast:show', {
            message: 'Gagal memuat game 3D. Silakan coba ketuk ulang.',
            level: 'error',
          });
          throw err;
        }
      },
      onNewGame: () => {
        this.preloadWorldScene();
        if (autoMeta) {
          this.confirmOverwriteNewGame();
        } else {
          this.startFreshAndEnter();
        }
      },
      onOpenSettings: () => this.openSettings(),
      onDownloadApk: () => this.handleApkDownloadRequest(),
      onAddHomeScreen: () => this.handleAddHomeScreenRequest(),
    });
  }

  private async handleAddHomeScreenRequest(): Promise<void> {
    const outcome = await promptAddToHomeScreen();
    if (outcome === 'accepted') {
      this.session.bus.emit('toast:show', {
        message: 'Aplikasi berhasil ditambahkan ke halaman depan perangkat!',
        level: 'success',
      });
      void this.showMainMenu();
      return;
    }
    if (outcome === 'dismissed') {
      return;
    }

    const card = this.modal.open(`
      <div class="modal-header">
        <div class="modal-title">Tambahkan ke Halaman Depan</div>
        <button type="button" class="modal-close" id="ahs-close" aria-label="Tutup">${renderIcon('close', 16)}</button>
      </div>
      <p class="panel-sub" style="line-height:1.5;">
        Pasang Automotive Empire ke layar utama agar terbuka layar penuh otomatis tanpa bilah alamat browser:
      </p>
      <ol class="panel-sub" style="line-height:1.55; padding-left:18px; display:flex; flex-direction:column; gap:6px;">
        <li><strong>Android Chrome / Edge:</strong> Ketuk ikon menu browser (<code>&#8942;</code>) lalu pilih <strong>Tambahkan ke layar utama</strong> atau <strong>Instal aplikasi</strong>.</li>
        <li><strong>iPhone / iPad Safari:</strong> Ketuk tombol <strong>Bagikan</strong> lalu pilih <strong>Tambah ke Layar Utama</strong>.</li>
        <li><strong>Atau di dalam game:</strong> Ketuk ikon <strong>Layar Penuh</strong> di kanan atas HUD untuk menghilangkan bilah browser saat bermain.</li>
      </ol>
      <button type="button" class="btn btn-primary btn-block" id="ahs-ok">Mengerti</button>
    `);

    card.querySelector('#ahs-close')?.addEventListener('click', () => this.modal.close());
    card.querySelector('#ahs-ok')?.addEventListener('click', () => this.modal.close());
  }

  private openIosFullscreenModal(): void {
    const card = this.modal.open(`
      <div class="modal-header">
        <div class="modal-title">Layar Penuh di iPhone / iPad</div>
        <button type="button" class="modal-close" id="iosfs-close" aria-label="Tutup">${renderIcon('close', 16)}</button>
      </div>
      <p class="panel-sub" style="line-height:1.45;">
        Safari iOS membatasi tombol fullscreen otomatis dari web, namun Anda dapat langsung membuat tampilan layar penuh lewat dua cara cepat:
      </p>
      <ol class="panel-sub" style="line-height:1.45; padding-left:16px; display:flex; flex-direction:column; gap:5px;">
        <li><strong>Di Safari langsung:</strong> Ketuk ikon menu di bilah alamat (<code>aA</code> / ikon menu halaman) lalu pilih <strong>Sembunyikan Toolbar</strong>.</li>
        <li><strong>Layar penuh permanen tanpa bilah:</strong> Ketuk tombol <strong>Bagikan</strong> (Share) lalu pilih <strong>Tambah ke Layar Utama</strong>, lalu buka game dari ikon tersebut.</li>
      </ol>
      <button type="button" class="btn btn-primary btn-block" id="iosfs-ok">Mengerti</button>
    `);
    card.querySelector('#iosfs-close')?.addEventListener('click', () => this.modal.close());
    card.querySelector('#iosfs-ok')?.addEventListener('click', () => this.modal.close());
  }

  private async handleApkDownloadRequest(): Promise<void> {
    const apk = await resolveApkAvailability();
    if (apk.available && apk.url) {
      triggerApkDownload(apk.url, apk.version);
      this.session.bus.emit('toast:show', {
        message: `Mengunduh Automotive-Empire-v${apk.version}.apk...`,
        level: 'success',
      });
      return;
    }
    openApkDownloadModal(apk, this.sfx, this.modal);
  }

  private confirmOverwriteNewGame(): void {
    const card = this.modal.open(`
      <div class="modal-header">
        <div class="modal-title">Mulai Bisnis Baru?</div>
        <button type="button" class="modal-close" id="ng-close" aria-label="Tutup">${renderIcon('close', 16)}</button>
      </div>
      <p class="panel-sub" style="line-height:1.5;">
        Memulai permainan baru akan menimpa simpanan otomatis Anda saat ini (simpanan manual di Pengaturan tetap aman).
      </p>
      <div class="menu-row-2">
        <button type="button" class="btn" id="ng-cancel">Batal</button>
        <button type="button" class="btn btn-primary" id="ng-confirm">Mulai Baru</button>
      </div>
    `);

    card.querySelector('#ng-close')?.addEventListener('click', () => this.modal.close());
    card.querySelector('#ng-cancel')?.addEventListener('click', () => this.modal.close());
    card.querySelector('#ng-confirm')?.addEventListener('click', () => {
      this.modal.close();
      this.startFreshAndEnter();
    });
  }

  private startFreshAndEnter(): void {
    const card = this.modal.open(`
      <div class="modal-header">
        <div class="modal-title">Beri Nama Showroom Anda</div>
        <button type="button" class="modal-close" id="sn-close" aria-label="Tutup">${renderIcon('close', 16)}</button>
      </div>
      <p class="panel-sub" style="line-height:1.5;">
        Nama ini akan terpampang di papan nama 3D Showroom Anda dan tercatat pada profil bisnis.
      </p>
      <div>
        <label class="panel-sub" for="sn-input" style="display:block;margin-bottom:6px;">Nama Showroom (maks 28 karakter):</label>
        <input type="text" id="sn-input" class="input-control" maxlength="28" placeholder="Contoh: Garasi Nusantara" value="Showroom Otomotif" />
      </div>
      <button type="button" class="btn btn-primary btn-block" id="sn-start">Mulai Bisnis Sekarang</button>
    `);

    const launch = async () => {
      const startBtn = card.querySelector<HTMLButtonElement>('#sn-start');
      if (startBtn) {
        startBtn.disabled = true;
        startBtn.textContent = 'Memuat Dunia 3D...';
      }
      const input = card.querySelector<HTMLInputElement>('#sn-input');
      const chosen = input?.value ?? '';
      try {
        this.session.startNewGame(chosen);
        await this.flushAutoSave();
        this.modal.close();
        await this.enterGame();
      } catch {
        if (startBtn) {
          startBtn.disabled = false;
          startBtn.textContent = 'Mulai Bisnis Sekarang';
        }
        this.session.bus.emit('toast:show', {
          message: 'Gagal memulai dunia 3D. Silakan coba ketuk ulang.',
          level: 'error',
        });
      }
    };

    card.querySelector('#sn-close')?.addEventListener('click', () => this.modal.close());
    card.querySelector('#sn-start')?.addEventListener('click', () => {
      this.sfx.play('cash');
      enterBrowserFullscreen();
      void launch();
    });
    card.querySelector<HTMLInputElement>('#sn-input')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        this.sfx.play('cash');
        enterBrowserFullscreen();
        void launch();
      }
    });
  }

  private async enterGame(): Promise<void> {
    if (this.enteringGame) return;
    this.enteringGame = true;
    try {
      this.disposeLandingPreview();
      document.body.classList.add('in-game-mode');
      const scene = await this.ensureWorldScene();
      scene.resume();
      scene.resize();
      this.inGame = true;
      const state = this.session.store.getState();
      this.sfx.enabled = state.settings.sound;
      scene.setQuality(state.settings.quality);
      scene.syncWorldState(state);
      scene.resetMorning(state.day === 1 ? 6.6 : 7.0);
      scene.teleportPlayerTo('home');

      this.uiRoot.className = 'in-game';
      this.uiRoot.innerHTML = '';

      this.stageEl = document.createElement('main');
      this.stageEl.id = 'main-stage';

      this.simControlsEl = this.buildSimulatorControls();
      this.driveControlsEl = this.buildDriveControls();

      this.testDriveBannerEl = document.createElement('div');
      this.testDriveBannerEl.className = 'testdrive-banner';
      this.testDriveBannerEl.style.display = 'none';

      this.uiRoot.append(
        this.hud.getElement(),
        this.minimap.getElement(),
        this.testDriveBannerEl,
        this.stageEl,
        this.bottomBar.getElement(),
        this.simControlsEl,
        this.driveControlsEl,
        this.smartphone.getElement(),
      );

      this.startUiSyncLoop();
      this.navigate('explore');

      if (!state.settings.tutorialCompleted) {
        openMorningStoryModal(this.session, this.sfx, this.modal, {
          isFirstDay: true,
          onOpenTutorial: () => openTutorialModal(this.session, this.sfx, this.modal),
        });
      } else {
        this.session.bus.emit('toast:show', {
          message: `Selamat pagi di rumah! Hari ke-${state.day} siap dimulai.`,
          level: 'info',
        });
      }
    } catch (err) {
      document.body.classList.remove('in-game-mode');
      this.inGame = false;
      throw err;
    } finally {
      this.enteringGame = false;
    }
  }

  private startUiSyncLoop(): void {
    this.stopUiSyncLoop();
    this.uiSyncInterval = window.setInterval(() => {
      if (!this.inGame) return;
      if (this.currentView === 'explore') {
        this.minimap.draw(this.worldScene.getMinimapSnapshot());
      }
      if (this.worldScene.isDriving()) {
        this.sfx.updateEngineRpm(Math.abs(this.worldScene.drive.speed) / 16);
        if (this.driveSpeedEl) {
          this.driveSpeedEl.textContent = `${this.worldScene.getDrivenSpeedKmh()} km/h`;
        }
        if (this.driveFuelFillEl && this.driveFuelPctEl) {
          const fuelPct = Math.round(this.worldScene.getActiveDriveFuel());
          this.driveFuelFillEl.style.width = `${fuelPct}%`;
          this.driveFuelFillEl.className = `drive-fuel-fill ${
            fuelPct > 35 ? 'high' : fuelPct > 12 ? 'mid' : 'low'
          }`;
          this.driveFuelPctEl.textContent = `${fuelPct}%`;
        }
      }
    }, 100);

    this.buyerArrivalInterval = window.setInterval(() => {
      if (!this.inGame || this.modal.isOpen()) return;
      const listed = this.session.inventory
        .getShowroomVehicles()
        .filter((v) => v.listed);
      for (const v of listed) {
        const offer = this.session.showroom.generateOfferForVehicle(v, false);
        if (offer) {
          this.sfx.play('click');
          this.session.bus.emit('toast:show', {
            message: `${offer.customerName} berjalan masuk ke Showroom melihat ${v.name}!`,
            level: 'info',
          });
          if (this.currentView === 'showroom') {
            this.renderActiveView();
          }
          break;
        }
      }
    }, 18000);
  }

  private stopUiSyncLoop(): void {
    if (this.uiSyncInterval !== null) {
      window.clearInterval(this.uiSyncInterval);
      this.uiSyncInterval = null;
    }
    if (this.buyerArrivalInterval !== null) {
      window.clearInterval(this.buyerArrivalInterval);
      this.buyerArrivalInterval = null;
    }
  }

  private buildSimulatorControls(): HTMLElement {
    const wrap = document.createElement('div');
    wrap.id = 'sim-hud-controls';

    const rightBox = document.createElement('div');
    rightBox.className = 'sim-right-controls';

    this.carInspectStripEl = document.createElement('div');
    this.carInspectStripEl.className = 'car-inspect-strip';
    this.carInspectStripEl.style.display = 'none';

    this.carHoodBtn = document.createElement('button');
    this.carHoodBtn.type = 'button';
    this.carHoodBtn.className = 'btn';
    this.carHoodBtn.textContent = 'Kap Mesin';
    this.carHoodBtn.addEventListener('click', () => {
      const vid = this.getActiveVehicleId();
      if (!vid) return;
      this.sfx.play('click');
      this.worldScene.toggleVehicleHood(vid);
      this.refreshInteractButton();
    });

    this.carDoorBtn = document.createElement('button');
    this.carDoorBtn.type = 'button';
    this.carDoorBtn.className = 'btn';
    this.carDoorBtn.textContent = 'Buka Pintu';
    this.carDoorBtn.addEventListener('click', () => {
      const vid = this.getActiveVehicleId();
      if (!vid) return;
      this.sfx.play('click');
      this.worldScene.toggleVehicleDoors(vid);
      this.refreshInteractButton();
    });

    this.carTrunkBtn = document.createElement('button');
    this.carTrunkBtn.type = 'button';
    this.carTrunkBtn.className = 'btn';
    this.carTrunkBtn.textContent = 'Bagasi';
    this.carTrunkBtn.addEventListener('click', () => {
      const vid = this.getActiveVehicleId();
      if (!vid) return;
      this.sfx.play('click');
      this.worldScene.toggleVehicleTrunk(vid);
      this.refreshInteractButton();
    });

    this.carInteriorBtn = document.createElement('button');
    this.carInteriorBtn.type = 'button';
    this.carInteriorBtn.className = 'btn';
    this.carInteriorBtn.textContent = 'Lihat Interior';
    this.carInteriorBtn.addEventListener('click', () => {
      this.sfx.play('click');
      if (this.worldScene.isInspectingInterior()) {
        this.worldScene.exitInteriorInspect();
      } else {
        const vid = this.getActiveVehicleId();
        if (vid) this.worldScene.enterInteriorInspect(vid);
      }
      this.refreshInteractButton();
    });

    this.carInspectStripEl.append(
      this.carHoodBtn,
      this.carDoorBtn,
      this.carTrunkBtn,
      this.carInteriorBtn,
    );

    const actionRow = document.createElement('div');
    actionRow.className = 'sim-action-row';

    this.camToggleBtn = document.createElement('button');
    this.camToggleBtn.type = 'button';
    this.camToggleBtn.className = 'btn';
    this.camToggleBtn.innerHTML = `${renderIcon('camera', 15)}<span>Kamera: 3rd</span>`;
    this.camToggleBtn.addEventListener('click', () => {
      this.sfx.play('click');
      const mode = this.worldScene.toggleCameraMode();
      if (this.camToggleBtn) {
        this.camToggleBtn.innerHTML = `${renderIcon('camera', 15)}<span>${
          mode === 'third_person' ? 'Kamera: 3rd' : 'Kamera: 1st'
        }</span>`;
      }
    });

    this.interactBtn = document.createElement('button');
    this.interactBtn.type = 'button';
    this.interactBtn.className = 'btn btn-interact';
    this.interactBtn.disabled = true;
    this.interactBtn.innerHTML = `${renderIcon('hand', 16)}<span>Dekati Objek / NPC</span>`;
    this.interactBtn.addEventListener('click', () => {
      this.handleInteract();
    });

    this.driveBtn = document.createElement('button');
    this.driveBtn.type = 'button';
    this.driveBtn.className = 'btn btn-positive';
    this.driveBtn.style.display = 'none';
    this.driveBtn.innerHTML = `${renderIcon('wheel', 16)}<span>Kendarai</span>`;
    this.driveBtn.addEventListener('click', () => {
      if (
        this.activeTarget &&
        (this.activeTarget.kind === 'workshop_vehicle' ||
          this.activeTarget.kind === 'showroom_vehicle')
      ) {
        this.tryEnterTargetVehicle(this.activeTarget.id);
      }
    });

    actionRow.append(this.camToggleBtn, this.driveBtn, this.interactBtn);
    rightBox.append(this.carInspectStripEl, actionRow);
    wrap.append(this.joystick.getElement(), rightBox);
    return wrap;
  }

  private resetAllTouchInputs(): void {
    this.joystick.reset();
    for (const resetBtn of this.driveHoldResetters) {
      resetBtn();
    }
    this.worldSceneOrNull?.drive.setTouchControls({ throttle: 0, steer: 0 });
  }

  private buildDriveControls(): HTMLElement {
    const wrap = document.createElement('div');
    wrap.id = 'drive-hud-controls';
    this.driveHoldResetters.length = 0;

    const leftGroup = document.createElement('div');
    leftGroup.className = 'drive-pad-group';

    const makeHoldBtn = (
      className: string,
      html: string,
      label: string,
      onDown: () => void,
      onUp: () => void,
    ) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `btn ${className}`;
      btn.setAttribute('aria-label', label);
      btn.innerHTML = html;

      const heldPointers = new Set<number>();
      const releaseAll = () => {
        if (heldPointers.size === 0) return;
        for (const pid of heldPointers) {
          try {
            if (btn.hasPointerCapture?.(pid)) {
              btn.releasePointerCapture(pid);
            }
          } catch {
            // Ignore stale pointer id
          }
        }
        heldPointers.clear();
        btn.classList.remove('is-pressed');
        onUp();
      };

      const releaseOne = (e: PointerEvent) => {
        if (!heldPointers.has(e.pointerId)) return;
        heldPointers.delete(e.pointerId);
        try {
          if (btn.hasPointerCapture?.(e.pointerId)) {
            btn.releasePointerCapture(e.pointerId);
          }
        } catch {
          // Ignore stale pointer id
        }
        if (heldPointers.size === 0) {
          btn.classList.remove('is-pressed');
          onUp();
        }
      };

      btn.addEventListener('contextmenu', (e) => e.preventDefault());
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        heldPointers.add(e.pointerId);
        try {
          btn.setPointerCapture(e.pointerId);
        } catch {
          // Ignore when synthetic environment lacks pointer capture
        }
        btn.classList.add('is-pressed');
        onDown();
      });
      btn.addEventListener('pointerup', releaseOne);
      btn.addEventListener('pointercancel', releaseOne);
      btn.addEventListener('lostpointercapture', releaseOne);
      btn.addEventListener('pointerleave', (e) => {
        if (!btn.hasPointerCapture?.(e.pointerId)) {
          releaseOne(e);
        }
      });

      this.driveHoldResetters.push(releaseAll);
      return btn;
    };

    const syncSteer = () => {
      const left = steerLeft.classList.contains('is-pressed');
      const right = steerRight.classList.contains('is-pressed');
      this.worldScene.drive.setTouchControls({
        steer: left === right ? 0 : right ? 1 : -1,
      });
    };

    const steerLeft = makeHoldBtn(
      'btn-steer',
      renderIcon('left', 22),
      'Belok Kiri',
      syncSteer,
      syncSteer,
    );
    const steerRight = makeHoldBtn(
      'btn-steer',
      renderIcon('right', 22),
      'Belok Kanan',
      syncSteer,
      syncSteer,
    );
    leftGroup.append(steerLeft, steerRight);

    const rightBox = document.createElement('div');
    rightBox.className = 'sim-right-controls';

    const utilRow = document.createElement('div');
    utilRow.className = 'sim-action-row';

    const hornBtn = document.createElement('button');
    hornBtn.type = 'button';
    hornBtn.className = 'btn';
    hornBtn.innerHTML = `${renderIcon('horn', 15)}<span>Klakson</span>`;
    hornBtn.addEventListener('click', () => {
      this.sfx.play('horn');
      triggerHaptic('light');
    });

    this.driveCamBtn = document.createElement('button');
    this.driveCamBtn.type = 'button';
    this.driveCamBtn.className = 'btn';
    this.driveCamBtn.innerHTML = `${renderIcon('camera', 15)}<span>Kamera</span>`;
    this.driveCamBtn.addEventListener('click', () => {
      this.sfx.play('click');
      this.worldScene.toggleCameraMode();
    });

    this.driveSpeedEl = document.createElement('span');
    this.driveSpeedEl.id = 'drive-speed-pill';
    this.driveSpeedEl.className = 'drive-speed-pill';
    this.driveSpeedEl.textContent = '0 km/h';

    const fuelPill = document.createElement('span');
    fuelPill.className = 'drive-fuel-pill';
    fuelPill.id = 'drive-fuel-pill';
    fuelPill.innerHTML = `${renderIcon('fuel', 13)}<span class="drive-fuel-track"><span class="drive-fuel-fill high" id="drive-fuel-fill" style="width:100%"></span></span><strong id="drive-fuel-pct">100%</strong>`;
    this.driveFuelFillEl = fuelPill.querySelector('#drive-fuel-fill');
    this.driveFuelPctEl = fuelPill.querySelector('#drive-fuel-pct');

    this.driveSpbuBtn = document.createElement('button');
    this.driveSpbuBtn.type = 'button';
    this.driveSpbuBtn.className = 'btn btn-primary';
    this.driveSpbuBtn.style.display = 'none';
    this.driveSpbuBtn.innerHTML = `${renderIcon('fuel', 15)}<span>Isi Bensin</span>`;
    this.driveSpbuBtn.addEventListener('click', () => {
      this.sfx.play('click');
      this.resetAllTouchInputs();
      this.worldScene.drive.speed = 0;
      const drivenId = this.worldScene.getDrivenVehicleId();
      if (drivenId) this.lastDrivenVehicleId = drivenId;
      this.openSpbuModal();
    });

    this.driveRecallBtn = document.createElement('button');
    this.driveRecallBtn.type = 'button';
    this.driveRecallBtn.className = 'btn';
    this.driveRecallBtn.innerHTML = `${renderIcon('resetCam', 15)}<span>Balik Slot</span>`;
    this.driveRecallBtn.addEventListener('click', () => {
      const drivenId = this.worldScene.getDrivenVehicleId();
      if (!drivenId || this.worldScene.isTestDriving()) return;
      this.sfx.play('click');
      this.exitDrivingCleanly();
      if (this.worldScene.recallVehiclePark(drivenId, this.session.store.getState())) {
        this.session.bus.emit('toast:show', {
          message: 'Kendaraan dikembalikan ke slot parkir Bengkel/Showroom.',
          level: 'info',
        });
      }
    });

    const exitBtn = document.createElement('button');
    exitBtn.type = 'button';
    exitBtn.className = 'btn btn-danger';
    exitBtn.innerHTML = `${renderIcon('exit', 15)}<span>Keluar Mobil</span>`;
    exitBtn.addEventListener('click', () => {
      this.sfx.play('click');
      this.exitDrivingCleanly();
    });
    utilRow.append(
      this.driveSpeedEl,
      fuelPill,
      this.driveSpbuBtn,
      hornBtn,
      this.driveCamBtn,
      this.driveRecallBtn,
      exitBtn,
    );

    const pedalRow = document.createElement('div');
    pedalRow.className = 'drive-pad-group';
    const syncThrottle = () => {
      const braking = brakeBtn.classList.contains('is-pressed');
      const gassing = gasBtn.classList.contains('is-pressed');
      this.worldScene.drive.setTouchControls({
        throttle: braking ? -1 : gassing ? 1 : 0,
      });
    };

    const brakeBtn = makeHoldBtn(
      'btn-pedal btn-danger',
      'REM',
      'Rem atau Mundur',
      syncThrottle,
      syncThrottle,
    );
    const gasBtn = makeHoldBtn(
      'btn-pedal btn-positive',
      'GAS',
      'Gas Maju',
      syncThrottle,
      syncThrottle,
    );
    pedalRow.append(brakeBtn, gasBtn);

    rightBox.append(utilRow, pedalRow);
    wrap.append(leftGroup, rightBox);
    return wrap;
  }

  private startTestDriveFlow(vehicle: Vehicle, onReturn: () => void): void {
    this.stopTestDriveTimer();
    this.testDriveOnReturn = onReturn;
    this.worldScene.startTestDrive(vehicle);
    this.sfx.startEngineLoop();
    this.navigate('explore');
    this.refreshControlLayers();

    let secs = 15;
    if (this.testDriveBannerEl) {
      this.testDriveBannerEl.style.display = 'block';
      this.testDriveBannerEl.textContent = `Test Drive ${vehicle.name}: ${secs} dtk`;
    }

    this.testDriveCountdownTimer = window.setInterval(() => {
      secs -= 1;
      if (secs <= 0) {
        this.exitDrivingCleanly();
        return;
      }
      if (this.testDriveBannerEl) {
        this.testDriveBannerEl.textContent = `Test Drive ${vehicle.name}: ${secs} dtk`;
      }
    }, 1000);
  }

  private stopTestDriveTimer(): void {
    if (this.testDriveCountdownTimer !== null) {
      window.clearInterval(this.testDriveCountdownTimer);
      this.testDriveCountdownTimer = null;
    }
    if (this.testDriveBannerEl) {
      this.testDriveBannerEl.style.display = 'none';
    }
  }

  private exitDrivingCleanly(): void {
    this.resetAllTouchInputs();
    if (!this.worldSceneOrNull) return;
    const wasTestDrive = this.worldSceneOrNull.isTestDriving();
    const returnCb = this.testDriveOnReturn;
    this.testDriveOnReturn = null;
    this.stopTestDriveTimer();
    this.sfx.stopEngineLoop();
    if (this.worldSceneOrNull.isDriving()) {
      this.worldSceneOrNull.exitDrivenVehicle();
    }
    this.refreshControlLayers();
    this.refreshInteractButton();
    if (wasTestDrive && returnCb) {
      returnCb();
    }
  }

  private refreshControlLayers(): void {
    const isExplore = this.currentView === 'explore';
    const driving = this.worldScene.isDriving();
    this.minimap.setVisible(isExplore);
    if (this.simControlsEl) {
      this.simControlsEl.style.display = isExplore && !driving ? 'flex' : 'none';
    }
    if (this.driveControlsEl) {
      this.driveControlsEl.style.display = isExplore && driving ? 'flex' : 'none';
    }
    if (this.driveRecallBtn) {
      this.driveRecallBtn.style.display =
        driving && !this.worldScene.isTestDriving() ? 'inline-flex' : 'none';
    }
    if (driving && this.driveSpeedEl) {
      this.driveSpeedEl.textContent = `${this.worldScene.getDrivenSpeedKmh()} km/h`;
    }
  }

  private getActiveVehicleId(): string | null {
    const t = this.activeTarget;
    if (!t) return null;
    if (
      t.kind === 'market_vehicle' ||
      t.kind === 'workshop_vehicle' ||
      t.kind === 'showroom_vehicle'
    ) {
      return t.id;
    }
    if (
      t.kind === 'neighborhood_owner' ||
      t.kind === 'auction_lot' ||
      t.kind === 'buyer_offer' ||
      t.kind === 'cod_vehicle' ||
      t.kind === 'junkyard_vehicle'
    ) {
      return t.vehicleId;
    }
    return null;
  }

  private refreshInteractButton(): void {
    const inspecting = this.worldScene.isInspectingInterior();
    const activeVehId = this.getActiveVehicleId();

    if (this.carInspectStripEl) {
      if (!activeVehId && !inspecting) {
        this.carInspectStripEl.style.display = 'none';
      } else {
        const caps = activeVehId
          ? this.worldScene.getVehicleArticulation(activeVehId)
          : {
              hasDoors: false,
              hasHood: false,
              hasTrunk: false,
              doorsOpen: false,
              hoodOpen: false,
              trunkOpen: false,
            };
        this.carInspectStripEl.style.display = 'flex';
        if (this.carHoodBtn) {
          this.carHoodBtn.style.display = caps.hasHood ? 'inline-flex' : 'none';
          this.carHoodBtn.classList.toggle('active', caps.hoodOpen);
          this.carHoodBtn.textContent = caps.hoodOpen ? 'Tutup Kap' : 'Kap Mesin';
        }
        if (this.carDoorBtn) {
          this.carDoorBtn.style.display = caps.hasDoors ? 'inline-flex' : 'none';
          this.carDoorBtn.classList.toggle('active', caps.doorsOpen);
          this.carDoorBtn.textContent = caps.doorsOpen ? 'Tutup Pintu' : 'Buka Pintu';
        }
        if (this.carTrunkBtn) {
          this.carTrunkBtn.style.display = caps.hasTrunk ? 'inline-flex' : 'none';
          this.carTrunkBtn.classList.toggle('active', caps.trunkOpen);
          this.carTrunkBtn.textContent = caps.trunkOpen ? 'Tutup Bagasi' : 'Buka Bagasi';
        }
        if (this.carInteriorBtn) {
          this.carInteriorBtn.classList.toggle('active', inspecting);
          this.carInteriorBtn.textContent = inspecting ? 'Keluar Interior' : 'Lihat Interior';
        }
      }
    }

    if (!this.interactBtn) return;
    if (!this.activeTarget) {
      this.interactBtn.disabled = true;
      this.interactBtn.classList.remove('btn-primary');
      this.interactBtn.innerHTML = `${renderIcon('hand', 16)}<span>Dekati Objek / NPC</span>`;
      if (this.driveBtn) this.driveBtn.style.display = 'none';
      return;
    }
    this.interactBtn.disabled = false;
    this.interactBtn.classList.add('btn-primary');
    this.interactBtn.innerHTML = `${renderIcon('hand', 16)}<span>${this.activeTarget.actionText}</span>`;

    if (this.driveBtn) {
      const drivable =
        this.activeTarget.kind === 'workshop_vehicle' ||
        this.activeTarget.kind === 'showroom_vehicle' ||
        this.activeTarget.kind === 'tow_truck_parked';
      this.driveBtn.style.display = drivable ? 'inline-flex' : 'none';
    }
  }

  private handleInteract(): void {
    const t = this.activeTarget;
    if (!t) return;
    this.sfx.play('click');
    this.joystick.reset();

    if (t.kind === 'market_vehicle') {
      const pickupSpot = this.worldScene.getWorldSpotForVehicle(t.id);
      const openMarketModal = () => {
        this.worldScene.startNegotiationFocus(t.id, 'talking');
        openInspectionModal(
          t.id,
          this.session,
          this.sfx,
          this.modal,
          (mode) => {
            this.worldScene.stopNegotiationFocus();
            this.handlePostPurchaseTransport(t.id, pickupSpot, mode);
          },
          () => {},
          (veh) => {
            this.worldScene.stopNegotiationFocus();
            this.startTestDriveFlow(veh, openMarketModal);
          },
          {
            onMoodChange: (mood) => this.worldScene.setNegotiationMood(mood),
            onSpeechChange: (name, msg, mood) =>
              this.worldScene.setNegotiationSpeech(t.id, name, msg, mood),
            onClosed: () => this.worldScene.stopNegotiationFocus(),
          },
        );
      };
      openMarketModal();
      return;
    }

    if (t.kind === 'workshop_vehicle') {
      this.workshopState.selectedVehicleId = t.id;
      const picked = this.session.store
        .getState()
        .vehicles.find((v) => v.id === t.id);
      if (picked) {
        this.workshopState.selectedPaintHex = picked.color;
        this.workshopState.selectedFinish = picked.finish;
      }
      this.navigate('workshop');
      return;
    }

    if (t.kind === 'showroom_vehicle') {
      this.workshopState.selectedVehicleId = t.id;
      this.navigate('showroom');
      return;
    }

    if (t.kind === 'tow_truck_parked') {
      this.tryEnterTargetVehicle(t.id);
      return;
    }

    if (t.kind === 'buyer_offer') {
      this.worldScene.startNegotiationFocus(t.id, 'talking');
      openNegotiationModal(
        t.id,
        this.session,
        this.sfx,
        this.modal,
        () => this.renderActiveView(),
        {
          onMoodChange: (mood) => this.worldScene.setNegotiationMood(mood),
          onSpeechChange: (name, msg, mood) =>
            this.worldScene.setNegotiationSpeech(t.id, name, msg, mood),
          onClosed: () => this.worldScene.stopNegotiationFocus(),
        },
      );
      return;
    }

    if (t.kind === 'neighborhood_owner') {
      const pickupSpot = this.worldScene.getWorldSpotForVehicle(t.vehicleId);
      const openNbrModal = () => {
        this.worldScene.startNegotiationFocus(t.id, 'talking');
        openNeighborhoodOfferModal(
          t.id,
          this.session,
          this.sfx,
          this.modal,
          (mode) => {
            this.worldScene.stopNegotiationFocus();
            this.handlePostPurchaseTransport(t.vehicleId, pickupSpot, mode);
          },
          {
            onMoodChange: (mood) => this.worldScene.setNegotiationMood(mood),
            onSpeechChange: (name, msg, mood) =>
              this.worldScene.setNegotiationSpeech(t.id, name, msg, mood),
            onClosed: () => this.worldScene.stopNegotiationFocus(),
            onTestDrive: (veh) => {
              this.worldScene.stopNegotiationFocus();
              this.startTestDriveFlow(veh, openNbrModal);
            },
          },
        );
      };
      openNbrModal();
      return;
    }

    if (t.kind === 'auction_lot') {
      const pickupSpot = this.worldScene.getWorldSpotForVehicle(t.vehicleId);
      openAuctionModal(t.id, this.session, this.sfx, this.modal, (mode) => {
        this.handlePostPurchaseTransport(t.vehicleId, pickupSpot, mode);
      });
      return;
    }

    if (t.kind === 'cod_vehicle') {
      const pickupSpot = this.worldScene.getWorldSpotForVehicle(t.vehicleId);
      const openCodModal = () => {
        this.worldScene.startNegotiationFocus(t.id, 'talking');
        openSocialCodMeetupModal(
          t.listingId,
          this.session,
          this.sfx,
          this.modal,
          (mode) => {
            this.worldScene.stopNegotiationFocus();
            this.handlePostPurchaseTransport(t.vehicleId, pickupSpot, mode);
          },
          {
            onMoodChange: (mood) => this.worldScene.setNegotiationMood(mood),
            onSpeechChange: (name, msg, mood) =>
              this.worldScene.setNegotiationSpeech(t.id, name, msg, mood),
            onClosed: () => this.worldScene.stopNegotiationFocus(),
            onTestDrive: (veh) => {
              this.worldScene.stopNegotiationFocus();
              this.startTestDriveFlow(veh, openCodModal);
            },
          },
        );
      };
      openCodModal();
      return;
    }

    if (t.kind === 'junkyard_vehicle') {
      const pickupSpot = this.worldScene.getWorldSpotForVehicle(t.vehicleId);
      openJunkyardModal(t.listingId, this.session, this.sfx, this.modal, (boughtVeh) => {
        this.navigate('explore');
        if (boughtVeh) {
          const hasDriverStaff = this.session.store
            .getState()
            .staff.includes('staff_driver');
          if (this.testDriveBannerEl) {
            this.testDriveBannerEl.style.display = 'block';
            this.testDriveBannerEl.style.pointerEvents = 'auto';
            this.testDriveBannerEl.style.cursor = 'pointer';
            this.testDriveBannerEl.textContent = hasDriverStaff
              ? `Sopir Pengiriman menderek ${boughtVeh.name} ke Bengkel · Ketuk untuk Lewati`
              : `Belum ada Staf Sopir — Kemudikan Mobil Derek ke Teras Bengkel · Ketuk Auto-Parkir`;
            this.testDriveBannerEl.onclick = () => {
              this.sfx.play('click');
              this.worldScene.skipTowAnimation();
            };
          }
          this.worldScene.startJunkyardTowAnimation(
            boughtVeh,
            pickupSpot,
            this.session.store.getState(),
            () => {
              if (hasDriverStaff) {
                this.session.staff.recordWork('staff_driver');
              }
              this.sfx.stopEngineLoop();
              if (this.testDriveBannerEl) {
                this.testDriveBannerEl.style.display = 'none';
                this.testDriveBannerEl.style.pointerEvents = 'none';
                this.testDriveBannerEl.style.cursor = 'default';
                this.testDriveBannerEl.onclick = null;
              }
              this.refreshControlLayers();
              this.refreshInteractButton();
              this.session.bus.emit('toast:show', {
                message: `${boughtVeh.name} tiba di Teras Terbuka Bengkel & masuk antrean restorasi!`,
                level: 'success',
              });
            },
          );
          if (!hasDriverStaff) {
            this.sfx.startEngineLoop();
            this.refreshControlLayers();
            this.refreshInteractButton();
          }
          return;
        }
        this.worldScene.teleportPlayerTo('workshop');
      });
      return;
    }

    if (t.kind === 'staff_npc') {
      this.worldScene.startNegotiationFocus(t.id, 'talking');
      openStaffConsultModal(t.staffId, this.session, this.sfx, this.modal, {
        onMoodChange: (mood) => this.worldScene.setNegotiationMood(mood),
        onSpeechChange: (name, msg, mood) =>
          this.worldScene.setNegotiationSpeech(t.id, name, msg, mood),
        onExecuted: (prop) => {
          if (prop.vehicleId && prop.componentKey) {
            const effKind =
              prop.componentKey === 'paint'
                ? 'paint'
                : prop.componentKey === 'clean'
                  ? 'clean'
                  : 'repair';
            this.worldScene.triggerWorkshopEffect(prop.vehicleId, effKind, prop.componentKey);
          }
          this.renderActiveView();
        },
        onClosed: () => this.worldScene.stopNegotiationFocus(),
      });
      return;
    }

    if (t.kind === 'anchor') {
      if (t.id === 'parts_counter') {
        this.navigate('store');
      } else if (t.id === 'office_desk') {
        this.navigate('dashboard');
      } else if (t.id === 'market_booth') {
        this.navigate('marketplace');
      } else if (t.id === 'spbu_wash') {
        this.openSpbuModal();
      } else if (t.id === 'bank_lobby') {
        this.navigate('finance');
      } else if (t.id === 'home_bed') {
        this.exitDrivingCleanly();
        const res = this.session.advanceDay();
        this.worldScene.resetMorning(6.5);
        this.worldScene.teleportPlayerTo('home');
        this.worldScene.syncWorldState(this.session.store.getState());
        this.refreshControlLayers();
        this.renderActiveView();
        openMorningStoryModal(this.session, this.sfx, this.modal, {
          isFirstDay: false,
          previousDayStats: {
            day: res.previousDaySummary.day,
            revenue: res.previousDaySummary.revenue,
            expenses: res.previousDaySummary.expenses,
            profit: res.previousDaySummary.profit,
            newOffersCount: res.newOffersCount,
          },
        });
      } else if (t.id === 'build_showroom') {
        this.openBuildShowroomModal();
      } else if (t.id === 'build_dealer_moto') {
        this.openBuildBranchDealerModal('dealer_moto');
      } else if (t.id === 'build_dealer_truck') {
        this.openBuildBranchDealerModal('dealer_truck');
      } else if (t.id === 'build_dealer_bus') {
        this.openBuildBranchDealerModal('dealer_bus');
      }
    }
  }

  private handlePostPurchaseTransport(
    vehicleId: string,
    pickupSpot: ReturnType<WorldSceneManager['getWorldSpotForVehicle']>,
    mode: 'workshop' | 'drive_home' = 'workshop',
  ): void {
    if (mode === 'drive_home') {
      const ok = this.worldScene.driveNewlyBoughtVehicle(
        vehicleId,
        pickupSpot,
        this.session.store.getState(),
        () => {
          this.lastDrivenVehicleId = vehicleId;
          triggerHaptic('light');
          this.sfx.play('repair');
          this.sfx.startEngineLoop();
          this.refreshControlLayers();
          this.refreshInteractButton();
          this.session.bus.emit('toast:show', {
            message: 'Kendarai unit menuju ke Bengkel, lalu keluar di teras Bengkel untuk memarkirkannya.',
            level: 'info',
          });
        },
      );
      if (ok) {
        this.navigate('explore');
        return;
      }
    }
    this.worldScene.teleportPlayerTo('workshop');
    this.navigate('explore');
  }

  private tryEnterTargetVehicle(vehicleId: string): void {
    const owned = this.session.store
      .getState()
      .vehicles.find((v) => v.id === vehicleId);
    if (owned?.isJunkyard && calcOverallCondition(owned.cond, owned.category) < 55) {
      this.sfx.play('error');
      this.session.bus.emit('toast:show', {
        message: 'Unit rongsok rusak berat (<55%) tidak dapat dikendarai — restorasi dulu di Bengkel.',
        level: 'error',
      });
      return;
    }
    this.sfx.play('click');
    this.joystick.reset();
    this.worldScene.beginEnterOwnedVehicle(vehicleId, () => {
      this.lastDrivenVehicleId = vehicleId;
      triggerHaptic('light');
      this.sfx.play('repair');
      this.sfx.startEngineLoop();
      this.refreshControlLayers();
      this.refreshInteractButton();
    });
  }

  private openSpbuModal(): void {
    const initState = this.session.store.getState();
    const hasTow = initState.upgrades.includes('tow_truck');
    if (initState.vehicles.length === 0 && !hasTow) {
      this.session.bus.emit('toast:show', {
        message: 'Belum ada kendaraan pribadi untuk dirawat di SPBU.',
        level: 'error',
      });
      return;
    }

    const activeDriven = this.worldScene.getDrivenVehicleId();
    let chosenId =
      (activeDriven === TOW_TRUCK_FUEL_ID && hasTow) ||
      initState.vehicles.some((v) => v.id === activeDriven)
        ? (activeDriven as string)
        : initState.vehicles.find((v) => v.id === this.lastDrivenVehicleId)?.id ??
          initState.vehicles[0]?.id ??
          TOW_TRUCK_FUEL_ID;

    const renderSpbu = () => {
      const state = this.session.store.getState();
      const ownsTow = state.upgrades.includes('tow_truck');
      const isTowSelected = chosenId === TOW_TRUCK_FUEL_ID && ownsTow;
      const target = !isTowSelected
        ? (state.vehicles.find((v) => v.id === chosenId) ?? state.vehicles[0])
        : undefined;
      if (!target && !ownsTow) {
        this.modal.close();
        return;
      }
      chosenId = target ? target.id : TOW_TRUCK_FUEL_ID;

      const fuelQuote = this.session.workshop.getRefuelQuote(chosenId);
      const curFuel = fuelQuote?.currentFuel ?? 100;
      const fuelCost = fuelQuote?.cost ?? 0;
      const canRefuel = Boolean(fuelQuote && fuelQuote.missingPct > 0 && state.balance >= fuelCost);
      const fuelTier = curFuel > 35 ? 'high' : curFuel > 12 ? 'mid' : 'low';

      const overall = target ? calcOverallCondition(target.cond, target.category) : 100;
      const canWash = Boolean(target && state.balance >= 150_000 && target.cond.clean < 100);
      const canTune = Boolean(
        target &&
          state.balance >= 350_000 &&
          (target.cond.engine < 100 || target.cond.tires < 100),
      );

      const optionsHtml = [
        ...state.vehicles.map(
          (v) =>
            `<option value="${v.id}" ${v.id === chosenId ? 'selected' : ''}>${v.name} (BBM ${Math.round(v.fuel ?? 85)}% · ${calcOverallCondition(v.cond, v.category)}%)</option>`,
        ),
        ...(ownsTow
          ? [
              `<option value="${TOW_TRUCK_FUEL_ID}" ${chosenId === TOW_TRUCK_FUEL_ID ? 'selected' : ''}>Mobil Derek Bengkel (BBM ${Math.round(state.towTruckFuel ?? 100)}%)</option>`,
            ]
          : []),
      ].join('');

      const card = this.modal.open(`
        <div class="modal-header">
          <div>
            <div class="modal-title">SPBU Otomotif — Pom Bensin &amp; Servis</div>
            <div class="panel-sub">Isi bensin murah, cuci steam &amp; isi nitrogen di jalan.</div>
          </div>
          <button type="button" class="modal-close" id="spbu-close" aria-label="Tutup">${renderIcon('close', 16)}</button>
        </div>

        <div>
          <label class="panel-sub" for="spbu-veh-sel" style="display:block;margin-bottom:5px;">Pilih Unit Anda:</label>
          <select id="spbu-veh-sel" class="select-control" style="width:100%;">
            ${optionsHtml}
          </select>
        </div>

        <div class="kpi-tile" style="padding:9px 11px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px;">
            <strong style="font-size:12px;">Indikator Bensin (BBM)</strong>
            <strong class="text-${fuelTier}">${curFuel}%</strong>
          </div>
          <div class="bar-track" style="height:8px;margin-bottom:7px;">
            <div class="bar-fill ${fuelTier}" style="width:${curFuel}%"></div>
          </div>
          <button type="button" class="btn btn-primary btn-block" id="spbu-refuel" ${canRefuel ? '' : 'disabled'}>
            ${
              curFuel >= 100
                ? 'Tangki Bensin Sudah Penuh (100%)'
                : state.balance < fuelCost
                  ? `Saldo Kurang (${formatIDR(fuelCost)})`
                  : `Isi Bensin Penuh 100% (${formatIDR(fuelCost)})`
            }
          </button>
        </div>

        ${
          target
            ? `
          <div class="kpi-row" style="margin-bottom:0;">
            <div class="kpi-tile">
              <div class="kpi-label">Kondisi Saat Ini</div>
              <div class="kpi-val">${overall}%</div>
              <div class="kpi-note">Kebersihan ${target.cond.clean}% · Mesin ${target.cond.engine}% · Ban ${target.cond.tires}%</div>
            </div>
            <div class="kpi-tile">
              <div class="kpi-label">Saldo Kas</div>
              <div class="kpi-val text-high">${formatIDR(state.balance)}</div>
              <div class="kpi-note">${target.location === 'showroom' ? 'Di Showroom' : 'Di Bengkel'}</div>
            </div>
          </div>

          <div class="menu-row-2">
            <button type="button" class="btn btn-info" id="spbu-wash" ${canWash ? '' : 'disabled'}>
              ${target.cond.clean >= 100 ? 'Sudah Bersih (100%)' : 'Cuci Steam (Rp 150.000)'}
            </button>
            <button type="button" class="btn btn-positive" id="spbu-tune" ${canTune ? '' : 'disabled'}>
              ${target.cond.engine >= 100 && target.cond.tires >= 100 ? 'Mesin & Ban Prima' : 'Nitrogen & Cek (Rp 350.000)'}
            </button>
          </div>
        `
            : `
          <div class="kpi-tile">
            <div class="kpi-label">Saldo Kas</div>
            <div class="kpi-val text-high">${formatIDR(state.balance)}</div>
            <div class="kpi-note">Mobil Derek Bengkel siap beroperasi</div>
          </div>
        `
        }
      `);

      card.querySelector('#spbu-close')?.addEventListener('click', () => this.modal.close());
      card.querySelector<HTMLSelectElement>('#spbu-veh-sel')?.addEventListener('change', (e) => {
        chosenId = (e.target as HTMLSelectElement).value;
        renderSpbu();
      });
      card.querySelector('#spbu-refuel')?.addEventListener('click', () => {
        if (this.session.workshop.refuelVehicle(chosenId)) {
          this.sfx.play('cash');
          if (this.worldScene.getDrivenVehicleId() === chosenId) {
            this.worldScene.setActiveDriveFuel(100);
          }
          renderSpbu();
        } else {
          this.sfx.play('error');
        }
      });
      card.querySelector('#spbu-wash')?.addEventListener('click', () => {
        if (this.session.workshop.quickSpbuService(chosenId, 'wash')) {
          this.sfx.play('cash');
          this.worldScene.triggerWorkshopEffect(chosenId, 'clean');
          renderSpbu();
        } else {
          this.sfx.play('error');
        }
      });
      card.querySelector('#spbu-tune')?.addEventListener('click', () => {
        if (this.session.workshop.quickSpbuService(chosenId, 'tuneup')) {
          this.sfx.play('repair');
          this.worldScene.triggerWorkshopEffect(chosenId, 'repair');
          renderSpbu();
        } else {
          this.sfx.play('error');
        }
      });
    };

    renderSpbu();
  }

  private openBuildShowroomModal(): void {
    const state = this.session.store.getState();
    const hasTier2 = state.upgrades.includes('showroom_2');
    const targetId = hasTier2 ? 'showroom_3' : 'showroom_2';
    const cfg = BUSINESS_UPGRADES.find((u) => u.id === targetId);
    if (!cfg || state.upgrades.includes(targetId)) return;

    const canAfford = state.balance >= cfg.price;

    const card = this.modal.open(`
      <div class="modal-header">
        <div class="modal-title">${cfg.name}</div>
        <button type="button" class="modal-close" id="bsr-close" aria-label="Tutup">${renderIcon('close', 16)}</button>
      </div>
      <p class="panel-sub" style="line-height:1.5;">
        ${cfg.desc}
      </p>
      <div class="kpi-tile" style="padding:12px;">
        <div class="kpi-label">Biaya Upgrade (${state.showroomName})</div>
        <div class="kpi-val text-mid">${formatIDR(cfg.price)}</div>
      </div>
      <div class="menu-row-2">
        <button type="button" class="btn" id="bsr-cancel">Nanti Saja</button>
        <button type="button" class="btn btn-primary" id="bsr-build" ${canAfford ? '' : 'disabled'}>
          ${canAfford ? (hasTier2 ? 'Upgrade VIP' : 'Bangun Sekarang') : 'Saldo Tidak Cukup'}
        </button>
      </div>
    `);

    card.querySelector('#bsr-close')?.addEventListener('click', () => this.modal.close());
    card.querySelector('#bsr-cancel')?.addEventListener('click', () => this.modal.close());
    card.querySelector('#bsr-build')?.addEventListener('click', () => {
      if (this.session.progression.buyBusinessUpgrade(targetId)) {
        triggerHaptic('medium');
        this.sfx.play('cash');
        this.modal.close();
      } else {
        this.sfx.play('error');
      }
    });
  }

  private openBuildBranchDealerModal(
    upgradeId: 'dealer_moto' | 'dealer_truck' | 'dealer_bus',
  ): void {
    const state = this.session.store.getState();
    const cfg = BUSINESS_UPGRADES.find((u) => u.id === upgradeId);
    if (!cfg || state.upgrades.includes(upgradeId)) return;

    const reqLevel = cfg.requiredLevel ?? 1;
    const levelMet = state.businessLevel >= reqLevel;
    const canAfford = state.balance >= cfg.price;
    const btnDisabled = !levelMet || !canAfford;
    const btnLabel = !levelMet
      ? `Butuh Bisnis Level ${reqLevel} (Sekarang Lv.${state.businessLevel})`
      : canAfford
        ? 'Dirikan Cabang Sekarang'
        : 'Saldo Tidak Cukup';

    const card = this.modal.open(`
      <div class="modal-header">
        <div class="modal-title">${cfg.name}</div>
        <button type="button" class="modal-close" id="bbd-close" aria-label="Tutup">${renderIcon('close', 16)}</button>
      </div>
      <p class="panel-sub" style="line-height:1.5;">
        ${cfg.desc}
      </p>
      <div class="kpi-tile" style="padding:12px;">
        <div class="kpi-label">Biaya Pembangunan (Syarat Bisnis Lv.${reqLevel})</div>
        <div class="kpi-val text-mid">${formatIDR(cfg.price)}</div>
      </div>
      <div class="menu-row-2">
        <button type="button" class="btn" id="bbd-cancel">Nanti Saja</button>
        <button type="button" class="btn btn-primary" id="bbd-build" ${btnDisabled ? 'disabled' : ''}>
          ${btnLabel}
        </button>
      </div>
    `);

    card.querySelector('#bbd-close')?.addEventListener('click', () => this.modal.close());
    card.querySelector('#bbd-cancel')?.addEventListener('click', () => this.modal.close());
    card.querySelector('#bbd-build')?.addEventListener('click', () => {
      if (this.session.progression.buyBusinessUpgrade(upgradeId)) {
        triggerHaptic('medium');
        this.sfx.play('cash');
        this.modal.close();
      } else {
        this.sfx.play('error');
      }
    });
  }

  private openSmartphone(): void {
    if (!this.inGame) return;
    if (this.currentView !== 'explore') {
      this.navigate('explore');
    }
    this.joystick.reset();
    this.smartphone.open();
    this.hud.setActiveState(this.currentView, true);
  }

  private toggleSmartphone(): void {
    if (!this.inGame) return;
    if (this.currentView !== 'explore') {
      this.openSmartphone();
      return;
    }
    if (this.smartphone.isOpen()) {
      this.smartphone.close();
    } else {
      this.joystick.reset();
      this.smartphone.open();
      this.hud.setActiveState(this.currentView, true);
    }
  }

  navigate(view: AppView): void {
    if (!this.inGame) return;
    if (this.smartphone.isOpen()) {
      this.smartphone.close();
    }
    if (this.currentView === 'workshop' && view !== 'workshop' && this.workshopState.selectedVehicleId) {
      this.worldScene.clearVehiclePaintPreview(this.workshopState.selectedVehicleId);
      this.workshopState.lastResultNote = undefined;
    }
    this.currentView = view;
    this.hud.setActiveState(view, false);
    this.hud.refresh();
    this.ensureValidSelectedVehicle();

    const isExplore = view === 'explore';
    if (!isExplore && this.worldScene.isDriving()) {
      this.exitDrivingCleanly();
    }
    this.worldScene.setExploreMode(isExplore);
    if (!isExplore) {
      this.joystick.reset();
    }
    this.refreshControlLayers();
    if (this.stageEl) {
      this.stageEl.style.display = isExplore ? 'none' : 'flex';
    }
    this.bottomBar.getElement().style.display = isExplore ? 'none' : 'flex';

    this.renderActiveView();
  }

  private ensureValidSelectedVehicle(): void {
    const state = this.session.store.getState();
    if (this.currentView === 'showroom') {
      const sr = this.session.inventory.getShowroomVehicles();
      if (!sr.some((v) => v.id === this.workshopState.selectedVehicleId)) {
        this.workshopState.selectedVehicleId = sr[0]?.id ?? null;
      }
      return;
    }

    if (this.currentView === 'workshop') {
      if (
        !state.vehicles.some((v) => v.id === this.workshopState.selectedVehicleId)
      ) {
        const first =
          this.session.inventory.getWorkshopVehicles()[0] ?? state.vehicles[0];
        this.workshopState.selectedVehicleId = first?.id ?? null;
        if (first) {
          this.workshopState.selectedPaintHex = first.color;
          this.workshopState.selectedFinish = first.finish;
        }
      }
    }
  }

  private renderActiveView(): void {
    if (!this.stageEl || this.currentView === 'explore') return;

    const barMode =
      this.currentView === 'workshop'
        ? 'workshop'
        : this.currentView === 'showroom'
          ? 'showroom'
          : 'other';
    this.bottomBar.render(barMode, this.workshopState.selectedVehicleId);

    if (this.currentView === 'dashboard') {
      renderDashboardView(this.stageEl, this.session, this.sfx, (v) =>
        this.navigate(v),
      );
      return;
    }

    if (this.currentView === 'finance') {
      renderFinanceView(
        this.stageEl,
        this.session,
        this.financeFilter,
        (next) => {
          this.financeFilter = next;
          this.renderActiveView();
        },
      );
      return;
    }

    if (this.currentView === 'marketplace') {
      renderMarketplaceView(
        this.stageEl,
        this.session,
        this.sfx,
        this.marketFilter,
        this.marketSort,
        {
          onFilterChange: (f) => {
            this.marketFilter = f;
            this.renderActiveView();
          },
          onSortChange: (s) => {
            this.marketSort = s;
            this.renderActiveView();
          },
          onRefreshPaid: () => {
            if (this.session.marketplace.refreshListingsPaid()) {
              this.renderActiveView();
            } else {
              this.sfx.play('error');
            }
          },
          onInspectVehicle: (id) => {
            openInspectionModal(
              id,
              this.session,
              this.sfx,
              this.modal,
              () => {
                this.worldScene.teleportPlayerTo('workshop');
                this.navigate('explore');
              },
              () => {},
              (veh) =>
                this.startTestDriveFlow(veh, () => this.navigate('marketplace')),
            );
          },
        },
      );
      return;
    }

    if (this.currentView === 'workshop') {
      renderWorkshopView(
        this.stageEl,
        this.session,
        this.sfx,
        this.workshopState,
        {
          onSelectComponent: (key) => {
            this.workshopState.selectedComponent = key;
            if (this.workshopState.selectedVehicleId) {
              if (key === 'paint') {
                this.worldScene.previewVehiclePaint(
                  this.workshopState.selectedVehicleId,
                  this.workshopState.selectedPaintHex,
                  this.workshopState.selectedFinish,
                );
              } else {
                this.worldScene.clearVehiclePaintPreview(this.workshopState.selectedVehicleId);
              }
              this.worldScene.setVehiclePartsOpen(
                this.workshopState.selectedVehicleId,
                {
                  hood: key === 'engine' || key === 'electrical',
                  doors: key === 'interior',
                },
              );
            }
            this.renderActiveView();
          },
          onSelectPaint: (hex: string) => {
            this.workshopState.selectedPaintHex = hex;
            if (this.workshopState.selectedVehicleId) {
              this.worldScene.previewVehiclePaint(
                this.workshopState.selectedVehicleId,
                hex,
                this.workshopState.selectedFinish,
              );
            }
            this.renderActiveView();
          },
          onSelectFinish: (fin: PaintFinish) => {
            this.workshopState.selectedFinish = fin;
            if (this.workshopState.selectedVehicleId) {
              this.worldScene.previewVehiclePaint(
                this.workshopState.selectedVehicleId,
                this.workshopState.selectedPaintHex,
                fin,
              );
            }
            this.renderActiveView();
          },
          onRepairDone: (repair) => {
            if (repair) {
              const kind =
                repair.component === 'paint'
                  ? 'paint'
                  : repair.component === 'clean'
                    ? 'clean'
                    : 'repair';
              this.worldScene.triggerWorkshopEffect(
                repair.vehicleId,
                kind,
                repair.component,
              );
              triggerHaptic('light');
            }
            this.renderActiveView();
          },
          onNavigate: (view) => this.navigate(view),
        },
      );
      return;
    }

    if (this.currentView === 'store') {
      renderSparepartStoreView(
        this.stageEl,
        this.session,
        this.sfx,
        this.partsFilter,
        (next) => {
          this.partsFilter = next;
          this.renderActiveView();
        },
      );
      return;
    }

    if (this.currentView === 'showroom') {
      renderShowroomView(
        this.stageEl,
        this.session,
        this.sfx,
        this.workshopState.selectedVehicleId,
        {
          onNavigate: (view) => this.navigate(view),
          onRefresh: () => this.renderActiveView(),
          onNegotiate: (offerId) => {
            openNegotiationModal(
              offerId,
              this.session,
              this.sfx,
              this.modal,
              () => {
                this.ensureValidSelectedVehicle();
                this.renderActiveView();
              },
            );
          },
        },
      );
    }
  }

  private openPlayerProfile(): void {
    const current = this.session.store.getState().playerProfile;
    let gender: PlayerGender = current.gender;
    let character: PlayerCharacterId = current.character;
    const characterChoices = PLAYER_CHARACTERS.map((option) => `
      <button type="button" class="profile-character-option${option.id === character ? ' selected' : ''}" data-player-character="${option.id}" aria-pressed="${option.id === character}">
        <span class="profile-option-avatar">${renderPlayerPortrait(gender, option.id)}</span>
        <span><strong>${option.name}</strong><small>${option.description}</small></span>
      </button>
    `).join('');

    const card = this.modal.open(`
      <div class="modal-header">
        <div><span class="profile-eyebrow">IDENTITAS PEMAIN</span><h2 class="modal-title" id="player-profile-title">Profil Karakter</h2></div>
        <button type="button" class="modal-close" id="profile-close" aria-label="Tutup profil">×</button>
      </div>
      <p class="panel-sub">Atur nama dan tampilan karakter yang menemani perjalananmu.</p>
      <label class="profile-field" for="player-profile-name">Nama pemain
        <input class="input-control" id="player-profile-name" type="text" maxlength="20" autocomplete="nickname" value="" aria-describedby="profile-feedback">
      </label>
      <fieldset class="profile-fieldset">
        <legend>Gender karakter</legend>
        <div class="profile-gender-options">
          <button type="button" class="profile-gender-option${gender === 'male' ? ' selected' : ''}" data-player-gender="male" aria-pressed="${gender === 'male'}">Pria</button>
          <button type="button" class="profile-gender-option${gender === 'female' ? ' selected' : ''}" data-player-gender="female" aria-pressed="${gender === 'female'}">Wanita</button>
        </div>
      </fieldset>
      <fieldset class="profile-fieldset">
        <legend>Pilih karakter</legend>
        <div class="profile-character-list">${characterChoices}</div>
      </fieldset>
      <div class="profile-preview-row"><span id="profile-preview-avatar">${renderPlayerPortrait(gender, character)}</span><span><small>Pratinjau karakter</small><strong id="profile-preview-name"></strong></span></div>
      <div class="profile-level-summary"><span><small>PROGRES USAHA</small><strong>Lv. ${this.session.store.getState().businessLevel} · Reputasi ${this.session.store.getState().reputation.toFixed(1)}</strong></span><button type="button" class="profile-level-link" id="profile-open-level">Lihat progres</button></div>
      <p class="profile-feedback" id="profile-feedback" role="status" aria-live="polite"></p>
      <div class="profile-actions"><button type="button" class="btn" id="profile-cancel">Batal</button><button type="button" class="btn btn-primary" id="profile-save">Simpan</button></div>
    `);
    card.classList.add('player-profile-card');
    card.setAttribute('aria-labelledby', 'player-profile-title');

    const nameInput = card.querySelector<HTMLInputElement>('#player-profile-name');
    const previewName = card.querySelector<HTMLElement>('#profile-preview-name');
    const previewAvatar = card.querySelector<HTMLElement>('#profile-preview-avatar');
    const feedback = card.querySelector<HTMLElement>('#profile-feedback');
    if (nameInput) nameInput.value = current.name;
    if (previewName) previewName.textContent = current.name;

    const syncPreview = () => {
      if (previewAvatar) previewAvatar.innerHTML = renderPlayerPortrait(gender, character);
      card.querySelectorAll<HTMLButtonElement>('[data-player-gender]').forEach((button) => {
        const selected = button.dataset.playerGender === gender;
        button.classList.toggle('selected', selected);
        button.setAttribute('aria-pressed', String(selected));
      });
      card.querySelectorAll<HTMLButtonElement>('[data-player-character]').forEach((button) => {
        const selected = button.dataset.playerCharacter === character;
        button.classList.toggle('selected', selected);
        button.setAttribute('aria-pressed', String(selected));
        const avatar = button.querySelector<HTMLElement>('.profile-option-avatar');
        const option = button.dataset.playerCharacter;
        if (
          avatar &&
          (option === 'street' || option === 'mechanic' || option === 'executive')
        ) {
          avatar.innerHTML = renderPlayerPortrait(gender, option);
        }
      });
    };

    card.querySelectorAll<HTMLButtonElement>('[data-player-gender]').forEach((button) => {
      button.addEventListener('click', () => {
        gender = button.dataset.playerGender === 'female' ? 'female' : 'male';
        syncPreview();
      });
    });
    card.querySelectorAll<HTMLButtonElement>('[data-player-character]').forEach((button) => {
      button.addEventListener('click', () => {
        const selected = button.dataset.playerCharacter;
        if (selected === 'street' || selected === 'mechanic' || selected === 'executive') {
          character = selected;
          syncPreview();
        }
      });
    });
    nameInput?.addEventListener('input', () => {
      if (previewName) previewName.textContent = nameInput.value.trim() || 'Pemain';
      if (feedback) feedback.textContent = '';
    });

    const close = () => this.modal.close();
    card.querySelector('#profile-close')?.addEventListener('click', close);
    card.querySelector('#profile-cancel')?.addEventListener('click', close);
    card.querySelector('#profile-open-level')?.addEventListener('click', () => {
      this.modal.close();
      this.navigate('dashboard');
    });
    card.querySelector('#profile-save')?.addEventListener('click', () => {
      const name = nameInput?.value.trim().slice(0, 20) ?? '';
      if (!name) {
        if (feedback) feedback.textContent = 'Isi nama pemain sebelum menyimpan.';
        nameInput?.focus();
        return;
      }
      this.session.store.update((draft) => {
        draft.playerProfile = { name, gender, character };
      }, 'profile:updated');
      this.modal.close();
    });
    nameInput?.focus();
  }

  private openSettings(): void {
    openSettingsModal(
      this.session,
      { setQuality: (q) => this.worldSceneOrNull?.setQuality(q) },
      this.sfx,
      this.modal,
      {
        inGame: this.inGame,
        storage: this.storage,
        onLoadedManualSave: () => {
          if (this.inGame) {
            this.navigate('explore');
          } else {
            void this.enterGame();
          }
        },
        onOpenTutorial: () => {
          openTutorialModal(this.session, this.sfx, this.modal);
        },
        onAfterReset: () => {
          this.exitDrivingCleanly();
          if (this.inGame) {
            this.worldScene.teleportPlayerTo('workshop');
            this.navigate('explore');
          } else {
            void this.showMainMenu();
          }
        },
      },
    );
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('blur', this.onWindowBlurBound);
    document.removeEventListener('visibilitychange', this.onDocVisibilityBound);
    this.stopUiSyncLoop();
    this.stopTestDriveTimer();
    this.sfx.stopEngineLoop();
    if (this.saveTimer !== null) {
      window.clearTimeout(this.saveTimer);
    }
    this.toast.dispose();
  }
}
