// Privacy policy screen. Extracted from App.jsx on 2026-09-06 (review E16).
import React from "react";
import { APP_NAME } from "../lib/scoring.js";
import { privacyH2, privacyP, privacyLi } from "./privacyStyles.js";
import { isNativeShell } from "../lib/inAppBrowser.js";
import BackArrow from "../components/BackArrow.jsx";
import { useT } from "../i18n/index.js";
import "../i18n/en.js"; // the full English table: not on Home's eager path

// ─── PRIVACY POLICY SCREEN ────────────────────────────────────────────────────
// Full-screen in-app overlay. Content is hardcoded (no network fetch, no
// CORS/asset-path pitfalls, no flash of a blank iframe). Rendered above the
// app when showPrivacy is true.
//
// IMPORTANT — KEEP IN SYNC WITH public/privacy.html. The standalone HTML is
// linked from index.html footer + sitemap.xml so external visitors must see
// the same policy as in-app users. Sprint #83 ZZ7 caught a drift; Sprint #84
// AAA1 re-synced them. Edit both files in the same commit and bump
// "Last updated" in both when the policy materially changes.
// Reopens the analytics banner: public/consent.js forgets the stored answer,
// switches Clarity and PostHog off and asks again (website only).
function changeConsent() {
  try {
    window.__biqConsentReset = true;
    const s = document.createElement("script");
    s.src = "/consent.js";
    document.head.appendChild(s);
  } catch { /* the policy text still says how */ }
}

