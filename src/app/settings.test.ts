import { afterEach, describe, expect, it, vi } from 'vitest';
import { langFromUrl } from './settings';

describe('[LG-40] language from the link', () => {
  it('reads ?lang=vi / ?lang=en, also inside the hash, and ignores anything else', () => {
    expect(langFromUrl('?lang=vi')).toBe('vi');
    expect(langFromUrl('?ref=zalo&lang=EN')).toBe('en');
    expect(langFromUrl('', '#/caro?lang=vi')).toBe('vi');
    expect(langFromUrl('?lang=fr')).toBeNull();
    expect(langFromUrl('')).toBeNull();
  });
});

describe('[LG-40] ?lang beats the device language and is remembered', () => {
  afterEach(() => {
    history.replaceState(null, '', '/');
    localStorage.clear();
    vi.resetModules();
    vi.unstubAllGlobals();
  });
  const load = async (url: string, deviceLangs: string[]) => {
    localStorage.clear();
    vi.resetModules();
    vi.stubGlobal('navigator', { ...navigator, languages: deviceLangs, language: deviceLangs[0] });
    history.replaceState(null, '', url);
    return import('./settings');
  };
  it('?lang=vi on an English device gives Vietnamese, and it stays after the link is gone', async () => {
    const m = await load('/?lang=vi', ['en-US']);
    expect(m.getSettings().lang).toBe('vi');
    history.replaceState(null, '', '/');
    vi.resetModules();
    expect((await import('./settings')).getSettings().lang).toBe('vi');
  });
  it('?lang=en on a Vietnamese device gives English; no ?lang keeps the device language', async () => {
    expect((await load('/?lang=en', ['vi-VN'])).getSettings().lang).toBe('en');
    expect((await load('/', ['vi-VN'])).getSettings().lang).toBe('vi');
    expect((await load('/', ['en-US'])).getSettings().lang).toBe('en');
  });
});
