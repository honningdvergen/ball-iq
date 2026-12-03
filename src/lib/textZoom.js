// THE PHONE'S TEXT SIZE, IN THE APP (2 Dec 2026).
//
// Every text size in the app is a fixed px value, so on its own the WebView
// ignores iPhone Larger Text and Android's font size. Capacitor's official
// text-zoom plugin bridges the two: getPreferred() reads the phone's setting
// (iOS: the preferred body font size over 17; Android: the font scale), and
// set() applies it to the page (iOS: body { -webkit-text-size-adjust: N% };
// Android: WebSettings.setTextZoom(N)). Both enlarge the TEXT, not the boxes
// around it, so a screen built to exact heights is what breaks first. See
// docs/impeccable-groundwork/large-text.md (PR #77) for what was measured.
//
// CAPPED AT 1.2 for now: the screens were fixed and checked at 120%, and a
// larger setting is still read as 120% until they are checked further. A
// setting SMALLER than the default is read as 100%: the app's smallest text
// is already at the house floor.
//
// Native only. On the web the browser's own zoom does this job, and the plugin
// has no web side. Read at launch and again each time the app comes back to
// the front, because a player changes the setting in Settings and returns.

export const TEXT_ZOOM_CAP = 1.2;

/** The phone's preferred zoom, kept between 1 and the cap, to two places. */
export function clampTextZoom(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return 1;
  return Math.min(TEXT_ZOOM_CAP, Math.max(1, Math.round(n * 100) / 100));
}

/**
 * Mark the page for the two tiers in app.css ("LARGER TEXT: TWO TIERS"): the
 * class tz-on while the size is above 100%, and --tz-title, half the step, for
 * the titles. An element's own -webkit-text-size-adjust REPLACES the body's,
 * so the tiers may only act while the phone's size is on: without the class
 * nothing in them applies, and the page at 100% is the page as it was.
 */
export function markTextZoom(value, root = typeof document !== 'undefined' ? document.documentElement : null) {
  if (!root) return;
  const z = clampTextZoom(value);
  root.classList.toggle('tz-on', z > 1);
  root.style.setProperty('--tz-title', `${Math.round((1 + (z - 1) / 2) * 100)}%`);
}

/**
 * Apply the phone's text size now and on every return to the front.
 * Never throws: a failure leaves the page at 100%, as it was before.
 * The imports are injectable for the unit test.
 */
export async function startTextZoom({
  isNative = false,
  importTextZoom = () => import('@capacitor/text-zoom'),
  importApp = () => import('@capacitor/app'),
} = {}) {
  if (!isNative) return { applied: false };
  try {
    const { TextZoom } = await importTextZoom();
    const apply = async () => {
      try {
        const { value } = await TextZoom.getPreferred();
        await TextZoom.set({ value: clampTextZoom(value) });
        markTextZoom(value);
      } catch { /* leave the page as it is */ }
    };
    await apply();
    try {
      const { App } = await importApp();
      App.addListener('resume', apply);
    } catch { /* no resume listener: the launch value stands */ }
    return { applied: true };
  } catch {
    return { applied: false };
  }
}
