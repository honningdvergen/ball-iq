import { describe, it, expect, vi, beforeEach } from 'vitest';

/**
 * A score whose upload hangs (4 Dec 2026, round 14 bad-connection hunt). The
 * row was queued only once the insert failed, and on a line that never answers
 * it never fails: closing the app lost the game. Now it is queued first and
 * leaves the outbox once the server has it.
 */
const insertMock = vi.fn();
vi.mock('../../src/supabase.js', () => ({
  supabase: { from: () => ({ insert: (row) => insertMock(row) }) },
}));
const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
};
const { saveScore, flushScoreOutbox, readOutbox } = await import('../../src/lib/scoreOutbox.js');
const USER = '11111111-2222-3333-4444-555555555555';

beforeEach(() => { store.clear(); insertMock.mockReset(); });

describe('a score is in the outbox while its upload is out', () => {
  it('a hung insert leaves the row queued, so closing the app keeps it', async () => {
    insertMock.mockReturnValue(new Promise(() => {}));
    saveScore(USER, { mode: 'classic', score: 7 });
    await Promise.resolve();
    expect(readOutbox()).toHaveLength(1);
    expect(readOutbox()[0].score).toBe(7);
  });
  it('a saved row leaves the outbox', async () => {
    insertMock.mockResolvedValue({ error: null });
    expect(await saveScore(USER, { mode: 'classic', score: 7 })).toEqual({ saved: true });
    expect(readOutbox()).toHaveLength(0);
  });
  it('a flush racing the upload counts the row once (same id, 23505)', async () => {
    let land;
    insertMock.mockReturnValueOnce(new Promise((r) => { land = r; }));
    const pending = saveScore(USER, { mode: 'classic', score: 7 });
    insertMock.mockResolvedValueOnce({ error: { code: '23505' } });
    const f = await flushScoreOutbox(USER);
    land({ error: null });
    expect(await pending).toEqual({ saved: true });
    expect(f.sent).toBe(1);
    expect(readOutbox()).toHaveLength(0);
    expect(insertMock.mock.calls[0][0].id).toBe(insertMock.mock.calls[1][0].id);
  });
  it('a failed insert keeps the one queued copy, not two', async () => {
    insertMock.mockResolvedValue({ error: { code: '08006' } });
    await saveScore(USER, { mode: 'classic', score: 7 });
    expect(readOutbox()).toHaveLength(1);
  });
});

describe('a game that ends while a flush waits keeps its score (review, 7 Dec)', () => {
  it('the row queued mid-flush survives the flush writing back, and a failed send leaves it queued', async () => {
    // Old row A is already queued from an earlier game.
    insertMock.mockRejectedValueOnce(new Error('offline'));
    await saveScore(USER, { id: 'row-a', mode: 'classic', score: 1 });
    expect(readOutbox().map((r) => r.id)).toEqual(['row-a']);
    // The flush starts and hangs on A.
    let landA;
    insertMock.mockReturnValueOnce(new Promise((r) => { landA = r; }));
    const flushing = flushScoreOutbox(USER);
    await Promise.resolve();
    // Game B ends meanwhile; its own send fails.
    insertMock.mockRejectedValueOnce(new Error('offline'));
    const b = await saveScore(USER, { id: 'row-b', mode: 'classic', score: 2 });
    expect(b.queued).toBe(true);
    // A lands; the flush writes the outbox back.
    landA({ error: null });
    await flushing;
    expect(readOutbox().map((r) => r.id)).toEqual(['row-b']);
  });
});
