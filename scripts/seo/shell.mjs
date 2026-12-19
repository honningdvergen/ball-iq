// ── THE SHARED SHELL for every generated page ────────────────────────────────
// Header, footer and their CSS, matching src/marketing/FrontDoor.jsx byte for
// concept: the same one-row header (wordmark · sections · club search · sign
// in, no marketing button), the same sitemap footer, the same tokens. Alex,
// 2026-09-03: "when I navigate to clubs or lists or search for something, I do
// not feel the visual consistency from the home page… it feels like a
// different website". This file is the fix: one shell, rendered by React on
// the front door and as static HTML here.
//
// ⚠️ KEEP IN STEP WITH src/design/front.css. The selectors and values below
// are the header/footer subset of that file, un-scoped (static pages have no
// .fd root). When one changes, change the other.
import { CLUB_INDEX } from '../../src/marketing/clubIndex.js';
import { LISTS_INDEX } from '../../src/marketing/listsIndex.js';
import { GAMES_NAV, DISCOVER, MORE, FOOT_QUIZ_LINKS } from '../../src/marketing/siteNav.js';

import { shellStrings } from './shell-i18n.mjs';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const LEAGUES = [
  ['premier-league', 'Premier League'], ['la-liga', 'La Liga'], ['serie-a', 'Serie A'], ['bundesliga', 'Bundesliga'],
  ['ligue-1', 'Ligue 1'], ['super-lig', 'Süper Lig'], ['primeira-liga', 'Primeira Liga'], ['champions-league', 'Champions League'],
  ['world-cup', 'World Cup'], ['euros', 'Euros'],
];

// Footer "Games" column: GAMES_NAV in src/marketing/siteNav.js — the same list
// the /football-games/ hub renders, so the footer and the hub cannot drift.
// DISCOVER and MORE live there too — one list for this footer, the front
// door's and the served answer pages'.
const GAMES = GAMES_NAV.map((g) => [g.name, g.href]);

const SEARCH_ICON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>';
const BURGER_ICON = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';

