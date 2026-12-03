import React from "react";
import * as Sentry from "@sentry/react";
import { markBadReviewMoment } from "../lib/review.js";

// ─── ERROR BOUNDARY ───────────────────────────────────────────────────────────
// Lives outside App.jsx so main.jsx can ALSO wrap the marketing tree with it —
// before this extraction that rendered under a bare Suspense, so any render
// throw white-screened it with zero Sentry capture.
// Exported so GameRoot can ALSO wrap AuthProvider with it — a render/init throw
// inside useAuth used to escape every boundary (the root boundary rendered
// inside App, a child of the provider) and white-screen the app.
// (medical error-observability, medium.)
//
// ⚠️ ITS WORDS ARE INLINE, IN BOTH LANGUAGES (i18n step 7). main.jsx imports
// this file, so importing the i18n runtime here would put it (and Home's
// English table) in the bundle every marketing page loads. It reads the
// language <html lang> already carries (i18n/index.js keeps it in step); the
// lines are en.js / es.js's eb.* keys, and tests/unit/i18n-step7.test.js holds
// the two copies together.
export const CRASH_COPY = {
  en: { title: "Something went wrong", body: "Even the best teams have bad days. Restart and you’re straight back in.", restart: "Restart" },
  es: { title: "Algo ha ido mal", body: "Hasta los mejores equipos tienen un mal día. Reinicia y vuelves al momento.", restart: "Reiniciar" },
};
// The splash's slow line (main.jsx), inline for the same reason: ld.slow and
// ld.reload, held to the tables by the same test.
export const SLOW_COPY = {
  en: { body: "This is taking longer than usual. It\u00a0may need a better connection.", reload: "Reload" },
  es: { body: "Esto está tardando más de lo normal. Puede que necesite mejor conexión.", reload: "Recargar" },
};
const pickLang = (table) => {
  try { return table[/^es/i.test(document.documentElement.lang || "") ? "es" : "en"]; } catch { return table.en; }
};
const crashCopy = () => pickLang(CRASH_COPY);
// THE STATE CARD, INLINE (design batch 5p, 3 Dec 2026; Alex: "yes, build them").
// The kit's classes live in app.css, which arrives with the game's own chunk;
// this card must draw when that chunk is the thing that failed, and over the
// marketing pages too, so its look is written here: the round well (app.css's
// .mark-well) with lucide's CircleAlert drawn inline (no icon library on this
// bundle), the 24/30 title, the 16 body and one lime pill with no glow. Tokens
// come from tokens.css, which main.jsx loads before anything else.
const S = {
  wrap: { minHeight: "100dvh", boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "center", padding: "calc(24px + env(safe-area-inset-top, 0px)) 24px calc(24px + env(safe-area-inset-bottom, 0px))", background: "var(--bg)", fontFamily: "var(--font)", textAlign: "center" },
  col: { width: "100%", maxWidth: 340, margin: "auto 0", display: "flex", flexDirection: "column", alignItems: "center" },
  well: { width: 52, height: 52, boxSizing: "border-box", borderRadius: "50%", flex: "none", display: "inline-flex", alignItems: "center", justifyContent: "center", background: "var(--s2)", border: "1px solid var(--border2)", color: "var(--t2)" },
  title: { margin: "18px 0 0", font: "800 24px/30px var(--font)", letterSpacing: "-0.02em", color: "#fff", textWrap: "balance" },
  body: { margin: "8px 0 0", font: "400 16px/1.5 var(--font)", color: "var(--t2)", maxWidth: "34ch", textWrap: "pretty" },
  pill: { marginTop: 28, width: "100%", maxWidth: 320, minHeight: 52, boxSizing: "border-box", padding: "0 20px", border: 0, borderRadius: 999, background: "var(--accent)", color: "var(--grn-ink)", font: "800 16px/1.2 var(--font)", cursor: "pointer" },
};
// THE SPLASH'S WAY OUT (bug note 4, 3 Dec 2026). When the game's chunk never
// arrives on the web (hotel or in-flight Wi-Fi), main.jsx's splash shows this
// after 8 s: the kit's slow line and one lime "Reload" pill. It is placed
// under the wordmark and bar without moving them.
export const SplashSlow = () => {
  const copy = pickLang(SLOW_COPY);
  return (
    <div role="status" style={{ position: "absolute", left: 0, right: 0, top: "calc(48% + 56px)", display: "flex", flexDirection: "column", alignItems: "center", padding: "0 24px", textAlign: "center", letterSpacing: "normal" }}>
      <p style={S.body}>{copy.body}</p>
      <button type="button" onClick={() => { try { window.location.reload(); } catch {} }} style={S.pill}>{copy.reload}</button>
    </div>
  );
};
const CircleAlertMark = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="10" /><line x1="12" x2="12" y1="8" y2="12" /><line x1="12" x2="12.01" y1="16" y2="16" />
  </svg>
);
export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, info) {
    // A stale chunk failed and main.jsx is already reloading the page: the
    // error is expected and the fallback would only flash before navigation.
    if (window.__biqReloading) return;
    console.error("[boundary]", error?.message || "Unknown error");
    // ⚠️ A WHITE SCREEN IS THE WORST MOMENT IN THE PRODUCT, and it was the one
    // moment the rating engine did not know about. TabErrorBoundary marked it;
    // THIS boundary — the one that white-screens the whole app with "Something
    // went wrong", and which also wraps the marketing tree and AuthProvider —
    // did not. So a player could crash the app, restart, finish a game and be
    // asked "Enjoying Ball IQ?" inside the suppression window that exists
    // precisely to stop that. Suppresses the ask for 24h.
    try { markBadReviewMoment(); } catch { /* storage unavailable; never block the fallback */ }
    // Native: launchAutoHide is false, so a crash BEFORE the app hides the
    // splash would leave this fallback rendering UNDER an unhideable splash —
    // "Restart" unreachable. Hide it here (idempotent; no-op off-native).
    try {
      if (window.Capacitor?.isNativePlatform?.()) {
        import('@capacitor/splash-screen')
          .then(({ SplashScreen }) => SplashScreen.hide())
          .catch(() => {});
      }
    } catch { /* noop */ }
    // Sprint #75 QQ7: forward to Sentry so launch-day monitoring sees
    // render crashes. Without this, any crash that triggers the fallback
    // UI is invisible — users see "Something went wrong" but ops never
    // knows. info.componentStack pinpoints where in the React tree.
    try {
      Sentry.captureException(error, {
        tags: { boundary: 'app-root' },
        contexts: { react: { componentStack: info?.componentStack } },
      });
    } catch {}
  }
  render() {
    if (this.state.hasError && window.__biqReloading) return null;
    if (this.state.hasError) {
      const copy = crashCopy();
      return (
        <div style={S.wrap}>
          <div style={S.col}>
            <span style={S.well} aria-hidden="true"><CircleAlertMark /></span>
            <h1 style={S.title}>{copy.title}</h1>
            <p style={S.body}>{copy.body}</p>
            <button
              type="button"
              onClick={() => { this.setState({ hasError:false, error:null }); window.location.reload(); }}
              style={S.pill}
            >
              {copy.restart}
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default ErrorBoundary;
