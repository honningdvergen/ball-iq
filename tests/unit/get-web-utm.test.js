// /get's web fallback must carry the tag as utm_source too: the web app's
// first-touch record (src/lib/firstTouch.js) reads utm_* only, so a desktop
// tap on a tagged bio link would otherwise lose its channel. The phone
// branches must not change (Apple ct, Play referrer).
import { describe, it, expect } from 'vitest';
import handler from '../../api/get.js';

const DESKTOP = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15';
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148';
const ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36';

// localhost counts as synthetic in the handler, so no funnel row is written.
const hit = (path, ua) => handler(new Request(`http://localhost${path}`, { headers: { 'user-agent': ua } }));

describe('/get web fallback', () => {
  it('passes the tag as src and as utm_source/utm_medium', async () => {
    const loc = (await hit('/get?src=ig-bio', DESKTOP)).headers.get('location');
    const u = new URL(loc);
    expect(u.origin + u.pathname).toBe('https://balliq.app/play');
    expect(u.searchParams.get('src')).toBe('ig-bio');
    expect(u.searchParams.get('utm_source')).toBe('ig-bio');
    expect(u.searchParams.get('utm_medium')).toBe('social');
  });

  it('adds nothing when there is no tag, or the tag is not allow-listed', async () => {
    expect((await hit('/get', DESKTOP)).headers.get('location')).toBe('https://balliq.app/play');
    expect((await hit('/get?src=Bad_Tag', DESKTOP)).headers.get('location')).toBe('https://balliq.app/play');
  });

  it('leaves the phone branches as they were', async () => {
    const ios = (await hit('/get?src=ig-bio', IPHONE)).headers.get('location');
    expect(ios).toMatch(/\?pt=\d+&ct=ig-bio&mt=8$/);
    const android = (await hit('/get?src=ig-bio', ANDROID)).headers.get('location');
    expect(android).toContain('&referrer=' + encodeURIComponent('utm_source=ig-bio&utm_medium=social'));
  });
});