// The club/league finder, inline: 89 names and slugs (~3.5KB) and a few lines
// of script. Static pages have no bundle, and search must work on first paint.
// Text baked into a single-quoted JS string inside the emitted script. HTML-
// escaped first (it lands in innerHTML), then made safe for the JS quote. For
// English neither step changes a character, which keeps English pages
// byte-identical; for French it turns "n'" into "n\'" instead of a syntax error.
const jsq = (s) => esc(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");

// THE PROMPT FITS THE FIELD ON A PHONE (24 Nov 2026). Under 721px the search
// box is 184px or less and "Find your club or league" was cut to "Find your
// club or". At that width the placeholder becomes the finder's own shorter
// prompt, in the app's existing words (src/i18n, home.finder.label; a test
// holds the two together). The full sentence stays in the markup and stays the
// field's accessible name. A language with no such string in the app keeps its
// full prompt: no copy was written for this.
// The other seven (4 Dec 2026): five of them were cut at 375 (fr, it, pt, nl,
// tr), and de and id within 1-7px of it. Their short prompt is their own full
// prompt with "or league" taken out, word for word, so still no new copy. A
// test holds each one to its full prompt.
export const FIND_SHORT = {
  en: 'Find your club', es: 'Busca tu club',
  de: 'Verein suchen', fr: 'Trouve ton club', it: 'Cerca squadra', pt: 'Encontre o seu clube',
  nl: 'Zoek je club', tr: 'Kulübünü bul', id: 'Cari klub',
};

const finderScript = (base, t, short = '') => {
  const data = JSON.stringify([
    // A club hit goes to the club's own page, not the app (2026-09-05): the
    // page IS the club quiz on the web, and the critique found the finder was
    // the last place sending the same club to a second product.
    ...CLUB_INDEX.map((c) => [c.n, c.c, `${base}/quiz/${c.s}/`]),
    ...LEAGUES.map(([s, n]) => [n, t.findLeagueSub, `${base}/quiz/${s}/`]),
  ]);
  return `<script>(function(){var D=${data};var i=document.getElementById('fd-find'),r=document.getElementById('fd-find-res'),n=document.getElementById('fd-nav'),b=document.querySelector('.fd-burger');if(!i||!r)return;
${short ? `var pS='${jsq(short)}',pL=i.placeholder,pM=window.matchMedia?window.matchMedia('(max-width:720px)'):null;function pF(){i.placeholder=pM.matches?pS:pL}if(pM){pF();if(pM.addEventListener)pM.addEventListener('change',pF)}` : ''}
function norm(s){return String(s||'').toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g,'');}
function hits(q){q=norm(q.trim());if(!q)return[];var o=[];for(var k=0;k<D.length;k++){var m=norm(D[k][0]);var rk=m.indexOf(q)===0?0:m.indexOf(q)>=0?1:-1;if(rk>=0)o.push([rk,D[k]]);}o.sort(function(a,c){return a[0]-c[0]||a[1][0].localeCompare(c[1][0]);});return o.slice(0,8).map(function(x){return x[1];});}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
/* ⚠️ THE BOX RECORDED NOTHING, on a site with 84 named funnel events. Every
   query that comes back empty is a club somebody wanted and we do not have —
   the only direct "demand we do not serve" signal this site can produce, and
   we were throwing all of it away. Club packs were being picked from country
   totals and judgement instead.
   Recorded: the settled query and whether it matched. Nothing is sent while
   the user is still typing — the timer restarts on every keystroke, so
   "a", "ar", "ars" never reach the wire, only "arsenal".
   ⚠️ IT IS A FREE TEXT BOX, so treat the value as untrusted: letters, digits,
   spaces and hyphens only, capped at 48 characters, and never sent at all
   under 3. That keeps an address, an email or a pasted URL out of the funnel
   table by construction rather than by hoping. */
var fTimer=null,fSent={};
/* Looked up on each call, not captured: the shell's script and this one are
   separate <script> blocks and their order is not guaranteed. */
function fev(n,m){try{if(window.__biqShellEv)window.__biqShellEv(n,m)}catch(e){}}
function fRecord(){
  try{
    var q=String(i.value||'').trim().toLowerCase().normalize('NFD')
      .replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9 -]/g,' ').replace(/\\s+/g,' ').trim().slice(0,48);
    if(q.length<3||fSent[q])return;
    fSent[q]=1;
    var n=hits(i.value).length;
    /* Two literal calls, not a ternary: the instrument register can only name
       an event it can read as a string, and a ternary logged both of these as
       "dynamic" — a row you cannot query by name is a row you do not have. */
    if(n)fev('find-hit',{q:q,n:n});else fev('find-miss',{q:q});
  }catch(e){}
}
function render(){if(fTimer)clearTimeout(fTimer);fTimer=setTimeout(fRecord,1100);var h=hits(i.value);if(!i.value.trim()){r.hidden=true;r.innerHTML='';return;}r.hidden=false;r.innerHTML=h.length?h.map(function(x){return'<a role="option" class="fd-find-row" href="'+esc(x[2])+'"><span class="fd-find-n">'+esc(x[0])+'</span><span class="fd-find-sub">'+esc(x[1])+'</span><span class="fd-find-go">${jsq(t.findPlay)}</span></a>';}).join(''):'<div class="fd-find-empty">${jsq(t.findEmptyPre)} \\u201c'+esc(i.value.trim())+'\\u201d ${jsq(t.findEmptyPost)} <a href="${base}/#clubs">${jsq(t.findSeeAll)}</a></div>';}
i.addEventListener('input',render);i.addEventListener('focus',render);i.addEventListener('blur',function(){setTimeout(function(){r.hidden=true;},150);});
i.addEventListener('keydown',function(e){if(e.key==='Enter'){var h=hits(i.value);if(h[0])location.href=h[0][2];}if(e.key==='Escape'){i.value='';r.hidden=true;}});
if(b&&n){var bp=b.querySelector('path');function setM(o){n.classList.toggle('is-open',o);b.setAttribute('aria-expanded',o?'true':'false');if(bp)bp.setAttribute('d',o?'M6 6l12 12M18 6L6 18':'M4 7h16M4 12h16M4 17h16');}
b.addEventListener('click',function(){setM(!n.classList.contains('is-open'));});
n.addEventListener('click',function(e){if(e.target.closest&&e.target.closest('a'))setM(false);});
document.addEventListener('keydown',function(e){if(e.key==='Escape')setM(false);});
window.addEventListener('hashchange',function(){setM(false);});
/* A tap outside the open menu closes it and does nothing else. iOS sends no
   click for a tap on plain text or empty space, so in WebKit a tap on a
   paragraph left the menu open (4 Dec 2026). pointerup arrives for every tap
   (a scroll ends in pointercancel instead), so it closes the menu there; the
   click that may follow within the next moment is swallowed, as before. */
var mSw=0;function outM(t){return !n.contains(t)&&!b.contains(t);}
document.addEventListener('pointerup',function(e){if(n.classList.contains('is-open')&&outM(e.target)){mSw=Date.now()+700;setM(false);}},true);
document.addEventListener('click',function(e){if((n.classList.contains('is-open')||Date.now()<mSw)&&outM(e.target)){e.preventDefault();e.stopPropagation();mSw=0;setM(false);}},true);}
})();</script>`;
};

/**
 * @param {{base:string}} site  SITE from gen-seo-pages
 * @param {string} active       'games' | 'clubs' | 'quizzes' | 'lists' | '' — which section link is current
 */
export function shellHeader(site, active = '', lang = 'en', opts = {}) {
  const b = site.base;
  const t = shellStrings(lang);
  const h = (x) => esc(x);
  // A localised page's "Quizzes" goes to its own language's hub when one
  // exists — sending a Spanish reader from a Spanish page to the English
  // /football-quiz/ was the one nav link that actively left their language.
  const quizzesHref = opts.quizzesHref || `${b}/quiz/`;
  const a = (k) => (active === k ? ' class="is-active" aria-current="page"' : '');
  return `<a class="fd-skip" href="#main">${h(t.skipToContent)}</a>
<header class="fd-head"><div class="fd-w fd-head-in">
<a class="fd-mark" href="${b}/" aria-label="${h(t.homeLabel)}"><img src="/marketing/ball.png" alt="" width="26" height="26"><span>Ball IQ</span></a>
<nav class="fd-nav" id="fd-nav" aria-label="${h(t.sectionsLabel)}"><a href="${b}/#today">${h(t.navToday)}</a><a href="${b}/football-games/"${a('games')}>${h(t.navGames)}</a><a href="${b}/#clubs"${a('clubs')}>${h(t.navClubs)}</a><a href="${quizzesHref}"${a('quizzes')}>${h(t.navQuizzes)}</a><a href="${b}/lists/"${a('lists')}>${h(t.navLists)}</a><a class="fd-nav-app" href="/get?src=header">${h(t.getApp)}</a><a class="fd-nav-signin" href="${b}/play?tab=profile">${h(t.signIn)}</a></nav>
<div class="fd-find" role="search"><span class="fd-find-ic">${SEARCH_ICON}</span><input type="search" class="fd-find-in" id="fd-find" placeholder="${h(t.findPlaceholder)}" aria-label="${h(t.findPlaceholder)}" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="search" autocomplete="off"><div class="fd-find-res" id="fd-find-res" role="listbox" aria-label="${h(t.findResultsLabel)}" hidden></div></div>
<a class="fd-signin" href="${b}/play?tab=profile">${h(t.signIn)}</a>
<a class="fd-head-app" href="/get?src=header-pill">${h(t.getAppShort)}</a>
<button type="button" class="fd-burger" aria-expanded="false" aria-controls="fd-nav" aria-label="${h(t.menuLabel)}">${BURGER_ICON}</button>
</div></header>
${finderScript(b, t, FIND_SHORT[t === shellStrings('en') ? 'en' : lang])}`;
}

/** The sitemap footer: games, four leagues of clubs, lists, discover, the company. */
// ⚠️ NOT ONE STORE CLICK HAD EVER BEEN MEASURED before 2026-09-04. Every badge
// on every page was an un-instrumented outbound link, so when Alex said the
// site felt like a weaker funnel to the app than before, the surface area was
// provably smaller — the header "Get the app" button went site-wide with this
// shell on 09-03, and the club-quiz finish screen's store link became the
// Footle door — but nobody could say what either was worth.
//
// It lives HERE rather than in gen-seo's footer() because the answer pages are
// SERVED (api/footle.js, api/daily-answers.js) and never call that function:
// putting it there covered 341 static pages and missed the newest surface,
// which is exactly the one with no app door but the footer line.
//
// Same transport the club-quiz engine uses from a static page: one delegated
// listener, keepalive POST, failure swallowed. `where` separates the app band
// from the mini badges from the footer; `page` separates club pages from lists
// from answers, so the read says WHICH surface sends people to the app.
const SB_URL = 'https://blcisypmngimqkwxrrdm.supabase.co';
const SB_KEY = 'sb_publishable_FluGERu-3n3KSIlgM37Jbg_P0KhDsiR';
function storeClickScript() {
  return `<script>(function(){try{
/* ⚠️ page LABEL: the clubs directory is /quiz/ (200). It was classified as
   '/quizzes/', a path that 404s, so every store-out from the directory filed as
   a CLUB page (the prefix test caught it). Exact match tested before the prefix.
   ⚠️ THE GATE THIS SHIPPED WITHOUT. store-out is injected by shellFooter into
   EVERY page carrying the site shell — every generated page and every served
   answer page — and it sat beside three gated emitters with no guard of its
   own, so robots, crawlers and local dev all wrote prod rows. Found by
   scripts/audit-instruments.mjs, which exists because this class kept
   recurring: a guard applied to one writer and not its sibling.
   Same two signals as gSyn/qSyn/bqSynthetic elsewhere, and the same honest
   limit — it refuses drivers and localhost, not a headless crawler. */
function sSyn(){try{
if(navigator.webdriver===true)return true;
var h=location.hostname;return h==='localhost'||h==='127.0.0.1'||h==='[::1]';
}catch(e){return false}}
/* The shared visitor id, same key and shape as bqVid/gVid. store-out was the ONE
   web emitter sending p_visitor:null (6 of 6 rows, 14 days), so a store tap
   could never be joined to the visit that produced it. */
function sVid(){try{
var v=localStorage.getItem('biq_vid');
if(!v){v=(window.crypto&&window.crypto.randomUUID)?window.crypto.randomUUID():null;
if(!v)return null;localStorage.setItem('biq_vid',v)}
return (v&&v.length===36)?v:null;
}catch(e){return null}}
if(sSyn())return;
/* ⚠️ SHARED, so the finder does not grow a writer with its own guard. Same
   reason the Football Grid borrows the quiz engine's: defect class (a) in the
   instrument register is a guard applied to one writer and not its sibling,
   and store-out itself was that defect once — it sat beside three gated
   emitters with none of its own and wrote prod rows from robots and localhost
   for fourteen days. One writer, one guard. */
function biqShellEv(n,m){try{
if(sSyn())return;
fetch('${SB_URL}/rest/v1/rpc/record_funnel_event',{method:'POST',keepalive:true,
headers:{'content-type':'application/json','apikey':'${SB_KEY}','authorization':'Bearer ${SB_KEY}'},
body:JSON.stringify({p_event:n,p_meta:m||{},p_visitor:sVid()})}).catch(function(){})}catch(e){}}
window.__biqShellEv=biqShellEv;
var P=location.pathname,T=P==='/quiz/'?'directory':P.indexOf('/quiz/')===0?'club':P.indexOf('/lists/')===0?'list':P.indexOf('/football-wordle/')===0?'footle-answer':P.indexOf('/daily-football-quiz/')===0?'daily-answer':P==='/'?'home':'other';
/* STORE TAPS IN CLARITY (16 Oct 2026): store_tap plus a store tag, the same
   listener index.html runs for the app (keep the two in step). A /get link
   (the header pill, the burger entry) names its store by this phone's user
   agent, as api/get.js does, and is a Clarity event only: store-out keeps
   meaning a direct store link, so its rows do not change. __biqStoreTap keeps
   a page from ever running both copies. */
var cTap=!window.__biqStoreTap;window.__biqStoreTap=1;
function cStore(a){var h=a.href||'';
if(h.indexOf('apps.apple.com')>-1)return 'ios';if(h.indexOf('play.google.com')>-1)return 'android';
if(a.pathname==='/get'&&(a.host===location.host||/(^|\\.)balliq\\.app$/.test(a.hostname))){var u=navigator.userAgent||'';
return /iPhone|iPad|iPod/.test(u)||(/Macintosh/.test(u)&&navigator.maxTouchPoints>1)?'ios':/Android/.test(u)?'android':null}
return null}
document.addEventListener('click',function(e){
if(!cTap||sSyn())return;
var a=e.target&&e.target.closest&&e.target.closest('a[href]');
var st=a&&cStore(a);if(!st)return;
try{window.clarity('event','store_tap');window.clarity('set','store',st)}catch(x){}
},true);
document.addEventListener('click',function(e){
var a=e.target&&e.target.closest&&e.target.closest('a[href*="apps.apple.com"],a[href*="play.google.com"]');
if(!a)return;
var meta={store:a.href.indexOf('apps.apple.com')>-1?'ios':'android',page:T,
where:/mini/.test(a.className)?'mini':a.closest('.appband')?'appband':a.closest('.fd-foot,footer')?'footer':'other'};
fetch('${SB_URL}/rest/v1/rpc/record_funnel_event',{method:'POST',keepalive:true,
headers:{'content-type':'application/json','apikey':'${SB_KEY}','authorization':'Bearer ${SB_KEY}'},
body:JSON.stringify({p_event:'store-out',p_meta:meta,p_visitor:sVid()})}).catch(function(){});
},true);}catch(e){}})();</script>`;
}

export function shellFooter(site, lang = 'en') {
  const b = site.base;
  const t = shellStrings(lang);
  const col = (title, links) => `<div class="fd-foot-col"><h3>${esc(title)}</h3>${links.map(([n, h]) => `<a href="${h}">${esc(n)}</a>`).join('')}</div>`;
  // Four columns, not eight (critique 2026-09-05: eight columns of 13px text
  // at 1440, three at 390). Games · Quizzes (the leagues, the club directory,
  // the football quiz) · Discover (what people search for, plus the top lists)
  // · Ball IQ. The store links are badges, not the words "iOS" and "Android".
  const badge = (store) => `<a class="fd-foot-badge" href="${store === 'ios' ? site.appStore : site.playStore}" rel="noopener" target="_blank" data-store="${store}">${store === 'ios'
    ? '<img src="/badges/app-store.svg" alt="Download on the App Store" width="120" height="40" loading="lazy">'
    : '<img src="/badges/google-play.png" alt="Get it on Google Play" width="134" height="40" loading="lazy">'}</a>`;
  // The Quizzes column carries "Football quiz" and "Clubs by league", and
  // "All lists" closes Discover, so Discover leaves those three out. Both
  // labels used to appear twice on every page (4 Dec 2026).
  return `<footer class="fd-foot"><div class="fd-w fd-foot-in">
${col(t.colGames, GAMES.map(([n, h]) => [n, b + h]))}
${col(t.navQuizzes, [...LEAGUES.map(([slug, name]) => [name, `${b}/quiz/${slug}/`]), ['Clubs by league', `${b}/quiz/clubs/`], ['Football quiz', `${b}/football-quiz/`]])}
${col(t.colDiscover, [...DISCOVER.filter(([, h]) => !FOOT_QUIZ_LINKS.has(h)).map(([n, h]) => [n, b + h]), ...LISTS_INDEX.slice(0, 4).map((l) => [l.h.replace(/^Every /, ''), `${b}/lists/${l.s}/`]), ['All lists', `${b}/lists/`]])}
<div class="fd-foot-col"><h3>Ball IQ</h3><a href="${b}/about/">${esc(t.about)}</a><a href="${b}/contact/">${esc(t.contact)}</a>${MORE.map(([n, h]) => `<a href="${b + h}">${esc(n)}</a>`).join('')}<a href="${b}/privacy.html">${esc(t.privacy)}</a><a href="${b}/terms/">${esc(t.terms)}</a><span class="fd-foot-app">${badge('ios')}${badge('android')}</span></div>
</div>
<div class="fd-w fd-foot-line">${esc(t.disclaimer)}</div>
</footer>${storeClickScript()}`;
}

// Header + footer CSS. Same values as src/design/front.css, un-scoped. The
// page tokens (--bg, --card, --card2, --bd, --bd2, --tx, --tx3, --tx4, --grn,
// --grn-ink) come from rootCss(), which every generated page already emits.
export const SHELL_CSS = `
  .fd-skip{position:absolute;left:-9999px;top:8px;z-index:200;padding:10px 14px;background:var(--grn);color:var(--grn-ink);font-weight:700;border-radius:8px}
  .fd-skip:focus{left:8px}
  .fd-w{max-width:1200px;margin:0 auto;padding:0 clamp(20px,4vw,44px)}
  .fd-head{position:sticky;top:0;z-index:100;background:var(--bg);border-bottom:1px solid var(--bd)}
  .fd-head-in{display:flex;align-items:center;gap:22px;height:60px}
  .fd-mark{display:inline-flex;align-items:center;gap:9px;font-weight:800;font-size:18px;letter-spacing:-.01em;flex:0 0 auto;color:var(--tx)}
  .fd-mark:hover{text-decoration:none}
  .fd-mark img{display:block;width:26px;height:26px}
  .fd-nav{display:flex;gap:4px}
  .fd-nav a{display:inline-flex;align-items:center;min-height:44px;padding:0 10px;border-radius:8px;font-size:14px;font-weight:600;color:var(--tx3)}
  .fd-nav a:hover{color:var(--tx);background:var(--card);text-decoration:none}
  .fd-nav a.is-active{color:var(--tx)}
  .fd-find{position:relative;flex:1 1 auto;max-width:420px;margin-left:auto}
  .fd-find-ic{position:absolute;left:12px;top:50%;transform:translateY(-50%);color:var(--tx4);pointer-events:none;display:flex}
  .fd-find-in{width:100%;height:40px;padding:0 12px 0 38px;border-radius:10px;background:var(--card);border:1px solid var(--bd);color:var(--tx);font:inherit;font-size:16px;outline:none;-webkit-appearance:none;appearance:none}
  .fd-find-in::placeholder{color:var(--tx4)}
  .fd-find-in:focus{border-color:var(--bd2);background:var(--card2)}
  .fd-find-in::-webkit-search-cancel-button{-webkit-appearance:none;appearance:none}
  .fd-find-res{position:absolute;left:0;right:0;top:calc(100% + 6px);z-index:120;padding:6px;background:var(--card);border:1px solid var(--bd);border-radius:12px;box-shadow:0 18px 44px rgba(0,0,0,.55)}
  .fd-find-res[hidden]{display:none}
  .fd-find-row{display:grid;grid-template-columns:1fr auto auto;align-items:center;gap:12px;min-height:44px;padding:8px 10px;border-radius:8px;font-size:15px;font-weight:600;color:var(--tx)}
  .fd-find-row:hover{background:var(--card2);text-decoration:none}
  .fd-find-sub{font-size:12.5px;font-weight:500;color:var(--tx4)}
  .fd-find-go{font-size:12.5px;font-weight:700;color:var(--grn)}
  .fd-find-empty{padding:10px;font-size:13.5px;color:var(--tx3)}
  .fd-find-empty a{color:var(--tx);text-decoration:underline;text-underline-offset:3px}
  .fd-signin{flex:0 0 auto;display:inline-flex;align-items:center;min-height:44px;font-size:14px;font-weight:600;color:var(--tx3);padding:0 10px}
  .fd-signin:hover{color:var(--tx);text-decoration:none}
  /* ⚠️ ".fd-nav a{display:inline-flex}" (0,1,1) OUTRANKED a bare ".fd-nav-signin{display:none}" (0,1,0),
   so every desktop page showed Sign in TWICE — once ending the nav, once at the far right. Found
   2026-09-15 by counting visible links, not by reading the rule. Scoped to 0,2,0 so it wins at
   desktop while the phone menu's ".fd-nav.is-open a{display:flex}" (0,2,1) still shows it. */
.fd-nav .fd-nav-signin{display:none}
  /* "Get the app": a menu entry wherever the nav folds into the burger, and quiet
     text in the phone bar. Hidden on desktop, where /get would only open the web app. */
  .fd-nav .fd-nav-app,.fd-head-app{display:none}
  .fd-nav.is-open .fd-nav-app{color:var(--grn);font-weight:700}
  .fd-burger{display:none;flex:0 0 auto;width:44px;height:44px;border:0;background:none;color:var(--tx);cursor:pointer;border-radius:8px}
  .fd-foot{border-top:1px solid var(--bd);background:var(--bg2);padding:36px 0 28px;margin-top:36px}
  .fd-foot-in{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:26px}
  .fd-foot-col{display:flex;flex-direction:column;gap:5px;min-width:0}
  .fd-foot-col h3{margin:0 0 8px;font-size:12.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--tx4)}
  .fd-foot-col a{font-size:13.5px;line-height:1.35;color:var(--tx3);overflow-wrap:break-word;min-height:24px}
  .fd-foot-col a:hover{color:var(--tx);text-decoration:none}
  .fd-foot-app{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
  .fd-foot-badge{display:inline-flex;line-height:0;border-radius:9px}
  .fd-foot-badge img{display:block;height:40px;width:auto}
  .fd-foot-badge:hover{opacity:.88;text-decoration:none}
  /* The 90ch cap made .fd-w centre this line by its own width, about 245px
     right of the columns at 1440. The left margin is the frame's own. */
  .fd-foot-line{margin:26px auto 0 max(0px,calc((100% - 1200px)/2));font-size:12.5px;line-height:1.6;color:var(--tx4);max-width:90ch}
  @media(max-width:1000px){.fd-foot-in{grid-template-columns:repeat(3,minmax(0,1fr))}}
  /* ⚠️ BETWEEN 721px AND ~970px THE NAV DID NOT FIT, AND ITS LABELS BROKE ONTO TWO
   LINES — "Football games", "Sign in", "Futbol / oyunları" — in EVERY language,
   English included. Measured 2026-09-15 on the served build as logo + unwrapped nav +
   a 240px search box + sign-in + gaps; the header's own padding is clamp(20px,4vw,
   44px), so a header fits from content / 0.92. It fits from:
     id 866 · de 895 · it 907 · en 922 · es 931 · pt 935 · fr 954 · nl 968 · tr 969
   (the React front door, whose nav says "Games", from 838). Below 1020px the nav
   folds into the menu on every header: the worst case plus ~5% for font rendering
   between browsers, and a 1024px tablet in landscape keeps the full nav.
   ⚠️ src/design/front.css MUST USE THE SAME BREAKPOINT. On "/" this shell header
   paints first and the React header replaces it on mount; different breakpoints
   would swap a menu button for a full nav in front of the reader. A test holds the
   two together. Sign in stays in the bar at these widths, so its copy inside the
   menu is hidden. */
@media(min-width:721px) and (max-width:1020px){
    .fd-nav{display:none}
    .fd-nav.is-open{display:flex;position:absolute;left:0;right:0;top:60px;flex-direction:column;gap:0;padding:8px;background:var(--card);border-bottom:1px solid var(--bd);z-index:110}
    .fd-nav.is-open a{min-height:44px;display:flex;align-items:center;font-size:16px}
    .fd-nav.is-open .fd-nav-signin{display:none}
    .fd-burger{display:grid;place-items:center}
  }
  @media(max-width:720px){
    .fd-head-in{gap:10px;height:56px}
    .fd-mark span{display:none}
    /* A 44px tap area round the 26px ball; it stops 1px short of the search box. */
    .fd-mark{position:relative}
    .fd-mark::after{content:"";position:absolute;inset:-9px}
    .fd-nav{display:none}
    .fd-nav.is-open{display:flex;position:absolute;left:0;right:0;top:56px;flex-direction:column;gap:0;padding:8px;background:var(--card);border-bottom:1px solid var(--bd);z-index:110}
    .fd-nav.is-open a{min-height:44px;display:flex;align-items:center;font-size:16px}
    .fd-nav.is-open .fd-nav-signin{margin-top:6px;padding-top:12px;border-top:1px solid var(--bd);color:var(--tx);font-weight:700}
    .fd-find{max-width:none;margin-left:0;position:static;display:flex;align-items:center}
    .fd-find-ic{position:relative;left:auto;top:auto;transform:none;flex:0 0 auto;margin-left:12px;margin-right:-30px;z-index:1}
  .fd-find-in{flex:1 1 auto;min-width:0}
    /* The short prompt fits down to 320: KEEP IN STEP with front.css, which
       has the measurements. This header is the narrower of the two. */
    @media(max-width:379px){.fd-find-in::placeholder{font-size:13px}}
    @media(max-width:358px){.fd-find-ic{display:none}.fd-find-in{padding:0 8px}.fd-find-in::placeholder{font-size:12px}}
    .fd-head-in{position:relative}
    .fd-find-res{left:12px;right:12px;top:calc(100% - 4px)}
    .fd-find-row{grid-template-columns:1fr auto;row-gap:2px}
    .fd-find-sub{grid-column:1;grid-row:2}
    .fd-find-go{grid-column:2;grid-row:1 / span 2}
    .fd-nav.is-open{box-shadow:0 18px 40px rgba(0,0,0,.55)}
    .fd-signin{display:none}
    /* Quiet text, not a green pill (4 Dec 2026): KEEP IN STEP with front.css, which says why. */
    .fd-head .fd-head-app{display:inline-flex;align-items:center;flex:0 0 auto;min-height:44px;padding:0;color:var(--tx3);font-size:13.5px;font-weight:600;white-space:nowrap}
    .fd-head-app:hover{color:var(--tx);text-decoration:none}
    .fd-head-app{position:relative}
    .fd-head-app::after{content:"";position:absolute;inset:0 -6px}
    .fd-burger{display:grid;place-items:center}
    .fd-foot-in{grid-template-columns:repeat(2,minmax(0,1fr))}
    /* 36px rows. Direct children only: the store badges are links too. */
    .fd-foot-col{gap:0}
    .fd-foot-col>a{display:flex;align-items:center;min-height:36px;padding:6px 0;overflow-wrap:anywhere}
  }
`;
