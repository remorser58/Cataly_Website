import { afterEach, describe, expect, it, vi } from 'vitest';

type Hints = { mobile: boolean, platform: string, getHighEntropyValues?: (names: string[]) => Promise<{ architecture: string }> };

/** What visitor.js makes of a browser; it asks once a page, so each browser gets a fresh copy. */
async function seen(userAgent: string, { touches = 0, hints }: { touches?: number, hints?: Hints } = {}) {
  vi.resetModules();
  vi.stubGlobal('navigator', { userAgent, maxTouchPoints: touches, ...(hints && { userAgentData: hints }) });
  const { visitor } = await import('../src/components/visitor.js');
  return visitor();
}
afterEach(() => { vi.unstubAllGlobals(); });

const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Safari/605.1.15';
const linux = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36';

describe('the visitor\'s own machine', () => {
  it('reads the browser\'s name where there are no client hints, and claims nothing', async () => {
    expect(await seen(mac)).toEqual({ os: 'macos', arch: 'arm64', known: false, phone: false });
    expect(await seen('Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:146.0) Gecko/20100101 Firefox/146.0')).toEqual({ os: 'windows', arch: 'x86_64', known: false, phone: false });
    expect(await seen('Mozilla/5.0 (X11; Linux aarch64; rv:146.0) Gecko/20100101 Firefox/146.0')).toEqual({ os: 'linux', arch: 'arm64', known: false, phone: false });
  });

  it('knows a machine the browser names itself', async () => {
    const named = (platform: string, architecture: string): Hints => ({ mobile: false, platform, getHighEntropyValues: async () => ({ architecture }) });
    expect(await seen(linux, { hints: named('macOS', 'arm') })).toEqual({ os: 'macos', arch: 'arm64', known: true, phone: false });
    expect(await seen(linux, { hints: named('Linux', 'x86') })).toEqual({ os: 'linux', arch: 'x86_64', known: true, phone: false });
  });

  it('falls back when the hints are refused or have no processor to ask for', async () => {
    const refused: Hints = { mobile: false, platform: 'Linux', getHighEntropyValues: () => Promise.reject(new Error('refused')) };
    expect(await seen(linux, { hints: refused })).toEqual({ os: 'linux', arch: 'x86_64', known: false, phone: false });
    expect(await seen(linux, { hints: { mobile: false, platform: 'Linux' } })).toEqual({ os: 'linux', arch: 'x86_64', known: false, phone: false });
  });

  it('takes a phone or a tablet for no system of its own', async () => {
    const iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1';
    expect(await seen(iphone, { touches: 5 })).toMatchObject({ os: '', phone: true, known: false });
    // An iPad calls itself a Mac; only its touch points tell.
    expect(await seen(mac, { touches: 5 })).toMatchObject({ os: '', phone: true, known: false });
    expect(await seen(linux, { hints: { mobile: true, platform: 'Android' } })).toMatchObject({ os: '', phone: true, known: false });
  });
});
