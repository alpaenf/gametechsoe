import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  APK_SOURCE_CONFIG_PATH,
  LOCAL_APK_PATH,
  resolveApkAvailability,
} from '@/mobile/ApkDownloadService';

describe('Android APK Download Resolver', () => {
  it('returns local APK when /downloads/automotive-empire.apk is binary', async () => {
    const fakeFetch = async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url === APK_SOURCE_CONFIG_PATH) {
        return new Response(
          JSON.stringify({ apkUrl: '', version: '1.2', minAndroid: 'Android 7.0+' }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }
      if (url === LOCAL_APK_PATH) {
        return new Response(null, {
          status: 200,
          headers: { 'content-type': 'application/vnd.android.package-archive' },
        });
      }
      return new Response(null, { status: 404 });
    };

    const res = await resolveApkAvailability(fakeFetch as typeof fetch);
    expect(res.available).toBe(true);
    expect(res.sourceKind).toBe('local');
    expect(res.url).toBe(LOCAL_APK_PATH);
    expect(res.version).toBe('1.2');
  });

  it('rejects SPA text/html fallback and falls back cleanly to configured remote apkUrl or unbuilt', async () => {
    const fakeFetchHtmlFallback = async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url === APK_SOURCE_CONFIG_PATH) {
        return new Response(
          JSON.stringify({
            apkUrl: 'https://github.com/techsoe/game/releases/download/latest/automotive-empire.apk',
            version: '1.0',
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }
      return new Response('<html>SPA fallback</html>', {
        status: 200,
        headers: { 'content-type': 'text/html' },
      });
    };

    const remoteRes = await resolveApkAvailability(fakeFetchHtmlFallback as typeof fetch);
    expect(remoteRes.available).toBe(true);
    expect(remoteRes.sourceKind).toBe('remote');
    expect(remoteRes.url).toContain('releases/download/latest/automotive-empire.apk');

    const fakeFetchMissing = async () =>
      new Response('<html>Not Found</html>', {
        status: 404,
        headers: { 'content-type': 'text/html' },
      });

    const missingRes = await resolveApkAvailability(fakeFetchMissing as typeof fetch);
    expect(missingRes.available).toBe(false);
    expect(missingRes.sourceKind).toBe('unbuilt');
    expect(missingRes.url).toBeNull();
  });

  it('bundles fonts locally and configures offline service worker caching', () => {
    const root = process.cwd();
    const indexHtml = readFileSync(resolve(root, 'index.html'), 'utf8');
    expect(indexHtml).not.toContain('fonts.googleapis.com');
    expect(indexHtml).not.toContain('fonts.gstatic.com');
    expect(indexHtml).toContain('/fonts/plus-jakarta-sans-latin.woff2');

    const fontPath = resolve(root, 'public/fonts/plus-jakarta-sans-latin.woff2');
    expect(existsSync(fontPath)).toBe(true);
    const fontHeader = readFileSync(fontPath).subarray(0, 4).toString('ascii');
    expect(fontHeader).toBe('wOF2');

    const sw = readFileSync(resolve(root, 'public/sw.js'), 'utf8');
    expect(sw).toContain('caches.open');
    expect(sw).toContain('/fonts/plus-jakarta-sans-latin.woff2');
    expect(sw).toContain("caches\n            .match('/index.html')");

    const vercel = readFileSync(resolve(root, 'vercel.json'), 'utf8');
    expect(vercel).toContain('fonts/');
  });
});
