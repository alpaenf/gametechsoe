export const LOCAL_APK_PATH = '/downloads/automotive-empire.apk';
export const APK_SOURCE_CONFIG_PATH = '/downloads/apk-source.json';

export interface ApkAvailability {
  available: boolean;
  url: string | null;
  version: string;
  minAndroid: string;
  sourceKind: 'local' | 'remote' | 'unbuilt';
}

interface ApkSourceConfig {
  apkUrl?: string;
  version?: string;
  minAndroid?: string;
}

/**
 * Checks whether a real Android APK binary is hosted at /downloads/automotive-empire.apk
 * or configured in /downloads/apk-source.json, guarding against SPA HTML fallbacks.
 */
export async function resolveApkAvailability(
  fetcher: typeof fetch = fetch,
): Promise<ApkAvailability> {
  let version = '1.0';
  let minAndroid = 'Android 7.0+ (API 24)';
  let remoteUrl = '';

  try {
    const cfgRes = await fetcher(APK_SOURCE_CONFIG_PATH, { cache: 'no-store' });
    if (cfgRes.ok) {
      const ct = cfgRes.headers.get('content-type') ?? '';
      if (!ct.includes('text/html')) {
        const cfg = (await cfgRes.json()) as ApkSourceConfig;
        if (cfg.version) version = cfg.version;
        if (cfg.minAndroid) minAndroid = cfg.minAndroid;
        if (typeof cfg.apkUrl === 'string') remoteUrl = cfg.apkUrl.trim();
      }
    }
  } catch {
    // Ignore missing config and continue checking local APK path
  }

  try {
    const apkRes = await fetcher(LOCAL_APK_PATH, {
      method: 'HEAD',
      cache: 'no-store',
    });
    const contentType = apkRes.headers.get('content-type') ?? '';
    if (apkRes.ok && !contentType.includes('text/html')) {
      return {
        available: true,
        url: LOCAL_APK_PATH,
        version,
        minAndroid,
        sourceKind: 'local',
      };
    }
  } catch {
    // Fall back to remote URL if configured
  }

  if (remoteUrl.startsWith('https://') || remoteUrl.startsWith('/')) {
    return {
      available: true,
      url: remoteUrl,
      version,
      minAndroid,
      sourceKind: 'remote',
    };
  }

  return {
    available: false,
    url: null,
    version,
    minAndroid,
    sourceKind: 'unbuilt',
  };
}

export function triggerApkDownload(url: string, version = '1.0'): void {
  // Direct navigation avoids mobile popup blockers after async HEAD/config checks.
  if (url.startsWith('https://')) {
    window.location.assign(url);
    return;
  }
  const link = document.createElement('a');
  link.href = url;
  link.download = `Automotive-Empire-v${version}.apk`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