export const PrivacyScreen = React.memo(function PrivacyScreen({ onClose }) {
  const native = isNativeShell();
  // The header is the Settings row's own words (st.privacy), so the row and
  // the page it opens say the same thing. The policy below stays English.
  const t = useT();
  return (
    <div style={{
      position: "fixed",
      top: 0, right: 0, bottom: 0, left: 0,
      inset: 0,
      background: "var(--bg)",
      color: "var(--text)",
      zIndex: 1000,
      overflowY: "auto",
      WebkitOverflowScrolling: "touch",
      fontFamily: "'Inter',-apple-system,BlinkMacSystemFont,sans-serif",
    }}>
      <div style={{
        position: "sticky", top: 0,
        // Opaque, in the page colour, over its hairline: at 95% the big title
        // scrolled under it showed through as a ghost (round 11, 4 Dec 2026).
        background: "var(--bg)",
        borderBottom: "1px solid var(--border2)",
        // Phase 6a Item 1: safe-area-inset-top so the back button isn't
        // hidden behind the iOS status bar / notch in PWA standalone mode.
        // The outer position:fixed inset:0 ignores safe area by design;
        // the sticky header has to push itself down explicitly.
        padding: "calc(14px + env(safe-area-inset-top, 0px)) 20px 14px",
        display: "flex", alignItems: "center", gap: 12,
        zIndex: 1,
      }}>
        <button
          type="button"
          onClick={onClose}
          className="hit44" aria-label="Close privacy policy"
          style={{
            width: 36, height: 36, borderRadius: 10,
            background: "var(--s2)", border: "1px solid var(--border2)",
            color: "var(--text)", fontSize: 18, lineHeight: 1,
            cursor: "pointer", display: "flex",
            alignItems: "center", justifyContent: "center",
            WebkitTapHighlightColor: "transparent",
            outline: "none",
          }}
        ><BackArrow /></button>
        <div style={{fontSize: 17, fontWeight: 800, letterSpacing: "-0.3px"}}>{t("st.privacy")}</div>
      </div>
      <div style={{maxWidth: 680, margin: "0 auto", padding: "28px 20px 80px", lineHeight: 1.7}}>
        <div className="brand-line"><img src="/icon-192.png" alt="" width="28" height="28" />{APP_NAME}</div>
        {/* Sprint #77 SS5: hard-coded revision date. Previously rendered
            `new Date().toLocaleDateString()` which falsely claimed the
            policy was updated every day the user viewed it. Bump this
            string whenever the policy content materially changes. */}
        <div style={{fontSize: 13, color: "var(--t2)", marginBottom: 28}}>Last updated: 9 December 2026</div>

        <div style={{
          background: "var(--s2)", borderRadius: 16,
          padding: "18px 20px", margin: "12px 0 24px",
          border: "1px solid var(--border2)",
        }}>
          <p style={{fontSize: 15, color: "var(--t2)", margin: 0}}>
            <span style={{color: "var(--accent)", fontWeight: 600}}>The short version:</span>{" "}
            Play as a guest and your progress lives on your device; the only thing we receive is your daily puzzle result, counted anonymously so everyone can see how the day went. Sign in and we store the minimum needed to sync your account across devices: email, username, scores, and game history. We may send a few reminder emails and notifications about Ball IQ, each easy to switch off. The app shows no ads, and counts how often features are used with no identifier of any kind attached. Our website (balliq.app) uses privacy-friendly cookieless analytics, records a few first-party product events, and uses Microsoft Clarity session analytics and PostHog product analytics — which, in Europe, we load only if you say yes. We are not currently showing ads anywhere, and the app itself stays ad-free and cookie-free. We never sell your data.
          </p>
        </div>

        <h2 style={privacyH2}>1. Two ways to play</h2>
        <p style={privacyP}><strong>Guest mode</strong> — open {APP_NAME} without signing in. Your scores, streaks, settings and game history are stored only in your device's local storage. The only things sent to our servers are your result when you finish a daily puzzle, so the “how everyone did” panel works, and, in the number-guessing game on the website, the number you guess and which question it was for, so you can see how you did against other players: from the app a result carries no identifier at all, and on the website both carry the random visitor identifier described in §4. If you clear your browser data or uninstall the app, your progress is gone. If you join a game or a league from an invite link without signing in, we create a temporary guest account with a username so the game works; it is deleted automatically after 30 days without use. If a friend sends you a puzzle and you finish it, your result is sent back so they can see how you did; on the website you can add a first name to it if you choose. It is stored against a random code from that link, not against you, and deleted after seven days.</p>
        <p style={privacyP}><strong>Signed-in mode</strong> — sign in with email, Apple or Google to back up your progress, play online multiplayer and join leagues. We store the minimum needed to deliver those features (detail in §2 below). You can delete your account at any time in Settings: tap Delete account at the bottom. That deletes your account, profile, scores, game history, friends, league memberships, notification settings and email history, and removes your link to anything that stays in our database: your past daily puzzle results remain only as anonymous counts, and any question you reported stays as an anonymous report about that question.</p>

        <h2 style={privacyH2}>2. What we store when you sign in</h2>
        <p style={privacyP}>When you have an account, the following lives on our servers (hosted by Supabase, see §5):</p>
        <ul style={{paddingLeft: 20, marginBottom: 12}}>
          <li style={privacyLi}><strong>Email address and sign-in method</strong> — used for sign-in (password, Apple or Google), account emails such as confirming your address, and a small number of reminder emails about {APP_NAME}: for example a nudge on your second day, or a note if you haven't played for a while. These are about {APP_NAME} only — no newsletters, no offers from anyone else — and every one has a one-tap link to unsubscribe from all {APP_NAME} emails. We keep a log of which reminder emails we sent you so you never get the same one twice.</li>
          <li style={privacyLi}><strong>Username, avatar and scores</strong> — public within {APP_NAME}: other players can see them in friend search, profiles, leaderboards and leagues.</li>
          <li style={privacyLi}><strong>Game results</strong> — Daily 7 scores, Footle history, daily puzzle results, total games played, total XP, best streaks, and the questions you got wrong (for the review screen).</li>
          <li style={privacyLi}><strong>Friendships, leagues and multiplayer</strong> — friend requests sent + accepted, the leagues you join and your points in them, and the rooms and answers of online games you play.</li>
          <li style={privacyLi}><strong>Notifications</strong> — if you allow notifications, the push address for your device or browser, its platform, your time-zone offset and your preferred reminder hour, so reminders arrive at a sensible time. Apple and Google deliver notifications to phones, and your browser's own push service delivers them on the website. You can turn them off at any time in the app or in your device settings.</li>
          <li style={privacyLi}><strong>Question reports</strong> — if you report a question as wrong, the question, the answer you picked and your account ID, so we can fix it.</li>
          <li style={privacyLi}><strong>Onboarded flag</strong> — a single timestamp so we don't replay onboarding on every device.</li>
          <li style={privacyLi}><strong>Where you first found us</strong> — if you create your account on the website, we keep the campaign tag and referring site of your first visit (for example <code>utm_source=instagram</code> or <code>google.com</code>) and the page you landed on, so we can tell which channels bring players. Only the site’s name, never the full address you came from. It is not visible to anyone, including you, and accounts created in the app don’t have it.</li>
        </ul>
        <p style={privacyP}>That's the full list. We do not ask for your real name (a first name you choose to give a friend who sent you a puzzle is the one exception), and we do not collect your location, device fingerprint, or any contact list. We never sell or share this data with third parties for marketing.</p>

        <h2 style={privacyH2}>3. Error monitoring</h2>
        <p style={privacyP}>We use Sentry to catch crashes and bugs. When something goes wrong in the app, Sentry receives a stack trace, the browser version, and a short trail of recent actions ("breadcrumbs") — no question text, no personal data. We strip your email and auth tokens from every event before it leaves your device. We use this only to fix bugs, never for tracking.</p>

        <h2 style={privacyH2}>4. Analytics &amp; ads</h2>
        <p style={privacyP}>The {APP_NAME} <strong>app</strong> uses no third-party analytics tools, tracking pixels, or advertising SDKs. It shows no ads and works with no ad networks. This is enforced in code: the ad and analytics scripts are blocked from ever loading inside the app.</p>
        <p style={privacyP}>The app does count, anonymously, <strong>how often its features are used</strong> — for example “a daily puzzle was finished” — so we can tell which parts are worth improving. These counts carry <strong>no identifier of any kind</strong>: no device id, no advertising id, and not your account either. Nothing links one count to another, so they cannot be assembled into a picture of you, and we have no way to look up what any individual person did. This is enforced on our server rather than only in the app, so it holds even for an older version still installed on a device. Once a day at most the app also says which week it was first opened and roughly how many days ago (for example “week 45, 2 to 3 days”), and whether you are in a mates’ league, so we can tell whether people come back. The first-opened date stays on your device; only the week leaves it. On Android, if the app was installed from a link that carries a campaign tag (for example a link a creator shared), it reports that tag once, the first time it opens, so we can tell which links bring players and credit the creator; nothing else goes with it, and an install without such a tag sends nothing.</p>
        <p style={privacyP}>Our <strong>website (balliq.app)</strong> uses Vercel Web Analytics — a privacy-friendly, cookieless analytics service — to understand aggregate traffic, such as how many people visit a page. It sets no cookies, does not track you across other websites, and does not identify you personally.</p>
        <p style={privacyP}>Our <strong>website</strong> also records a small number of <strong>first-party product events</strong> of our own — for example “a quiz was started” or “the app link was tapped” — so we can tell which parts of the site are working. Each event stores only its name, the surface it happened on, the campaign tag of the link that brought you there if it had one (for example <code>utm_source=instagram</code>), and a <strong>random identifier we generate on your device</strong> (stored in your browser as <code>biq_vid</code>) so a single visit hangs together. That identifier is a random value, not derived from anything about you or your device: it is not a fingerprint and it is not shared with anyone. If you are signed in on the website, these events are also linked to your account ID (never your email); deleting your account removes that link. Clearing this site’s data removes it. No question text and no personal data is recorded. This runs on the website only.</p>
        <p style={privacyP}>Our <strong>website (balliq.app)</strong> also uses <strong>Microsoft Clarity</strong> to understand how visitors use the site. Clarity records anonymised interaction signals — clicks, scrolls, mouse movement — and session replays with typed text masked, which we use to find and fix confusing parts of the site. It may set cookies or similar identifiers. This runs on the website only, never inside the app — and for visitors in Europe it does not run there either unless they allow it, which we ask once on the first visit. See Microsoft's privacy statement at <a href="https://privacy.microsoft.com/privacystatement" style={{color:"var(--accent)",textDecoration:"none"}} target="_blank" rel="noopener noreferrer">privacy.microsoft.com</a>.</p>
        <p style={privacyP}>Our <strong>website (balliq.app)</strong> also uses <strong>PostHog</strong> product analytics (EU cloud, Frankfurt) to measure which games people play, where they stop, and whether they come back, and to compare versions of a page. It records page views, clicks and the same product events described above, with IP addresses anonymised; it does <strong>not</strong> record session replays. If you are signed in, events are linked to your account ID (never your email or username). PostHog stores an identifier in your browser. It follows exactly the same rules as Clarity: website only, never in the app, and in Europe only if you choose “Allow”. See PostHog’s privacy policy at <a href="https://posthog.com/privacy" style={{color:"var(--accent)",textDecoration:"none"}} target="_blank" rel="noopener noreferrer">posthog.com/privacy</a>.</p>
        <p style={privacyP}><strong>Changing your mind.</strong> On the website you can change your analytics choice at any time. We ask you again straight away; if you decline, Clarity and PostHog stop and their identifiers are removed from this browser.</p>
        {!native && (
          <p style={privacyP}>
            <button type="button" onClick={changeConsent}
              style={{ font: "inherit", fontSize: 15, fontWeight: 700, minHeight: 44, padding: "0 18px", borderRadius: 10, border: "1px solid var(--border2)", background: "var(--s2)", color: "var(--text)", cursor: "pointer" }}>
              Change my analytics choice
            </button>
          </p>
        )}
        <p style={privacyP}>We <strong>do not currently display ads</strong> anywhere — not on the website and not in the app. If that changes we will update this page first. The paragraph below describes how <strong>Google AdSense</strong> would work on the <strong>website only</strong> if we enable it. To serve and measure ads, Google and its partners may set and read cookies or similar identifiers in your browser, and — where you agree — use them to show more relevant ads. This applies to the website only; the app remains ad-free and sets no advertising cookies. We are not currently serving ads, so no advertising cookies are set. Visitors in Europe, the UK and Switzerland are asked once, on their first visit to the website, before Microsoft Clarity or PostHog loads — that prompt covers those two only, since no ads run. If we ever enable ads we will extend that prompt to cover them and ask again first. You can review how Google uses data from sites that use its services at <span style={{color:"var(--accent)"}}>policies.google.com/technologies/partner-sites</span>, and manage ad personalisation at <span style={{color:"var(--accent)"}}>adssettings.google.com</span>.</p>

        <h2 style={privacyH2}>5. Third-party services we use</h2>
        <ul style={{paddingLeft: 20, marginBottom: 12}}>
          <li style={privacyLi}><strong>Supabase (database, auth, storage):</strong> When you sign in, your email, username, profile data, game results and avatar image are stored on Supabase servers (EU region). Supabase is our data processor.</li>
          <li style={privacyLi}><strong>Sentry (error monitoring):</strong> Crash reports are sent to Sentry with email and tokens scrubbed before transmission.</li>
          <li style={privacyLi}><strong>Vercel (hosting + website analytics):</strong> Serves {APP_NAME} over HTTPS and may log standard request data (IP, timestamp, URL) for operational purposes. On our website (balliq.app) we also use Vercel Web Analytics for aggregate, cookieless usage metrics — no cookies, no cross-site tracking, no personal identification.</li>
          <li style={privacyLi}><strong>Google AdSense (not currently enabled):</strong> We do not serve ads today. If the website later displays ads through Google AdSense, Google and its ad partners may set cookies or similar identifiers to serve, measure, and (with consent) personalise ads. This runs on the website only — never in the app. See policies.google.com/technologies/ads.</li>
          <li style={privacyLi}><strong>PostHog (website product analytics):</strong> Measures page views, clicks and product events on balliq.app (EU cloud, IPs anonymised, no session replays) to help us improve the site and test changes. Stores an identifier in your browser. Website only — never in the app, and in Europe only with your consent. See <a href="https://posthog.com/privacy" style={{color:"var(--accent)",textDecoration:"none"}} target="_blank" rel="noopener noreferrer">posthog.com/privacy</a>.</li>
          <li style={privacyLi}><strong>Resend (email delivery):</strong> Sends our reminder emails. It receives your email address and the message. Resend is our data processor.</li>
          <li style={privacyLi}><strong>Apple and Google (sign-in and notifications):</strong> If you sign in with Apple or Google, they confirm your identity to us. If you allow notifications, Apple's and Google's push services deliver them to your device.</li>
          <li style={privacyLi}><strong>Google Fonts:</strong> We load the Inter and JetBrains Mono fonts from fonts.googleapis.com. Google may log your IP address when fonts are fetched.</li>
          <li style={privacyLi}><strong>Cropper.js (CDN):</strong> When you upload a profile picture, we load an image-cropping library from cdnjs.cloudflare.com. The CDN provider may log your IP address.</li>
        </ul>

        <h2 style={privacyH2}>6. How long we keep data, and where</h2>
        <p style={privacyP}>Account data is kept until you delete your account. Website product events are deleted automatically after 180 days, and unused guest accounts after 30 days. Our database (Supabase), error monitoring (Sentry) and product analytics (PostHog) are hosted in the EU. Some services we use are US companies (Vercel, Microsoft, Resend); where data leaves the EEA, it is covered by the safeguards those companies provide, such as the EU-US Data Privacy Framework or standard contractual clauses.</p>

        <h2 style={privacyH2}>7. Children's Privacy</h2>
        <p style={privacyP}>{APP_NAME} is not directed at children under 13. Guest mode requires no account or personal data. To create an account you must confirm that you are 13 or older; please don't create one if you are younger. The app's content is suitable for all ages.</p>

        <h2 style={privacyH2}>8. Changes to This Policy</h2>
        <p style={privacyP}>If we make changes to this privacy policy, we will update the date at the top of this page. Continued use of the app after any changes constitutes acceptance of the new policy.</p>

        <h2 style={privacyH2}>9. Contact</h2>
        <p style={privacyP}>If you have any questions about this privacy policy, please contact us at: <a href="mailto:privacy@balliq.app" style={{color:"var(--accent)",textDecoration:"none"}}>privacy@balliq.app</a></p>

        <p style={{marginTop: 48, fontSize: 13, color: "var(--t2)"}}>© 2026 {APP_NAME}. All rights reserved.</p>
      </div>
    </div>
  );
});

