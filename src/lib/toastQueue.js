// ONE SPOT, ONE TOAST AT A TIME (design session ruling, 3 Dec 2026).
//
// The plain toast and the gold streak toast stand on the same anchor (10 above
// the tab bar, 24 above the safe area without one, on top of the offline pill
// while that is up). Two pills at once broke "one loud thing per screen" and
// covered content at 320, so they never show together:
//   - whichever is showing finishes, and the other follows on the same spot;
//   - a streak toast that arrives while a plain toast is up cuts the plain one
//     short (to CUT_SHORT_MS after it appeared), then shows: the streak is the
//     reward moment;
//   - a new toast of the same kind replaces the one showing, as before.
//
// Pure and timer-injected so the unit test can drive it without React.

export const CUT_SHORT_MS = 1200;

export function createToastQueue({ show, hide, now = () => Date.now(), setT = setTimeout, clearT = clearTimeout }) {
  let current = null; // { kind, payload, startedAt, endsAt, timer }
  let waiting = []; // at most one per kind, streak first

  const arm = (at) => {
    if (current.timer) clearT(current.timer);
    current.endsAt = at;
    current.timer = setT(finish, Math.max(0, at - now()));
  };

  const start = (item) => {
    current = { kind: item.kind, payload: item.payload, startedAt: now(), endsAt: 0, timer: null };
    show(item.kind, item.payload);
    arm(current.startedAt + item.duration);
  };

  function finish() {
    if (!current) return;
    const done = current.kind;
    current = null;
    hide(done);
    const next = waiting.shift();
    if (next) start(next);
  }

  const wait = (item) => {
    waiting = waiting.filter((w) => w.kind !== item.kind);
    if (item.kind === 'streak') waiting.unshift(item);
    else waiting.push(item);
  };

  return {
    push(kind, payload, duration) {
      const item = { kind, payload, duration };
      if (!current) { start(item); return; }
      if (current.kind === kind) {
        // Same kind: the newer one takes the spot, as a single toast always did.
        current.payload = payload;
        current.startedAt = now();
        show(kind, payload);
        // A streak toast already waiting keeps its cut: the new plain toast
        // gets CUT_SHORT_MS to be read, not its full time (round 13).
        const streakWaits = kind === 'plain' && waiting.some((w) => w.kind === 'streak');
        arm(current.startedAt + (streakWaits ? Math.min(duration, CUT_SHORT_MS) : duration));
        return;
      }
      wait(item);
      if (kind === 'streak' && current.kind === 'plain') {
        const cut = Math.max(now(), current.startedAt + CUT_SHORT_MS);
        if (cut < current.endsAt) arm(cut);
      }
    },
    // A toast's owner went away (unmount): drop everything, fire nothing more.
    dispose() {
      if (current?.timer) clearT(current.timer);
      current = null;
      waiting = [];
    },
    get state() { return { current: current ? { kind: current.kind, payload: current.payload, endsAt: current.endsAt } : null, waiting: waiting.map((w) => w.kind) }; },
  };
}
