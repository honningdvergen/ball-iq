import { describe, it, expect } from 'vitest';
import handler from '../../api/c.js';

// Alex, 14 Dec 2026: a shared link takes a phone WITHOUT the app straight to its
// store; with the app, the phone opens the shared daily itself (universal link /
// App Link on /c/*, so this page is never asked). Computers keep the puzzle.
const host = 'https://balliq.app';
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Snapchat/13.20.0.43 (like Safari/8618.1.15.10.4)';
const ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36';
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15';
const BOT = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_11_1) AppleWebKit/601.2.4 (KHTML, like Gecko) Version/9.0.1 Safari/601.2.4 facebookexternalhit/1.1 Facebot Twitterbot/1.0';
const get = async (token, ua) => {
  const res = await handler(new Request(`${host}/api/c?t=${encodeURIComponent(token)}`, { headers: { 'user-agent': ua } }));
  return { html: await res.text(), cache: res.headers.get('cache-control') };
};
const target = (html) => html.match(/location\.replace\(("[^"]*")\)/)[1];

describe('a share link on a phone without the app goes to the store', () => {
  for (const [token, game] of [['f.201.3.Ola', 'footle'], ['t.75.2', 'trail'], ['x.5.7', 'top10'], ['5.20261214', 'daily7']]) {
    it(`${game}: iPhone (even inside Snapchat) and Android go to /get, tagged share-${game}`, async () => {
      for (const ua of [IPHONE, ANDROID]) {
        const { html } = await get(token, ua);
        expect(JSON.parse(target(html))).toBe(`${host}/get?src=share-${game}`);
        expect(html).toContain(`url=${host}/get?src=share-${game}`);
      }
    });
    it(`${game}: a computer still opens the puzzle in the browser`, async () => {
      const { html } = await get(token, MAC);
      expect(JSON.parse(target(html))).toMatch(new RegExp(`^${host}/play\\?`));
    });
    it(`${game}: a chat app's crawler still gets the card and is not sent to a store`, async () => {
      const { html } = await get(token, BOT);
      expect(html).toContain('og:image');
      expect(html).not.toContain('/get?src=');
    });
  }
  it('no shared cache: a phone and a computer get different pages', async () => {
    expect((await get('f.201.3', IPHONE)).cache).toBe('private, no-store');
    expect((await get('5.20261214', MAC)).cache).toBe('private, no-store');
  });
});
