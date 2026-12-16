import { Capacitor } from '@capacitor/core';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

type FullscreenRootEl = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
};

type FullscreenDocument = Document & {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
};

let deferredInstallPrompt: BeforeInstallPromptEvent | null = null;
let hooksInitialized = false;
let iosImmersiveActive = false;

export function isIosDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return (
    /iPhone|iPad|iPod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

export function initPwaAndInstallHooks(): void {
  if (hooksInitialized || typeof window === 'undefined') return;
  hooksInitialized = true;

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e as BeforeInstallPromptEvent;
  });

  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
  });

  if (!Capacitor.isNativePlatform() && 'serviceWorker' in navigator) {
    void navigator.serviceWorker.register('/sw.js').catch(() => {
      // Non-fatal if browser blocks service workers in private mode
    });
  }
}

export function isFullscreenSupported(): boolean {
  if (typeof document === 'undefined' || Capacitor.isNativePlatform()) {
    return false;
  }
  const el = document.documentElement as FullscreenRootEl;
  return Boolean(document.fullscreenEnabled || el.webkitRequestFullscreen);
}

export function canShowFullscreenControl(): boolean {
  if (Capacitor.isNativePlatform()) return false;
  if (isFullscreenSupported()) return true;
  return isIosDevice() && !isStandaloneInstalled();
}

export function isCurrentlyFullscreen(): boolean {
  if (typeof document === 'undefined') return false;
  const doc = document as FullscreenDocument;
  return Boolean(
    doc.fullscreenElement || doc.webkitFullscreenElement || iosImmersiveActive,
  );
}

/**
 * Must be invoked directly inside a user click/tap handler so mobile Chrome
 * preserves user activation for Fullscreen + Landscape orientation lock.
 * On iOS Safari (where requestFullscreen is restricted), minimizes browser bar via scroll.
 */
export function enterBrowserFullscreen(): void {
  if (Capacitor.isNativePlatform()) return;
  const el = document.documentElement as FullscreenRootEl;

  if (isFullscreenSupported()) {
    if (isCurrentlyFullscreen()) return;
    try {
      if (el.requestFullscreen) {
        const req = el.requestFullscreen({ navigationUI: 'hide' });
        void Promise.resolve(req)
          .then(() => {
            const orientation = screen.orientation as ScreenOrientation & {
              lock?: (lockType: string) => Promise<void>;
            };
            if (orientation && typeof orientation.lock === 'function') {
              return orientation.lock('landscape').catch(() => {});
            }
            return undefined;
          })
          .catch(() => {});
      } else if (el.webkitRequestFullscreen) {
        el.webkitRequestFullscreen();
      }
    } catch {
      // Ignore when browser policy disallows fullscreen
    }
    return;
  }

  if (isIosDevice()) {
    iosImmersiveActive = true;
    document.body.classList.add('ios-immersive');
    try {
      window.scrollTo(0, 1);
    } catch {
      // Ignore
    }
  }
}

export function exitBrowserFullscreen(): void {
  if (iosImmersiveActive) {
    iosImmersiveActive = false;
    document.body.classList.remove('ios-immersive');
  }
  const doc = document as FullscreenDocument;
  if (!doc.fullscreenElement && !doc.webkitFullscreenElement) return;
  try {
    if (doc.exitFullscreen) {
      void doc.exitFullscreen().catch(() => {});
    } else if (doc.webkitExitFullscreen) {
      doc.webkitExitFullscreen();
    }
  } catch {
    // Ignore
  }
}

export function toggleBrowserFullscreen(): 'native' | 'ios_guide' {
  if (isCurrentlyFullscreen()) {
    exitBrowserFullscreen();
    return 'native';
  }
  if (isFullscreenSupported()) {
    enterBrowserFullscreen();
    return 'native';
  }
  enterBrowserFullscreen();
  return isIosDevice() && !isStandaloneInstalled() ? 'ios_guide' : 'native';
}

export function isStandaloneInstalled(): boolean {
  if (Capacitor.isNativePlatform()) return true;
  if (typeof window === 'undefined') return false;
  const nav = navigator as Navigator & { standalone?: boolean };
  return Boolean(
    window.matchMedia?.('(display-mode: fullscreen)').matches ||
      window.matchMedia?.('(display-mode: standalone)').matches ||
      nav.standalone,
  );
}

export async function promptAddToHomeScreen(): Promise<
  'accepted' | 'dismissed' | 'manual_guide'
> {
  if (!deferredInstallPrompt) {
    return 'manual_guide';
  }
  const promptEvt = deferredInstallPrompt;
  try {
    await promptEvt.prompt();
    const { outcome } = await promptEvt.userChoice;
    if (outcome === 'accepted') {
      deferredInstallPrompt = null;
    }
    return outcome;
  } catch {
    return 'manual_guide';
  }
}
