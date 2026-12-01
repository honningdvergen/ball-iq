/* Ball IQ — analytics consent banner.
 *
 * Loaded LAZILY, and only by visitors who actually have a decision to make:
 * the inline gate in index.html (and in the SEO generator's head()) works out
 * the region and reads the stored choice, and only then injects this file.
 * Visitors outside Europe, and anyone who has already chosen, never fetch it.
 * That is why this is a separate file rather than more inline script — the
 * banner is ~4KB of markup and CSS that most page loads must not pay for.
 *
 * What it gates: Microsoft Clarity (project xqwevk9brq), which records session
 * replays, and PostHog product analytics (public/ph.js, no replay). Nothing else on the site sets a non-essential cookie — AdSense is
 * commented out, and funnel_events is first-party and consent-exempt, so
 * declining costs replays and heatmaps but leaves every number intact.
 *
 * ⚠️ ACCEPT AND DECLINE ARE DELIBERATELY EQUAL IN WEIGHT. Same size, same
 * shape, same tap target, adjacent. Under EDPB guidance a "reject" that is
 * harder to find or visually quieter than "accept" invalidates the consent it
 * collects — so a prettier green Allow beside a grey text-link Decline would
 * be worse than no banner at all, because it would look compliant while not
 * being so. If someone later asks for the Allow button to stand out, that is
 * the conversation to have BEFORE changing it.
 *
 * The whole thing is deliberately dependency-free and framework-free: it runs
 * identically on the React app and on the static club pages, which share no
 * JavaScript otherwise. Built with DOM calls rather than innerHTML — every
 * string here is a literal, but the app is a public repo and "no innerHTML
 * anywhere" is a cheaper rule to keep than one with an exception in it.
 */
