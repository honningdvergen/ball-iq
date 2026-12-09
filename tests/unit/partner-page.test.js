// The creator's private stats page (api/partner.js) and its database half
// (v4_2_partner_stats). 9 Dec 2026: a partner sees taps on their bio link and
// the store installs we copy in each week. Counts only, never people.
// 9 Dec 2026, later (1.9.3, v4_4_partner_installs_live): installs are shown
// one source at a time: Android as counted by the app itself (app_installs),
// then Apple's and Google's weekly counts, each in its own block. No total
// across them, nothing subtracted.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import handler, { renderPartnerPage, dayText } from '../../api/partner.js';

const ROOT = join(__dirname, '..', '..');
const SQL = readFileSync(join(ROOT, 'supabase/migrations/v4_2_partner_stats.sql'), 'utf8');
const SQL44 = readFileSync(join(ROOT, 'supabase/migrations/v4_4_partner_installs_live.sql'), 'utf8');
const SNAP = readFileSync(join(ROOT, 'supabase/prod-snapshot/functions.sql'), 'utf8');
const VERCEL = JSON.parse(readFileSync(join(ROOT, 'vercel.json'), 'utf8'));

const STATS = {
  name: 'Halverton Athletic', src: 'halverton', since: '2026-12-09', read_at: '2026-12-09T13:05:00Z',
  taps: { ios: 1200, android: 340, other: 12 },
  days: [{ day: '2026-12-10', ios: 700, android: 200, other: 5 }, { day: '2026-12-09', ios: 500, android: 140, other: 7 }],
  installs: [{ week_start: '2026-12-14', ios: 210, android: null, read_at: '2026-12-15T09:00:00Z' }],
};

describe('partner page', () => {
  it('shows the total, the split, the link, the weeks and the days', () => {
    const html = renderPartnerPage(STATS);
    expect(html).toContain('<p class="big">1,552</p>');
    expect(html).toContain('iPhone <b>1,200</b>');
    expect(html).toContain('balliq.app/halverton');
    expect(html).toContain('Week of 14 Dec');
    expect(html).toContain("App Store, Apple's count</p><div class=\"row\"><span>Week of 14 Dec</span><b>210</b></div>");
    expect(html).toContain("Google Play, Google's count</p><div class=\"row\"><span>Week of 14 Dec</span><b>not in yet</b></div>");
    expect(html).toContain('<span>10 Dec</span>');
    expect(html).toContain('noindex,nofollow');
  });

  it('escapes the name and drops a bad slug', () => {
    const html = renderPartnerPage({ ...STATS, name: '<script>x</script>', src: 'Bad Slug"' });
    expect(html).not.toContain('<script>x');
    expect(html).toContain('&lt;script&gt;');
    expect(html).not.toContain('Your link:');
  });

  it('says plainly when nothing is in yet', () => {
    const html = renderPartnerPage({ name: 'X', src: 'x', since: '2026-12-09', read_at: '2026-12-09T10:00:00Z', taps: {}, days: [], installs: [] });
    expect(html).toContain('<p class="big">0</p>');
    expect(html).toContain('No taps yet.');
    expect(html).toContain('every Monday');
  });

  it('Android counted by the app: the number, and since when', () => {
    const html = renderPartnerPage({ ...STATS, app_installs: { android: 58, since: '2026-12-10', days: [] } });
    expect(html).toContain('Android, early count from the app</p><p class="mid">58</p>');
    expect(html).toContain('Counted by the Ball IQ app the first time it opens, since 10 Dec.');
    // The app started counting before this partner did: their own start day.
    const early = renderPartnerPage({ ...STATS, app_installs: { android: 3, since: '2026-12-01' } });
    expect(early).toContain('since 9 Dec.');
  });

  it('before the app counts, it prints no 0 for Android', () => {
    for (const s of [STATS, { ...STATS, app_installs: { android: 0, since: null } }, { ...STATS, app_installs: 'x' }]) {
      const html = renderPartnerPage(s);
      expect(html).not.toContain('class="mid"');
      expect(html).toContain('The Ball IQ app starts counting with its next Android update.');
    }
  });

  it('never sums the sources into one installs figure', () => {
    const html = renderPartnerPage({ ...STATS, app_installs: { android: 58, since: '2026-12-10' } });
    // 58 + 210 would be 268; no such number, and the only big figure is the taps.
    expect(html).not.toContain('268');
    expect(html.match(/class="big"/g)).toHaveLength(1);
    expect(html).toContain('Nothing is ever taken off any of these numbers.');
    // Paid on the stores' own counts (Alex, 9 Dec 2026): the app's Android
    // count can be written by anyone with the public key (1.9.3 bug hunt).
    expect(html).toContain("Installs are paid on Apple's and Google's own counts.");
    expect(html).toContain('It is an early look, not the number we pay on.');
    expect(html).not.toContain('whichever count is higher');
  });

  it('prints no dash as punctuation', () => {
    const text = renderPartnerPage({ ...STATS, app_installs: { android: 1, since: '2026-12-10' } }).replace(/<style>[\s\S]*?<\/style>/, '').replace(/<[^>]+>/g, ' ');
    expect(text).not.toMatch(/ [-–—] /);
  });

  it('dayText only reads real dates', () => {
    expect(dayText('2026-12-09')).toBe('9 Dec');
    expect(dayText('2026-13-01')).toBe('');
    expect(dayText(null)).toBe('');
  });

  it('a malformed token is a 404 without asking the database', async () => {
    const r = await handler(new Request('https://balliq.app/api/partner?t=short'));
    expect(r.status).toBe(404);
    expect(r.headers.get('cache-control')).toContain('no-store');
    expect(r.headers.get('x-robots-tag')).toContain('noindex');
  });
});

