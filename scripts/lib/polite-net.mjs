// polite-net.mjs — what a long read of Wikimedia does with each answer: every
// request logged, and a clear, different exit code for every way it stops.
// Nothing here sends a request or changes what one says about us.
export const EXIT = {
  done: 0,          // the whole list is finished
  crash: 1,         // Node's own: a crash, or wrong usage
  blocked: 3,       // 403
  userAgent: 4,     // a 429 whose text is about the User-Agent
  limited: 5,       // 429 four times in a row on one request
  noAnswer: 6,      // three requests in a row given up on, four tries each
  macBusy: 7,       // waited too long for the lock, the disk or the swap
  unfinished: 8,    // the list is finished, but some players could not be read
  running: 9,       // another run is using this work folder
  interrupted: 130, // SIGINT
  stopped: 143,     // SIGTERM
};
export const GIVE_UPS = 3;

/** Retry-After in ms: seconds or a date; 0 when absent or unreadable. */
export function retryAfterMs(value, now = Date.now()) {
  if (value == null || value === '') return 0;
  const n = Number(value);
  const ms = Number.isFinite(n) ? n * 1000 : Date.parse(value) - now;
  return ms > 0 ? ms : 0;
}

/** The hooks photoPass() takes. `line` writes one log line; `stop(code, why)` saves and exits. */
export function politeHooks({ line, stop, say = console.log }) {
  let gaveUp = 0;
  return {
    // Told of every try: an answer (any status), or none.
    onTry({ label, status = null, retryAfter = null, error = null }) {
      line(`${new Date().toISOString()} ${status ?? 'no-answer'} retry-after=${retryAfter ?? '-'} ${label}${error ? ` (${error})` : ''}`);
    },
    // Not any 200: a broken one, again and again, must also end the run.
    onUsable() { gaveUp = 0; },
    async on429(r, label) {
      const asked = r.headers.get('retry-after');
      const says = (await r.text().catch(() => '')).replace(/<(style|script)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
      say(`${new Date().toISOString()} 429 at ${label}; retry-after ${asked || 'not given'}; it says: ${says.slice(0, 400)}`);
      if (/user.?agent/i.test(says)) stop(EXIT.userAgent, 'the answer is about the User-Agent. Report it; do not change it.');
      return retryAfterMs(asked);
    },
    // A request given up on after its four tries. Several in a row means the
    // network or the service, not one bad file: stop, do not go on knocking.
    onGaveUp(label) {
      gaveUp++;
      if (gaveUp >= GIVE_UPS) stop(EXIT.noAnswer, `${GIVE_UPS} requests in a row got no usable answer, the last at ${label}`);
    },
  };
}
