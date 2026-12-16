import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import type { GameSettings, QualityPreset } from '@/core/Types';
import type { PreferencesRepository } from './StoragePort';

const PREFS_KEY = 'automotive_empire_prefs_v1';

function parseSettings(raw: string | null): Partial<GameSettings> | null {
  if (!raw) return null;
  try {
    const obj = JSON.parse(raw) as Record<string, unknown>;
    if (!obj || typeof obj !== 'object') return null;
    const out: Partial<GameSettings> = {};
    if (
      obj.quality === 'low' ||
      obj.quality === 'medium' ||
      obj.quality === 'high'
    ) {
      out.quality = obj.quality as QualityPreset;
    }
    if (typeof obj.sound === 'boolean') out.sound = obj.sound;
    if (typeof obj.autoSpin === 'boolean') out.autoSpin = obj.autoSpin;
    if (typeof obj.tutorialCompleted === 'boolean') {
      out.tutorialCompleted = obj.tutorialCompleted;
    }
    return out;
  } catch {
    return null;
  }
}

/**
 * Stores lightweight user settings in Capacitor Preferences when running natively on Android,
 * falling back to localStorage in web browsers.
 */
export class PreferencesStorage implements PreferencesRepository {
  async loadSettings(): Promise<Partial<GameSettings> | null> {
    if (Capacitor.isNativePlatform()) {
      try {
        const res = await Preferences.get({ key: PREFS_KEY });
        return parseSettings(res.value);
      } catch {
        return null;
      }
    }

    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        return parseSettings(window.localStorage.getItem(PREFS_KEY));
      }
    } catch {
      return null;
    }
    return null;
  }

  async saveSettings(settings: GameSettings): Promise<void> {
    const serialized = JSON.stringify(settings);
    if (Capacitor.isNativePlatform()) {
      try {
        await Preferences.set({ key: PREFS_KEY, value: serialized });
        return;
      } catch {
        // Fallback to localStorage below
      }
    }

    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(PREFS_KEY, serialized);
      }
    } catch {
      // Ignore quota/private-mode storage failures
    }
  }
}
