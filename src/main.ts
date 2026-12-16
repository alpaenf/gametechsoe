import './styles/tokens.css';
import './styles/base.css';
import './styles/landing.css';
import './styles/mobile-landscape.css';
import { SoundEngine } from './audio/SoundEngine';
import { GameSession } from './core/GameSession';
import { initCapacitorBridge } from './mobile/CapacitorBridge';
import { initPwaAndInstallHooks } from './mobile/DisplayAndInstallService';
import type { WorldSceneManager } from './scenes/WorldSceneManager';
import { IndexedDbStorage } from './storage/IndexedDbStorage';
import { PreferencesStorage } from './storage/PreferencesStorage';
import { UIManager } from './ui/UIManager';

async function bootstrap(): Promise<void> {
  initPwaAndInstallHooks();
  const canvasContainer = document.getElementById('canvas-container');
  const hotspotsLayer = document.getElementById('hotspots-layer');
  const uiRoot = document.getElementById('ui-root');
  const modalBackdrop = document.getElementById('modal-backdrop');
  const toastContainer = document.getElementById('toast-container');

  if (
    !canvasContainer ||
    !hotspotsLayer ||
    !uiRoot ||
    !modalBackdrop ||
    !toastContainer
  ) {
    return;
  }

  const storage = new IndexedDbStorage();
  const prefs = new PreferencesStorage();
  try {
    await storage.init();
    await storage.migrateFromLegacyLocalStorage();
  } catch {
    // Graceful fallback if browser blocks IndexedDB
  }

  const session = new GameSession();
  const savedPrefs = await prefs.loadSettings();
  if (savedPrefs) {
    session.store.update((draft) => {
      draft.settings = { ...draft.settings, ...savedPrefs };
    }, 'prefs:boot');
  }

  const sfx = new SoundEngine();
  let mountedScene: WorldSceneManager | null = null;

  const loadWorldScene = async (): Promise<WorldSceneManager> => {
    if (mountedScene) return mountedScene;
    try {
      const mod = await import('./scenes/WorldSceneManager');
      mountedScene = new mod.WorldSceneManager(canvasContainer, hotspotsLayer);
      mountedScene.start();
      return mountedScene;
    } catch (err) {
      try {
        const key = 'ae_chunk_reloaded';
        if (!window.sessionStorage.getItem(key)) {
          window.sessionStorage.setItem(key, '1');
          window.location.reload();
        }
      } catch {
        // Ignore sessionStorage restrictions in private mode
      }
      throw err;
    }
  };

  const ui = new UIManager(
    session,
    loadWorldScene,
    sfx,
    storage,
    prefs,
    uiRoot,
    modalBackdrop,
    toastContainer,
  );

  await initCapacitorBridge(
    {
      pause: () => mountedScene?.pause(),
      resume: () => {
        if (ui.isInGameSession()) {
          mountedScene?.resume();
        }
      },
    },
    {
      onBackgroundSave: () => ui.flushAutoSave(),
      onHardwareBack: () => ui.handleHardwareBack(),
    },
  );

  await ui.boot();
}

window.addEventListener('DOMContentLoaded', () => {
  void bootstrap();
});