describe('partner routes and SQL', () => {
  const rewrites = VERCEL.rewrites.map((r) => r.source);
  // There is no SPA catch-all among the rewrites today; if one is added, these
  // two must stay above it.
  const found = rewrites.findIndex((s) => s.startsWith('/((?!') || s === '/(.*)');
  const catchAll = found === -1 ? rewrites.length : found;
  it('both routes are rewrites, above any SPA catch-all', () => {
    for (const s of ['/halverton', '/partner/:t']) {
      const i = rewrites.indexOf(s);
      expect(i, s).toBeGreaterThanOrEqual(0);
      expect(i, s).toBeLessThan(catchAll);
    }
    expect(VERCEL.rewrites.find((r) => r.source === '/halverton').destination).toBe('/api/get?src=halverton');
  });

  it('tables are closed to every client role and the token is stored hashed', () => {
    expect(SQL).toContain('revoke all on table public.partners from public, anon, authenticated;');
    expect(SQL).toContain('revoke all on table public.partner_installs from public, anon, authenticated;');
    expect(SQL).toMatch(/token_hash = encode\(sha256\(convert_to\(p_token, 'UTF8'\)\), 'hex'\)/);
    expect(SQL).not.toMatch(/user_id|visitor_id/);
  });

  it('ends with the revoke from public', () => {
    expect(SQL.trim().split('\n').at(-1)).toBe('revoke all on function public.partner_stats(text) from public;');
  });

  it('v4_4 keeps the signature, the token check and the grants, and ends with the revoke from public', () => {
    expect(SQL44).toContain('create or replace function public.partner_stats(p_token text)');
    expect(SQL44).toContain('language plpgsql stable security definer set search_path to \'public\'');
    expect(SQL44).toMatch(/token_hash = encode\(sha256\(convert_to\(p_token, 'UTF8'\)\), 'hex'\)/);
    expect(SQL44).toContain('grant execute on function public.partner_stats(text) to anon, authenticated;');
    expect(SQL44.trim().split('\n').at(-1)).toBe('revoke all on function public.partner_stats(text) from public;');
    expect(SQL44).not.toMatch(/user_id|visitor_id/);
    expect(SQL44).not.toMatch(/record_funnel_event\(/);
  });

  it('v4_4 counts install-referrer rows for this partner, Android, since the start', () => {
    expect(SQL44).toMatch(/fe\.event = 'install-referrer'\s+and fe\.meta ->> 'src' = v_p\.src\s+and fe\.meta ->> 'platform' = 'android'\s+and fe\.created_at >= v_p\.starts_at/);
    expect(SQL44).toContain("'app_installs', jsonb_build_object(");
    // Nothing else in the answer changed from v4_2.
    const body = (sql) => sql.slice(sql.indexOf('create or replace function'));
    const v42 = body(SQL), v44 = body(SQL44);
    for (const part of ["'taps', jsonb_build_object(", "'installs', coalesce((", "where fe.event = 'get-click'"]) {
      expect(v42).toContain(part);
      expect(v44).toContain(part);
    }
  });

  it('the prod snapshot carries the v4_4 body', () => {
    const body = SQL44.slice(SQL44.indexOf('create or replace function public.partner_stats'));
    expect(SNAP).toContain(body);
  });
});
