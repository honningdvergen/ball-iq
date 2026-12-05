// polite-wiki.mjs — a slow, patient reader of Wikimedia for long jobs that
// must NOT stop when they are throttled (the cloud candidate list, 2 Dec 2026).
//
// Wikimedia's rules (mediawiki.org/wiki/Wikimedia_APIs/Rate_limits, read
// 2 Dec 2026): a compliant User-Agent with contact details, at most three
// requests at once, honour Retry-After on 429 and 503, and without one wait at
// least five seconds or back off. This reader goes further:
//   · one request at a time, never two
//   · a gap between requests (GAP_MS, 2 s: 30 a minute, against a limit of
//     200 a minute for a compliant User-Agent); every 429 or 503 makes the gap
//     half as long again, up to two minutes, and a long run of good answers
//     brings it back down slowly
//   · every Retry-After is honoured in full, plus a little; a 429 never stops
//     the job, it only slows it
//   · the cookies the server sets are sent back, as the rules ask
//   · every request is one line in the log
// It stops only when told to stop: a 403, or a 429 whose text is about the
// User-Agent (report it; do not change it).
import { appendFileSync } from 'fs';
import { retryAfterMs } from './polite-net.mjs';

export const sleep = (ms) => new Promise((s) => setTimeout(s, ms));

// minWaitMs: the least wait after a 429 or 503 (Wikimedia: five seconds); lower only in tests.
export function politeWiki({ userAgent, log, stop, gapMs = 2000, maxGapMs = 120000, tries = 6, minWaitMs = 5000, say = console.log }) {
  if (!userAgent) throw new Error('politeWiki: pass a userAgent');
  const stats = { requests: 0, ok: 0, s429: 0, s503: 0, otherStatus: 0, noAnswer: 0, gaveUp: 0, waitedMs: 0, maxRetryAfterS: 0, bytes: 0 };
  const jar = new Map(); // host -> Map(name -> value)
  let gap = gapMs, last = 0, goodRun = 0;
  const line = (l) => appendFileSync(log, l + '\n');

  const cookieFor = (host) => [...(jar.get(host) || new Map())].map(([k, v]) => `${k}=${v}`).join('; ');
  function keepCookies(host, r) {
    const all = typeof r.headers.getSetCookie === 'function' ? r.headers.getSetCookie() : [];
    if (!all.length) return;
    const m = jar.get(host) || new Map();
    for (const c of all) { const [kv] = c.split(';'); const i = kv.indexOf('='); if (i > 0) m.set(kv.slice(0, i).trim(), kv.slice(i + 1).trim()); }
    jar.set(host, m);
  }
  async function wait(ms) { if (ms > 0) { stats.waitedMs += ms; await sleep(ms); } }
  const slower = () => { gap = Math.min(maxGapMs, Math.round(gap * 1.5)); goodRun = 0; };

  /** (url, label, binary) -> parsed JSON | Buffer | null. Same shape as photoPass's own get. */
  async function get(url, label, binary = false) {
    const host = new URL(url).host;
    let fails = 0;
    for (let attempt = 1; ; attempt++) {
      await wait(last + gap - Date.now());
      last = Date.now();
      stats.requests++;
      let r;
      try {
        const cookie = cookieFor(host);
        r = await fetch(url, { headers: { 'User-Agent': userAgent, Accept: binary ? 'image/*' : 'application/json', ...(cookie && { Cookie: cookie }) }, signal: AbortSignal.timeout(60000) });
      } catch (e) {
        stats.noAnswer++;
        line(`${new Date().toISOString()} no-answer gap=${gap} try=${attempt} ${label} ${url} (${e.message})`);
        if (++fails >= tries) { stats.gaveUp++; say(`  ! gave up on ${label}: ${e.message}`); return null; }
        await wait(5000 * 2 ** (fails - 1));
        continue;
      }
      keepCookies(host, r);
      const ra = r.headers.get('retry-after');
      line(`${new Date().toISOString()} ${r.status} retry-after=${ra ?? '-'} gap=${gap} try=${attempt} ${label} ${url}`);
      if (r.status === 403) { const t = await r.text().catch(() => ''); stop(3, `403 at ${label}: ${t.replace(/\s+/g, ' ').slice(0, 300)}`); return null; }
      if (r.status === 429 || r.status === 503) {
        stats[r.status === 429 ? 's429' : 's503']++;
        const says = (await r.text().catch(() => '')).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
        if (r.status === 429 && /user.?agent/i.test(says)) { stop(4, `a 429 about the User-Agent at ${label}: ${says.slice(0, 300)}. Report it; do not change it.`); return null; }
        // "Too many thumbnail requests for failing image": that one file will
        // not render, and asking again only adds load (4 Dec 2026, a broken PNG
        // held the face step for half an hour). Leave it, without slowing the
        // pace for every other file: this 429 is about the file, not about us.
        if (r.status === 429 && /failing image/i.test(says)) { stats.gaveUp++; say(`  ! left ${label}: the server cannot render it`); return null; }
        const asked = retryAfterMs(ra);
        stats.maxRetryAfterS = Math.max(stats.maxRetryAfterS, Math.round(asked / 1000));
        slower();
        // Retry-After in full, never under 5 s; without one, back off: 5, 10, 20 … up to 10 minutes.
        const backoff = Math.min(600000, minWaitMs * 2 ** Math.min(7, attempt - 1));
        const ms = Math.max(asked, minWaitMs, ra ? 0 : backoff) + Math.round(Math.random() * Math.min(2000, minWaitMs));
        say(`${new Date().toISOString().slice(11, 19)} ${r.status} at ${label}: waiting ${Math.round(ms / 1000)} s (retry-after ${ra ?? 'none'}), then one every ${(gap / 1000).toFixed(1)} s`);
        await wait(ms);
        continue;
      }
      if (!r.ok) {
        stats.otherStatus++;
        // A missing file or bad title will not get better by asking again.
        // 414: the address is too long; the caller asks again with fewer titles.
        if (r.status === 404 || r.status === 400 || r.status === 414) { stats.gaveUp++; return null; }
        if (++fails >= tries) { stats.gaveUp++; say(`  ! gave up on ${label}: HTTP ${r.status}`); return null; }
        await wait(5000 * 2 ** (fails - 1));
        continue;
      }
      try {
        if (binary) { const b = Buffer.from(await r.arrayBuffer()); stats.bytes += b.length; stats.ok++; good(); return b; }
        const t = await r.text(); stats.bytes += t.length;
        if (!t.trimEnd().endsWith('}')) throw new Error('truncated');
        const v = JSON.parse(t); stats.ok++; good(); return v;
      } catch (e) {
        stats.noAnswer++;
        line(`${new Date().toISOString()} broken-body ${label} (${e.message})`);
        if (++fails >= tries) { stats.gaveUp++; return null; }
        await wait(5000 * 2 ** (fails - 1));
      }
    }
  }
  function good() { if (++goodRun >= 50 && gap > gapMs) { gap = Math.max(gapMs, Math.round(gap / 1.25)); goodRun = 0; } }
  return { get, stats, gapNow: () => gap };
}
