// The cloud candidate list's reader of Wikimedia (2 Dec 2026): a 429 slows
// it down and it goes on; a 403 stops it; the server's cookies go back.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { mkdtempSync, readFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { politeWiki } from '../../scripts/lib/polite-wiki.mjs';

const answer = (status, body = '{}', headers = {}) => new Response(body, { status, headers });
const setup = (answers) => {
  const log = join(mkdtempSync(join(tmpdir(), 'pw-')), 'requests.log');
  const sent = [];
  vi.stubGlobal('fetch', vi.fn(async (url, opts) => { sent.push(opts.headers); return answers.shift(); }));
  const stop = vi.fn();
  const net = politeWiki({ userAgent: 'test/1.0 (+https://example.org)', log, stop, gapMs: 1, minWaitMs: 1, say: () => {} });
  return { net, stop, sent, log };
};
afterEach(() => vi.unstubAllGlobals());

describe('politeWiki', () => {
  it('waits on 429 and goes on, slower', async () => {
    const { net, stop, log } = setup([answer(429, 'slow down', { 'retry-after': '0' }), answer(429, 'slow down'), answer(200, '{"ok":1}')]);
    const before = net.gapNow();
    expect(await net.get('https://commons.wikimedia.org/w/api.php?x', 'x')).toEqual({ ok: 1 });
    expect(stop).not.toHaveBeenCalled();
    expect(net.stats.s429).toBe(2);
    expect(net.gapNow()).toBeGreaterThan(before);
    expect(readFileSync(log, 'utf8').trim().split('\n')).toHaveLength(3);
  });
  it('honours retry-after', async () => {
    const { net } = setup([answer(429, '', { 'retry-after': '1' }), answer(200, '{}')]);
    const t = Date.now();
    await net.get('https://commons.wikimedia.org/w/api.php?x', 'x');
    expect(Date.now() - t).toBeGreaterThanOrEqual(1000);
  });
  it('stops on 403, and on a 429 about the User-Agent', async () => {
    const a = setup([answer(403, 'forbidden')]);
    await a.net.get('https://commons.wikimedia.org/w/api.php?x', 'x');
    expect(a.stop).toHaveBeenCalledWith(3, expect.stringContaining('403'));
    const b = setup([answer(429, 'Please set a user-agent')]);
    await b.net.get('https://commons.wikimedia.org/w/api.php?x', 'x');
    expect(b.stop).toHaveBeenCalledWith(4, expect.stringContaining('User-Agent'));
  });
  it('sends back the cookies the server sets, and its User-Agent', async () => {
    const { net, sent } = setup([answer(200, '{}', { 'set-cookie': 'WMF-Uniq=abc; Path=/' }), answer(200, '{}')]);
    await net.get('https://commons.wikimedia.org/a', 'a');
    await net.get('https://commons.wikimedia.org/b', 'b');
    expect(sent[1].Cookie).toBe('WMF-Uniq=abc');
    expect(sent[0]['User-Agent']).toMatch(/^test\/1.0 \(\+https/);
  });
  it('leaves a thumbnail the server cannot render at once, without slowing down', async () => {
    const { net, stop } = setup([answer(429, '<p>Too many thumbnail requests for failing image</p>'), answer(200, '{}')]);
    const before = net.gapNow();
    expect(await net.get('https://upload.wikimedia.org/x.png', 'img x', true)).toBeNull();
    expect(net.gapNow()).toBe(before);
    expect(stop).not.toHaveBeenCalled();
    expect(await net.get('https://commons.wikimedia.org/y', 'y')).toEqual({});
  });
  it('gives up on a 404 at once, returning null', async () => {
    const { net } = setup([answer(404, 'no')]);
    expect(await net.get('https://commons.wikimedia.org/x', 'x')).toBeNull();
  });
});