(function () {
  'use strict';

  var KEY = 'biq_consent_analytics';
  var CLARITY_TAG = 'https://www.clarity.ms/tag/xqwevk9brq';

  /* CHANGE MY CHOICE (30 Oct 2026). Withdrawing consent must be as easy as
   * giving it, and until now the only way was "clear this site's data". The
   * privacy page's button sets window.__biqConsentReset and injects this file
   * again: forget the stored answer, switch off Clarity and PostHog on this
   * page, delete their identifiers from this browser, and ask again at once.
   * It lives here, not in a file of its own, because the service worker
   * already serves this file network-only (see public/sw.js). */
  if (window.__biqConsentReset) {
    window.__biqConsentReset = false;
    try { localStorage.removeItem(KEY); } catch (e) {}
    try { if (window.posthog && typeof window.posthog.opt_out_capturing === 'function') window.posthog.opt_out_capturing(); } catch (e) {}
    try { if (typeof window.clarity === 'function') window.clarity('consent', false); } catch (e) {}
    try {
      var host = location.hostname.replace(/^www\./, '');
      document.cookie.split(';').forEach(function (c) {
        var n = c.split('=')[0].trim();
        if (/^(_clck|_clsk|CLID|ph_)/.test(n)) {
          document.cookie = n + '=; Max-Age=0; path=/';
          document.cookie = n + '=; Max-Age=0; path=/; domain=.' + host;
        }
      });
    } catch (e) {}
    try {
      for (var i = localStorage.length - 1; i >= 0; i--) {
        var k = localStorage.key(i);
        if (k && /^(ph_|_cl)/.test(k)) localStorage.removeItem(k);
      }
    } catch (e) {}
    window.__biqConsentDefer = false;
    var old = document.getElementById('biq-consent');
    if (old && old.parentNode) old.parentNode.removeChild(old);
  }

  if (document.getElementById('biq-consent')) return;

  function remember(value) {
    try { localStorage.setItem(KEY, value); } catch (e) { /* private mode: honour for this page load only */ }
  }

  function loadClarity() {
    // PostHog (public/ph.js) is covered by the same Allow; it guards itself
    // against loading twice.
    if (!document.querySelector('script[src="/ph.js"]')) {
      var p = document.createElement('script');
      p.async = true;
      p.src = '/ph.js';
      document.head.appendChild(p);
    }
    if (document.querySelector('script[src="' + CLARITY_TAG + '"]')) return;
    window.clarity = window.clarity || function () {
      (window.clarity.q = window.clarity.q || []).push(arguments);
    };
    var s = document.createElement('script');
    s.async = true;
    s.src = CLARITY_TAG;
    document.head.appendChild(s);
  }

  // The banner is position:fixed, so without this it sits ON TOP of whatever
  // is at the bottom of the page. On the club pages that is the playable
  // taster's answer options — the single surface measured to convert best —
  // and burying C and D behind a consent bar would trade a conversion for a
  // compliance control we can have both of. Reserve real space instead, and
  // give it back on dismiss.
  var prevPad = null;
  function reserveSpace(el) {
    try {
      if (prevPad === null) prevPad = document.body.style.paddingBottom || '';
      document.body.style.paddingBottom = el.offsetHeight + 'px';
      // ⚠️ Body padding is NOT enough, and this is why ENTER was unreachable.
      // A screen sized `min-height: calc(100dvh - 100px)` does not shrink when
      // the body gains padding — it keeps its full dvh height and the padding
      // simply pushes it into scroll. So on Footle the 172px bar sat straight
      // over the ENTER key: on an iPhone 17 Pro Max the key was not merely
      // intercepted, it was off-screen entirely, with a completed six-letter
      // guess on the board and no way to submit it. Publishing the height as a
      // custom property lets dvh-sized layouts subtract it for real.
      document.documentElement.style.setProperty('--biq-consent-h', el.offsetHeight + 'px');
    } catch (e) { /* layout is a nicety; the banner still works without it */ }
  }
  function releaseSpace() {
    try { if (prevPad !== null) document.body.style.paddingBottom = prevPad; } catch (e) {}
    // Must be removed, not set to 0px: the fallback in var(--biq-consent-h, 0px)
    // is what every consumer relies on once the bar is gone.
    try { document.documentElement.style.removeProperty('--biq-consent-h'); } catch (e) {}
  }

  function dismiss(el) {
    el.setAttribute('data-leaving', '1');
    releaseSpace();
    // Match the CSS transition, then remove. A plain remove() would skip the
    // fade; a transitionend listener would never fire under reduced motion.
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 220);
  }

  var SITE = ':is(body:not(:has(> #root)),body:has(> #root > .fd)) > #biq-consent';
  var css = [
    '#biq-consent{position:fixed;left:0;right:0;bottom:0;z-index:2147483000;',
    'display:flex;flex-wrap:wrap;align-items:center;gap:14px;',
    'padding:16px 20px calc(16px + env(safe-area-inset-bottom,0px));',
    'background:#141414;border-top:1px solid #2A2A2A;',
    'box-shadow:0 -8px 32px rgba(0,0,0,0.45);',
    'font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;',
    'color:#E8E8E8;transform:translateY(0);opacity:1;',
    'transition:transform .2s ease,opacity .2s ease}',
    '#biq-consent[data-leaving]{transform:translateY(100%);opacity:0}',
    '#biq-consent .biq-c-txt{flex:1 1 340px;font-size:13px;line-height:1.55;margin:0}',
    '#biq-consent .biq-c-txt a{color:#58CC02;text-decoration:underline}',
    '#biq-consent .biq-c-btns{display:flex;gap:10px;flex:0 0 auto}',
    /* Equal weight, and a 44px min height so both clear the tap-target floor. */
    '#biq-consent button{font:inherit;font-size:13px;font-weight:600;',
    /* A slow tap must never SELECT the label instead of pressing the button. */
    '-webkit-user-select:none;user-select:none;',
    'min-height:44px;padding:0 20px;border-radius:10px;cursor:pointer;',
    'border:1px solid #3A3A3A;background:#1F1F1F;color:#E8E8E8;',
    'transition:background .15s ease,border-color .15s ease}',
    '#biq-consent button:hover{background:#2A2A2A;border-color:#4A4A4A}',
    '#biq-consent button:focus-visible{outline:2px solid #58CC02;outline-offset:2px}',
    /* ⚠️ COMPACT ON PHONES (Alex, 2026-10-02). At 393px the bar was 172px — a
       quarter of Instagram's ~700px webview — and since 09-23 it arrives at the
       END of a Footle game, i.e. over the result and the Share button. Only
       the air goes: padding 16/20 -> 10/16, gap 14 -> 8, text 13/1.55 ->
       12.5/1.4. The WORDING is untouched (it is the disclosure) and so are the
       buttons: still equal weight, still 44px tall, Decline still first. */
    '@media (max-width:520px){#biq-consent{gap:8px;',
    'padding:10px 16px calc(10px + env(safe-area-inset-bottom,0px))}',
    '#biq-consent .biq-c-txt{flex-basis:100%;font-size:12.5px;line-height:1.4}',
    '#biq-consent .biq-c-btns{flex:1 1 100%}',
    '#biq-consent button{flex:1}}',
    /* THE WEBSITE'S OWN LOOK: the static pages (no #root) and the front door
       (#root > .fd). The app's own screens keep the bar above exactly as it is.
       Tokens by value: this bar also runs on pages that define none of them
       (card 13151C, card2 1B1E27, bd 242730, tx F0F1F5 in src/design/tokens.js). */
    SITE + '{background:#13151C;border-top-color:#242730;color:#F0F1F5}',
    SITE + ' button{background:#1B1E27;color:#F0F1F5}',
    SITE + ' button:hover{background:#242730}',
    SITE + ' .biq-c-txt a{white-space:nowrap}',
    /* On a computer the words and buttons keep to the pages' 1200px frame. */
    '@media (min-width:1021px){' + SITE + '{padding-left:max(clamp(20px,4vw,44px),calc((100% - 1200px)/2 + 44px));',
    'padding-right:max(clamp(20px,4vw,44px),calc((100% - 1200px)/2 + 44px))}}',
    '@media (prefers-reduced-motion:reduce){#biq-consent{transition:none}}',
  ].join('');

  /* Spanish in the app. The app sets <html lang> once its language is
     picked; before that (this file can run before React) the same rule as the
     pre-boot shell in index.html decides: an explicit biq_lang, else the device
     language while Spanish is live (biq_i18n_live). The static pages have no
     #root: the English ones get English, the translated ones their own
     language (below). The wording is the disclosure: a change to one language
     is a change to all of them. */
  var COPY = {
    en: {
      aria: 'Analytics consent',
      text: 'We’d like to use Microsoft Clarity and PostHog to see how people ' +
        'move through Ball IQ, so we can fix what’s confusing. Clarity records ' +
        'anonymous session replays. No ads, and nothing is sold. ',
      policy: 'Privacy policy',
      decline: 'Decline',
      allow: 'Allow'
    },
    es: {
      aria: 'Consentimiento de analítica',
      text: 'Nos gustaría usar Microsoft Clarity y PostHog para ver cómo se ' +
        'mueve la gente por Ball IQ y así arreglar lo que confunde. Clarity graba ' +
        'repeticiones anónimas de las sesiones. Sin anuncios, y no vendemos nada. ',
      policy: 'Política de privacidad',
      decline: 'Rechazar',
      allow: 'Permitir'
    },
    /* THE TRANSLATED QUIZ PAGES (15 Nov 2026). /it/, /de/, /fr/, /nl/, /pt/,
       /tr/ and /id/ carry <html lang>, and a third of all Google clicks land
       on two Italian pages (Juventus, Milan): each got this bar in English
       across the bottom third of an otherwise Italian page. Same disclosure,
       same order, Decline first and equal in weight, in the page's language.
       Portuguese is Brazilian, as those pages are. The policy itself is in
       English; the link says what it is. */
    it: {
      aria: 'Consenso per le statistiche',
      text: 'Vorremmo usare Microsoft Clarity e PostHog per capire come le persone ' +
        'si muovono su Ball IQ, così da sistemare ciò che confonde. Clarity registra ' +
        'replay anonimi delle sessioni. Niente pubblicità, e non vendiamo nulla. ',
      policy: 'Informativa sulla privacy',
      decline: 'Rifiuta',
      allow: 'Consenti'
    },
    de: {
      aria: 'Einwilligung zur Analyse',
      text: 'Wir würden gern Microsoft Clarity und PostHog einsetzen, um zu sehen, wie ' +
        'sich Menschen durch Ball IQ bewegen, und so zu verbessern, was verwirrt. Clarity ' +
        'zeichnet anonyme Sitzungswiedergaben auf. Keine Werbung, und nichts wird verkauft. ',
      policy: 'Datenschutzerklärung',
      decline: 'Ablehnen',
      allow: 'Erlauben'
    },
    fr: {
      aria: 'Consentement aux statistiques',
      text: 'Nous aimerions utiliser Microsoft Clarity et PostHog pour voir comment les ' +
        'gens naviguent sur Ball IQ, afin de corriger ce qui prête à confusion. Clarity ' +
        'enregistre des rediffusions de session anonymes. Pas de publicité, et rien n’est vendu. ',
      policy: 'Politique de confidentialité',
      decline: 'Refuser',
      allow: 'Autoriser'
    },
    nl: {
      aria: 'Toestemming voor statistieken',
      text: 'We willen graag Microsoft Clarity en PostHog gebruiken om te zien hoe mensen ' +
        'door Ball IQ bewegen, zodat we kunnen verbeteren wat verwarrend is. Clarity maakt ' +
        'anonieme sessieopnames. Geen advertenties, en er wordt niets verkocht. ',
      policy: 'Privacybeleid',
      decline: 'Weigeren',
      allow: 'Toestaan'
    },
    pt: {
      aria: 'Consentimento de análise',
      text: 'Gostaríamos de usar o Microsoft Clarity e o PostHog para ver como as pessoas ' +
        'navegam no Ball IQ e assim corrigir o que confunde. O Clarity grava repetições ' +
        'anônimas das sessões. Sem anúncios, e nada é vendido. ',
      policy: 'Política de privacidade',
      decline: 'Recusar',
      allow: 'Permitir'
    },
    tr: {
      aria: 'Analiz izni',
      text: 'İnsanların Ball IQ’da nasıl gezindiğini görmek ve kafa karıştıran yerleri ' +
        'düzeltmek için Microsoft Clarity ve PostHog kullanmak istiyoruz. Clarity anonim ' +
        'oturum kayıtları tutar. Reklam yok, hiçbir şey satılmaz. ',
      policy: 'Gizlilik politikası',
      decline: 'Reddet',
      allow: 'İzin ver'
    },
    id: {
      aria: 'Persetujuan analitik',
      text: 'Kami ingin menggunakan Microsoft Clarity dan PostHog untuk melihat bagaimana ' +
        'orang menjelajahi Ball IQ, agar kami bisa memperbaiki bagian yang membingungkan. ' +
        'Clarity merekam tayangan ulang sesi secara anonim. Tanpa iklan, dan tidak ada yang dijual. ',
      policy: 'Kebijakan privasi',
      decline: 'Tolak',
      allow: 'Izinkan'
    }
  };
  function pickLang() {
    var h = '';
    try { h = document.documentElement.getAttribute('lang') || ''; } catch (e) {}
    if (/^es/i.test(h)) return 'es';
    // A translated static page says its language itself (<html lang="it">).
    var two = h.slice(0, 2).toLowerCase();
    if (two !== 'en' && Object.prototype.hasOwnProperty.call(COPY, two)) return two;
    var root = document.getElementById('root');
    // Once the app has painted, <html lang> is its answer.
    if (!root || root.firstChild) return 'en';
    try {
      var L = localStorage.getItem('biq_lang');
      if (L === 'es' || (L !== 'en' && localStorage.getItem('biq_i18n_live') === '1' && /^es/i.test(navigator.language || ''))) return 'es';
    } catch (e) {}
    return 'en';
  }

  var style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  var bar = document.createElement('div');
  bar.id = 'biq-consent';
  // Not role="dialog": it does not trap focus and the page stays fully usable
  // behind it. A region with a label is the honest description.
  bar.setAttribute('role', 'region');

  var text = document.createElement('p');
  text.className = 'biq-c-txt';
  var textNode = document.createTextNode('');
  text.appendChild(textNode);
  var policy = document.createElement('a');
  policy.href = '/privacy';
  policy.target = '_blank';
  policy.rel = 'noopener';
  text.appendChild(policy);

  var btns = document.createElement('div');
  btns.className = 'biq-c-btns';

  var decline = document.createElement('button');
  decline.type = 'button';
  decline.addEventListener('click', function () {
    remember('denied');
    dismiss(bar);
  });

  var accept = document.createElement('button');
  accept.type = 'button';
  accept.addEventListener('click', function () {
    remember('granted');
    loadClarity();
    dismiss(bar);
  });

  // Decline first in the DOM, so it is also first in the tab order.
  btns.appendChild(decline);
  btns.appendChild(accept);
  bar.appendChild(text);
  bar.appendChild(btns);

  var shownLang = null;
  function applyCopy() {
    var l = pickLang();
    if (l === shownLang) return;
    shownLang = l;
    var c = COPY[l];
    bar.setAttribute('aria-label', c.aria);
    textNode.nodeValue = c.text;
    policy.textContent = c.policy;
    decline.textContent = c.decline;
    accept.textContent = c.allow;
  }
  applyCopy();

  /* Stay out of the way of the onboarding overlay.
   *
   * `.onboard-wrap` is a full-screen fixed layer (z-index 500) that first-time
   * visitors land on, and it is the highest-stakes screen in the product —
   * activation was measured at 15%, so anything competing for attention there
   * is expensive. A consent bar across its lower third is exactly that.
   *
   * Hiding costs us NOTHING in compliance, which is the point: the duty is to
   * ask before tracking, not to ask immediately, and Clarity has already been
   * withheld by the inline gate. During onboarding we collect nothing and owe
   * nothing; we ask once the user is through.
   *
   * ⚠️ This is a SYNC, not a one-shot check, and that is the whole design.
   * The first version checked once at startup and always lost the race: this
   * script is deferred and therefore runs BEFORE React has painted, so it saw
   * an empty page, concluded there was no onboarding, and mounted anyway. An
   * observer that simply mirrors "is the overlay up right now?" is immune to
   * the ordering — it is correct whether the overlay arrives before us, after
   * us, or twice.
   *
   * If onboarding never finishes we never ask and never track: the failure
   * mode points the safe way, so there is deliberately no timeout fallback. */
  /* …and of the sign-in sheet. The once-ever 'save' prompt opens on the way
   * out of a first results screen, full-height, with "Continue as guest" at
   * its foot — exactly where this bar sits. Seen on prod 2026-09-03 at
   * 1440×900: a first-time EU visitor had the guest button behind the consent
   * bar, because both fire on visit one. Same rule as onboarding: we collect
   * nothing while a sheet is up, so we ask once it is down. `.biql` is the
   * Login component's root (overlay and full-screen alike). */
  /* …and of ANY open dialog. The share-name sheet after a Daily 7 (2026-09-06,
   * seen in the e2e run against the dev origin, where the pre-declined consent
   * state does not apply): "Share without a name" sat behind this bar for a
   * first-visit EU player. Every bottom sheet in the app carries role="dialog"
   * (the a11y-structure test enforces the hook that goes with it), so the
   * role is the one honest signal — no per-sheet class list to keep in step. */
  function onboardingUp() {
    /* ⚠️ THE PRE-BOOT SHELL TOO. #preboot-onboard is the static copy of the
       onboarding first frame in index.html — position:fixed, inset:0,
       z-index:499 — and it is what a fresh install looks at for the whole
       cold-start window before React mounts. It carries none of the selectors
       below, so this returned false, the bar mounted at z-index 2147483000 and
       covered BOTH of the shell's bottom-pinned buttons ("Skip" and "Start
       playing"). ~87% of this site's traffic is EEA/UK, i.e. exactly the
       visitors who get a consent bar, so a first-time European launch could
       see nothing pressable until React swapped the shell out.
       It is matched by ID and CHECKED FOR VISIBILITY, not added to the selector
       list: the shell lives in the DOM from first paint with display:none, so a
       bare selector match would report onboarding as permanently up and
       suppress the bar for everyone, forever. */
    /* ⚠️ NOT offsetParent — it is null for a position:fixed element, which the
       shell is, so that test can never be true. Computed display is the one
       that answers the question actually being asked. */
    var pre = document.getElementById('preboot-onboard');
    if (pre) {
      var d = '';
      try { d = (window.getComputedStyle(pre) || {}).display; } catch (e) { d = pre.style.display; }
      if (d && d !== 'none') return true;
    }
    return !!document.querySelector('.onboard-wrap, .biql, [role="dialog"], [aria-modal="true"]');
  }

  var syncQueued = false;
  function syncVisibility() {
    syncQueued = false;
    if (!bar.parentNode) return;
    if (onboardingUp()) {
      bar.style.display = 'none';
      releaseSpace();
    } else if (bar.style.display === 'none') {
      bar.style.display = '';
      reserveSpace(bar);
    }
  }
  function queueSync() {
    if (syncQueued) return;
    syncQueued = true;
    // Coalesce: React renders fire this observer in bursts.
    (window.requestAnimationFrame || setTimeout)(syncVisibility, 0);
  }

  /* THE BAR NEVER LANDS ON THE SHARE BUTTON (12 Nov 2026). After a finished
   * daily the bar rose straight over the finish panel's share group: at
   * 375x812 the button sat at y 681 to 727 and the bar's top edge at 669, so a
   * first-time visitor saw the streak row and then the bar (WebKit run, shot
   * firstvisit-with-consent-webkit.png). The nine-second delay in
   * FootballWordle.jsx gave the result some time alone; it did not stop the
   * bar covering the one button we want pressed. reserveSpace has already
   * padded the page by the bar's height, so there is room: if the share group
   * is on screen and would be under the bar, the page moves up just far
   * enough to put it above the bar. Nothing moves when the group is not on
   * screen, and a page with no finish panel is untouched. */
  function keepShareClear() {
    try {
      if (bar.style.display === 'none') return;
      var groups = document.querySelectorAll('.dd .dd-share-alts, .dd .dd-share');
      var vh = window.innerHeight || 0;
      var barTop = bar.getBoundingClientRect().top;
      var still = false;
      try { still = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
      for (var i = 0; i < groups.length; i++) {
        var el = groups[i];
        var r = el.getBoundingClientRect();
        // Two panels mount per result (phone and desktop); the hidden one has no box.
        if (!r.width || !r.height) continue;
        if (r.top >= vh || r.bottom <= 0) continue;   // not on screen: leave the page alone
        if (r.bottom <= barTop - 12) continue;        // already clear of the bar
        var prev = el.style.scrollMarginBottom;
        el.style.scrollMarginBottom = (bar.offsetHeight + 12) + 'px';
        el.scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' });
        el.style.scrollMarginBottom = prev;
      }
    } catch (e) { /* a nicety: the bar still asks without it */ }
  }

  function mount() {
    // Again at mount: a deferred banner arrives long after the app picked its language.
    applyCopy();
    document.body.appendChild(bar);
    // After append, so offsetHeight is the real wrapped height — it differs
    // between one and two lines of text, and between phone and desktop.
    reserveSpace(bar);
    keepShareClear();
    if (window.ResizeObserver) {
      try { new ResizeObserver(function () { reserveSpace(bar); }).observe(bar); } catch (e) {}
    }
    // Hide immediately if onboarding is already up, then keep mirroring it.
    syncVisibility();
    if (window.MutationObserver) {
      try {
        /* attributes:true because #preboot-onboard is REVEALED by setting
           style.display, not by being inserted — a childList-only observer
           never sees the moment it appears. */
        new MutationObserver(queueSync)
          .observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class'] });
      } catch (e) { /* worst case the banner shows during onboarding */ }
      // A player who switches language in Ajustes, or an app that boots after
      // the bar is up, re-words it in place.
      try {
        new MutationObserver(applyCopy)
          .observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
      } catch (e) {}
    }
  }
  function start() {
    if (document.body) mount();
    else document.addEventListener('DOMContentLoaded', mount);
  }
  // Deep-linked players (index.html sets the flag for ?club=/?quiz=/?c= and
  // /c/ /join/ arrivals) land straight in a TIMED question, and the banner was
  // eating their first one — it covered option D while the clock ran. Clarity
  // is off until consent either way, so waiting for the app's first natural
  // pause (results screen, or bailing home) collects the same consent without
  // spending the visitor's first question on it.
  //
  // ⚠️ THE GENERATED STATIC PAGES SET THE FLAG TOO — always, since
  // 2026-09-02. This comment claimed the opposite for five days, and that
  // claim is what sent tests/e2e/consent-banner.spec.js looking for a banner
  // on load at /quiz/arsenal/, where there has never been one. Their taster is
  // untimed, but the bar still covered its answer options, which is reason
  // enough on the arrival that converts best.
  // ⚠️ A DEFERRED BANNER NEEDS A TRIGGER THAT ACTUALLY FIRES.
  // biq:consent-moment is dispatched only by the /play app (App.jsx). The
  // marketing homepage now defers too, and it never dispatches that event — so
  // waiting on it alone would mean the banner never appears, no consent is ever
  // asked, and Clarity never runs anywhere on the marketing site. That fails
  // safe for privacy and silently kills the analytics we deferred it for.
  //
  // So: whichever comes first — the app's natural pause, or the visitor's first
  // real interaction. Scroll/pointer/key all count, because any of them means
  // they have engaged and are no longer staring at the first screen we were
  // protecting. { once: true } on each, and start() is idempotent via the
  // started latch below.
  //
  // ⚠️ DO NOT TRIGGER ON TAP. The first draft of this armed pointerdown, which
  // would have fired the banner the instant someone answered the hero taster —
  // popping it up over the NEXT question and recreating, one interaction later,
  // exactly the bug the deferral exists to fix. The taster is the thing being
  // protected; touching it must not summon the bar.
  //
  // Triggers, whichever lands first:
  //   • the app's own natural pause (results screen / back to home)
  //   • a scroll past roughly one full viewport — they have left the hero, so
  //     the fold we were protecting is behind them
  //   • a 60s dwell backstop, so a reader who never scrolls is still asked
  //     rather than silently never counted
  function armDeferredFallback() {
    var started = false;
    var timer = null;
    /* ⚠️ THE PROXY BROKE ON NARROW PHONES, AND BROKE THE RULE ABOVE.
       This fired at scrollY > 0.9 * innerHeight as a stand-in for "they have
       left the hero". On a 320-wide phone the hero reflows to 1344px — the
       quiz widget lives INSIDE it — so 0.9 of a 568px viewport is 511.2px,
       which lands the reader in the middle of question one rather than past
       anything. And the widget's own reveal scroll after an answer settles at
       512px: eight tenths of a pixel over the line. So answering the first
       question summoned the bar, which is exactly what the DO NOT TRIGGER ON
       TAP note above forbids, reached one step removed — the tap scrolls, and
       the scroll fires. The bar then covered the Next button completely and it
       could not be tapped. Verified in real WebKit at 320x568, 3 of 3 runs.
       So test the condition itself rather than a proxy for it: has the block we
       are protecting actually gone past? .bq is the quiz widget (the taster);
       .hero is the block it sits in on pages without one. */
    var onScroll = function () {
      var el = null;
      try { el = document.querySelector('.bq') || document.querySelector('.hero'); } catch (e) { el = null; }
      if (el) {
        var r = null;
        try { r = el.getBoundingClientRect(); } catch (e) { r = null; }
        /* Bottom above the viewport top = genuinely scrolled past it. */
        if (r && r.bottom <= 0) go();
        return;
      }
      /* No protected block on this page — the original one-viewport rule is a
         fair proxy there, and the 60s dwell backstop still covers a reader who
         never scrolls at all. */
      if ((window.scrollY || 0) > (window.innerHeight || 600) * 0.9) go();
    };
    var go = function () {
      if (started) return;
      started = true;
      try { if (timer) clearTimeout(timer); } catch (e) {}
      try { window.removeEventListener('scroll', onScroll); } catch (e) {}
      try { window.removeEventListener('biq:consent-moment', go); } catch (e) {}
      start();
    };
    window.addEventListener('biq:consent-moment', go, { once: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    timer = setTimeout(go, 60000);
  }

  if (window.__biqConsentDefer === 'game' && !window.__biqConsentMomentFired) {
    /* A game in progress: ONLY the game's own end (or leaving it) may summon the
       bar. No scroll trigger, no 60s dwell — Footle takes longer than a minute,
       and the bar reserving 172px mid-game shrinks the board while it is being
       played. A player who never finishes is never asked: fails safe for
       privacy, and Clarity stays off for them either way. */
    window.addEventListener('biq:consent-moment', function () { start(); }, { once: true });
  } else if (window.__biqConsentDefer && !window.__biqConsentMomentFired) {
    armDeferredFallback();
  } else {
    start();
  }
})();
