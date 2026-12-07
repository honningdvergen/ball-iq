// retryImport.js — a dynamic import that one failure does not poison.
//
// ⚠️ A FAILED import() IS REMEMBERED BY THE BROWSER, NOT ONLY BY US (3 Dec 2026).
// WebKit keeps a module file that failed to load as failed for the life of
// the page: import() of the same address rejects at once, with no request,
// even after the file is reachable again (seen 2 Dec 2026, a club tap with
// the server answering 404 and then 200). It happens when the failure came
// through a modulepreload link, which Vite's preloading adds before every
// lazy import (checked 3 Dec 2026). The loaders already drop their own
// failed promise; that alone sent the second tap to the same dead entry.
//
// So after a failure, the next call asks for the same file at a new address,
// <file>.js?r=1, then ?r=2: a real request each time. The first call is the
// plain import with Vite's preloading. Once a new address has worked, every
// later call uses that address (the page already holds that module, so no
// request): going back to the plain address would hit the dead entry again.
// App.jsx imports the legacy club file on every club tap, so this matters.
//
// The address comes from `load` itself: the built text of () => import('./x.js')
// carries the hashed file name Vite wrote into it. `base` is the caller's
// import.meta.url, which that name is relative to. If the text names no file
// (a test transform, an unexpected build shape), every call is the plain
// import, exactly as before.
const state = new Map(); // url -> { n: failures so far, good: an address that worked (true = the plain one) }
const SPEC = /import\(\s*(["'`])([^"'`]+)\1\s*\)/;
const importUrl = (url) => import(/* @vite-ignore */ url);

const urlOf = (load, base) => {
  try {
    const m = SPEC.exec(String(load));
    return m ? new URL(m[2], base).href : null;
  } catch { return null; }
};

export function retryImport(load, base, importer = importUrl) {
  const url = urlOf(load, base);
  const s = (url && state.get(url)) || { n: 0, good: null };
  const addr = s.good === true ? null : (s.good || (s.n ? `${url}${url.includes('?') ? '&' : '?'}r=${s.n}` : null));
  const attempt = addr ? importer(addr) : load();
  return attempt.then((mod) => {
    // ⚠️ THE PLAIN ADDRESS IS REMEMBERED AS GOOD TOO (review of 7 Dec 2026).
    // It used to be forgotten, so abandonImport (Try again on a slow start)
    // then marked a file the page already held as failed, and the next start
    // asked for <file>.js?r=1: an address the offline cache does not hold, so
    // the Daily 7 failed offline after any Try again. `good: true` = plain.
    if (url) state.set(url, { n: s.n, good: addr || true });
    return mod;
  }, (err) => {
    if (url) state.set(url, { n: s.n + 1, good: null });
    throw err;
  });
}

// A LOAD THAT NEITHER ANSWERS NOR FAILS (round 11, 4 Dec 2026). On hotel or
// in-flight Wi-Fi a request can hang for good. Asking again at the same address
// joins the hung request, so "Try again" on the slow start did nothing. This
// treats the hung load as failed: the next call asks at a new address, a real
// request. An address that has already worked is left alone.
export function abandonImport(load, base) {
  const url = urlOf(load, base);
  if (!url) return false;
  const s = state.get(url) || { n: 0, good: null };
  if (s.good) return false;
  state.set(url, { n: s.n + 1, good: null });
  return true;
}
