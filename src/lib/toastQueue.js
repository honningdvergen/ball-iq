// ONE SPOT, ONE TOAST AT A TIME (design session ruling, 3 Dec 2026).
//
// The plain toast and the gold streak toast stand on the same anchor (10 above
// the tab bar, 24 above the safe area without one, on top of the offline pill
// while that is up). Two pills at once broke "one loud thing per screen" and
// covered content at 320, so they never show together:
//   - whichever is showing finishes, and the other follows on the same spot;
//   - a streak toast that arrives while a plain toast is up waits for it, first
//     in the queue: the plain toast keeps its own reading time;
//   - a new toast of the same kind replaces the one showing, as before.
//
// NO CUT TOASTS (motion batch E, item 17; Alex, 14 Dec 2026: "Yes, all five"). This
// replaces the 3 Dec ruling that cut a plain toast to 1.2 s when a streak toast
// arrived, sometimes before it could be read. A plain toast now finishes its own
// reading time (toastMs, motion audit item 16) and the streak toast follows it.
//
// Pure and timer-injected so the unit test can drive it without React.

// Reading time (motion audit item 16, 12 Dec 2026): 2.8 s for a few words, as before,
// longer for a sentence, at most 6 s. Only for a toast that names no time of its own.
export const toastMs = (msg) => (typeof msg === 'string' ? Math.min(6000, Math.max(2800, 1200 + 55 * msg.length)) : 2800);

export function createToastQueue({ show, hide, now = () => Date.now(), setT = setTimeout, clearT = clearTimeout }) {
  let current = null; // { kind, payload, startedAt, endsAt, timer, pausedLeft }
  let waiting = []; // at most one per kind, streak first
  let away = false; // the app is in the background: no toast's time runs

  const arm = (at) => {
    if (current.timer) clearT(current.timer);
    current.timer = null;
    current.endsAt = at;
    // In the background the time is held, whatever armed it (a new toast, a cut short).
    if (away) { current.pausedLeft = Math.max(0, at - now()); return; }
    current.pausedLeft = null;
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
        arm(current.startedAt + duration);
        return;
      }
      wait(item);
    },
    // The app went to the background: hold the time left (motion audit item 16, 12 Dec 2026).
    // A suspended iOS WebView fires the overdue timer the moment it returns, so a toast
    // raised as the player switched away used to be gone on arrival.
    pause() {
      if (away) return;
      away = true;
      if (current) arm(current.endsAt);
    },
    // Back in front: the rest of its time, and never less than 1.5 s to be seen.
    resume() {
      if (!away) return;
      away = false;
      if (current && current.pausedLeft != null) arm(now() + Math.max(current.pausedLeft, 1500));
    },
    // A tap on the pill: it finishes now, and whatever waits follows on the same spot.
    dismiss() {
      if (!current) return;
      if (current.timer) clearT(current.timer);
      finish();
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
