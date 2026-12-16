import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { ScreenOrientation } from '@capacitor/screen-orientation';
export interface PausableScene {
  pause: () => void;
  resume: () => void;
}

export interface NativeLifecycleHandlers {
  onBackgroundSave: () => Promise<void> | void;
  onHardwareBack: () => boolean;
}

/**
 * Integrates Capacitor Android native lifecycle: landscape orientation lock,
 * background WebGL pause + auto-save, and Android hardware back-button routing.
 */
export async function initCapacitorBridge(
  scene: PausableScene,
  handlers: NativeLifecycleHandlers,
): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;

  try {
    await ScreenOrientation.lock({ orientation: 'landscape' });
  } catch {
    // Ignore on devices/emulators that restrict programmatic orientation locking
  }

  await App.addListener('appStateChange', ({ isActive }) => {
    if (isActive) {
      scene.resume();
    } else {
      scene.pause();
      void handlers.onBackgroundSave();
    }
  });

  await App.addListener('backButton', () => {
    const handled = handlers.onHardwareBack();
    if (!handled) {
      void App.minimizeApp();
    }
  });
}
