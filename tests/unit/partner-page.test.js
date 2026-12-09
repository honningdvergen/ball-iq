// The creator's private stats page (api/partner.js) and its database half
// (v4_2_partner_stats). 9 Dec 2026: a partner sees taps on their bio link and
// the store installs we copy in each week. Counts only, never people.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import handler, { renderPartnerPage, dayText } from '../../api/partner.js';

const ROOT = join(__dirname, '..', '..');
const SQL = readFileSync(join(ROOT, 'supabase/migrations/v4_2_partner_stats.sql'), 'utf8');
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
    expect(html).toContain('App Store <b>210</b>');
    expect(html).toContain('Google Play <b>not in yet</b>');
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

  it('prints no dash as punctuation', () => {
    const text = renderPartnerPage(STATS).replace(/<style>[\s\S]*?<\/style>/, '').replace(/<[^>]+>/g, ' ');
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
});
