// Club-quiz engine — the inline script shipped on ~140 /quiz/ pages.
//
// ⚠️ THIS FILE EXISTS SO ESLINT CAN SEE IT. It used to live inside a template
// literal in gen-seo-pages.mjs, where every line was a STRING as far as tooling
// was concerned: no no-undef, no no-redeclare, no shadowing check. It is the
// largest body of JavaScript we ship and it was the only one nothing parsed.
//
// That cost a real defect on 2026-08-23. A gesture gate declared a variable
// named "off", colliding with the module-level pagination offset four hundred
// lines up. var is function-scoped, so it shadowed the offset across the whole
// of start(): the handler threw "off is not a function" and clubq-start fired
// on every tap (30.5 per visitor against 1.1), AND the real offset never
// reached module scope, so "Keep going" restarted from question zero. A
// gameplay regression caused by a measurement change, invisible to the build.
// no-redeclare would have caught it in a second.
//
// ⚠️ TWO PLACEHOLDERS are substituted at generation time. They are not valid
// values here and must stay exactly as written. Search for them if you need
// to know what they become.
// Everything else is plain browser JavaScript. Edit it HERE, never in the
// generator, which now only reads this file.

/* ---- ENGINE START (everything above is file documentation) ---- */
(function(){
var root=document.querySelector('.bq[data-total]');if(!root)return;
var list=root.querySelector('.bq-list');if(!list)return;
var qs=[].slice.call(list.querySelectorAll('.bq-q'));if(!qs.length)return;
var total=qs.length,name=root.getAttribute('data-name')||'this club';
/* Strings. English lives HERE, inline, as the default of every T() call; a
   localised page (es/de/nl/fr/it/pt/tr/id) ships its table in data-i18n and
   the engine reads it once. A missing key falls back to English rather than
   to a blank label. fmt() fills {placeholders}. See scripts/seo/bq-i18n.mjs. */
var I18N={};try{I18N=JSON.parse(root.getAttribute('data-i18n')||'{}')||{}}catch(e){I18N={}}
function T(k,d){return I18N[k]!=null?I18N[k]:d}
function fmt(t,v){return String(t).replace(/\{(\w+)\}/g,function(m,k){return v[k]!=null?v[k]:m})}
function diffLabel(d){return d?T('diff_'+String(d).toLowerCase(),d):''}
/* ⚠️ MUST SIT ABOVE the tiers line: it reads I18N.tiers. The first cut declared I18N
   forty lines lower and every club page's engine died at boot with
   "Cannot read properties of undefined (reading 'tiers')" — caught on the
   local build, never shipped. bq-engine-boot.test.js now boots the engine. */
var tiers=(root.getAttribute('data-tiers')||'').split('|');if(I18N.tiers&&I18N.tiers.length===6)tiers=I18N.tiers;
/* data-store is still emitted on the section (the taster on the same page
   reads its own copy) — this engine simply no longer needs it: the result
   card's third link now points at /footle, not the App Store. */
var more=+(root.getAttribute('data-more')||0),badge=root.getAttribute('data-badge')||'';
var play=root.getAttribute('data-play')||'/play';
var cslug=root.getAttribute('data-slug')||'',ccol=root.getAttribute('data-color')||'';
/* DAILY MODE (2026-09-05). data-daily carries the puzzle's YYYY-MM-DD and turns
   this widget into the Daily 7 on the served /daily-football-quiz/ page: the
   rows given are the whole round, there is no length picker, no club streak,
   no club RPC, and the finish writes the APP's own record (biq_daily_<date>,
   the key the homepage Today card and the app's history read) so a web finish
   counts as done everywhere. Events keep their shape but wear a daily- prefix
   so the club numbers stay clean. */
var daily=root.getAttribute('data-daily')||'';
var bqStoreHref=root.getAttribute('data-store')||'/get';
var BANDS=[0,25,45,65,85,100];
/* ⚠️ THE PAGE'S IQ IS THE APP'S IQ (2026-09-09). This mapped the percentage
   to six fixed numbers (46…99) that meant nothing in the app. The app's card
   is difficulty-weighted accuracy — a correct answer is worth 1.0 easy /
   1.1 medium / 1.2 hard, a miss 0, the rating is 100 × the mean — so the
   page now says the same number for the same round, and the finish card
   says so. The six fan tiers stay banded on the plain percentage: they are
   localised copy, not the rating. rows carry data-diff from the build. */
var MULT={easy:1.0,medium:1.1,hard:1.2};
function grade(sc,n,rows){var pct=n?Math.round(sc/n*100):0,i=0;for(var g=0;g<BANDS.length;g++){if(pct>=BANDS[g])i=g}
if(pct>=100)i=BANDS.length-1;var iq;
if(rows&&rows.length){var s=0,k;for(k=0;k<rows.length;k++){var d=String((rows[k].el&&rows[k].el.getAttribute('data-diff'))||'medium').toLowerCase();s+=rows[k].got===1?(MULT[d]||1.1):0}
iq=Math.max(40,Math.min(99,Math.round(100*s/rows.length)))}else{iq=[46,54,63,74,88,99][i]}
return{iq:iq,tier:tiers[i]||'Fan',pct:pct}}
/* ── TODAY'S SET ──────────────────────────────────────────────────────────
   The page ships every question server-rendered in a fixed difficulty arc, and
   that must not change: it is the crawlable text, and it is what a reader with
   JS off gets. What changes is the ORDER a human plays them in.
   WHY: 94.6% of sessions view exactly one page, so 95% of our visitors will
   never see the app, the hub, or another club. A reason to come back has to
   live on THIS page or it does not exist — and a page that is byte-identical
   on every visit offers none. Re-deriving the order per day turns 86 static
   URLs into 86 recurring ones at the cost of a few hundred bytes.
   HOW: xorshift32 seeded on (club name, day number), then the build's
   difficulty arc re-applied so the set still opens easy — momentum matters
   more than novelty on question one.
   ⚠️ Integer bitwise only. This is the same algorithm as seededShuffle in
   src/lib/quiz.js, for the same reason: a Math.sin-seeded sort differs between
   JavaScriptCore and V8 on 137 of 3000 values, which once handed iOS and
   Android players different questions on the same date. */
function bqhash(s){var h=2166136261,i;for(i=0;i<s.length;i++){h^=s.charCodeAt(i);h=(h*16777619)>>>0}return h>>>0}
function bqday(){var d=new Date();return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5)}
/* ── RETURN STREAK ────────────────────────────────────────────────────────
   Lever 1 gives a returning reader a fresh set. Nothing told them it was
   fresh, or gave them a reason to care that it was. A streak does: it is the
   whole engine behind Footle, which is our most-played mode, and it works for
   the 95% who will never create an account because it is one localStorage key
   and nothing else.
   GLOBAL, not per club. A reader who plays Liverpool today and Arsenal
   tomorrow has kept a habit; a per-club streak would call that a miss and
   reset them to zero for doing exactly what we want.
   Advances once per day, on a genuine finish only — landing on the page is
   not a play. Every storage call is wrapped: Safari private mode throws on
   setItem, and a thrown streak must never take the quiz down with it. */
var BQ_SKEY='biq.quiz.streak';
function readStreak(){try{var v=JSON.parse(localStorage.getItem(BQ_SKEY)||'null');
return (v&&typeof v.n==='number'&&typeof v.d==='number')?v:null}catch(e){return null}}
function bumpStreak(){var t=bqday(),c=readStreak();
if(c&&c.d===t)return c.n;
var n=(c&&c.d===t-1)?c.n+1:1;
try{localStorage.setItem(BQ_SKEY,JSON.stringify({n:n,d:t}))}catch(e){}
return n}
function bqshuf(arr,seed){var s=seed>>>0,a=arr.slice(),i,j,t;
function r(){s^=s<<13;s^=s>>17;s^=s<<5;return (s>>>0)/4294967296}
for(i=a.length-1;i>0;i--){j=Math.floor(r()*(i+1));t=a[i];a[i]=a[j];a[j]=t}return a}
function bqarc(a){
var by={easy:[],medium:[],hard:[]},out=[],i,k;
for(i=0;i<a.length;i++){var d=a[i].getAttribute('data-diff');(by[d]||by.medium).push(a[i])}
var want=function(n){return n<2?'easy':['medium','medium','hard'][(n-2)%3]};
var ord={easy:['easy','medium','hard'],medium:['medium','easy','hard'],hard:['hard','medium','easy']};
for(i=0;i<a.length;i++){var o=ord[want(i)],r=null;
for(k=0;k<3;k++){if(by[o[k]].length){r=by[o[k]].shift();break}}
if(!r)break;out.push(r)}
return out}
qs=bqarc(bqshuf(qs,(bqhash(name)^(bqday()*2654435761))>>>0));
for(var dz=0;dz<qs.length;dz++)list.appendChild(qs[dz]);
var run=[],at=0,off=0,served=0,sc=0,streak=0,best=0,rounds=0,started=0,len=Math.min(10,total);
var head=root.querySelector('.bq-head'),meter=root.querySelector('.bq-meter'),sbadge=root.querySelector('.bq-streak');
var res=root.querySelector('.bq-res');
var lenwrap=root.querySelector('.bq-lenwrap');
function esc(t){return String(t).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
/* Until 2026-08-13 this engine emitted NOTHING. Clarity was loaded on all 302
   pages and the club quiz — the thing 60% of our traffic actually arrives for —
   fired zero events, so "does anyone finish a quiz" was unanswerable. That is
   how the result screen shipped for two months built around a guess.
   ev() is deliberately total: if clarity is absent (blocked, or the native
   bundle where the loader is guarded off) every call is a no-op, so this adds
   no requests and no native exposure. */
/* bqev now writes to BOTH sinks, and this is not a nicety.
   Until 2026-08-21 these pages reported ONLY into Clarity. That was already
   half-blind (Clarity's export API returns only its own auto-detected smart
   events, so a query for clubq-play comes back empty). Then Clarity became
   consent-gated in Europe on the same day — so for every European visitor who
   declines, the surface carrying roughly 39 percent of all play went
   completely dark. funnel_events is first-party and consent-exempt, so it
   keeps working regardless of the answer, which is exactly why the honest
   design gates the third party and owns the number.
   The visitor id deliberately reuses the app's biq_vid key, so a visitor who
   plays a club page and then opens the app is ONE journey rather than two
   strangers. That crossing is a question nobody has been able to answer.
   Synthetic traffic is refused, matching loopEvent in App.jsx. On 2026-08-21
   the Playwright suite put 767 fake rows into funnel_events in three hours
   against a real DAU of 13 to 17, because localhost reads the production
   Supabase credentials. Robots must not vote. */
function bqSynthetic(){try{
if(navigator.webdriver===true)return true;
var h=location.hostname;
// [::1] is IPv6 localhost, which vite preview and Safari's own localhost
// resolution both use. It was missing here while the other five gates in the
// repo had it, so local play on the club pages — the surface carrying the
// most traffic — was writing real rows.
// NOTE: no backticks anywhere in this file. It is inlined into a JS template
// literal, and one backtick takes out three test suites.
return h==='localhost'||h==='127.0.0.1'||h==='[::1]';
}catch(e){return false}}
function bqVid(){try{
var v=localStorage.getItem('biq_vid');
if(!v){v=(window.crypto&&window.crypto.randomUUID)?window.crypto.randomUUID():null;
if(!v)return null;localStorage.setItem('biq_vid',v)}
return (v&&v.length===36)?v:null;
}catch(e){return null}}
/* ⚠️ EVERY ROW USED TO SAY {"surface":"club-page"} AND NOTHING ELSE.
   Checked the distinct set on 2026-08-23: ONE value across all 258 rows, with
   the club slug null on every one — while data-slug sits in the very element
   this function's own siblings already read (see cslug at :1066). So the only
   funnel that reaches anybody could not answer which of 140 pages converts,
   could not compare Liverpool against Wrexham, and could not tell the English
   pages from the localised ones — the split that matters most, since /es/
   River Plate is measured at 134 clicks against 8 for its English twin.
   Every page-level question about this surface was unanswerable by
   construction, and the answer was one line away the whole time. */
function bqev(n,x){
if(bqSynthetic())return;
if(daily)n=n.replace(/^clubq-/,'daily-web-');
try{if(window.clarity)window.clarity('event',n)}catch(e){}
/* ⚠️ 'club-page' USED TO MEAN "any page with this widget on it". Four other
   page classes embed the same engine — listicles, the /football-quiz/ hub,
   the "this week" pages, player/nation pages — and every one of them stamped
   club-page. Measured 2026-09-07: ONE label across 3,398 rows and 73 slugs
   in 30 days, more slugs than there are club pages. So "club completions"
   was the widget's completions, and the front door's club ordering leaned on
   it. Every widget carries data-kind since 2026-09-07 (club / player / nation
   / category / list); the surface is derived from it, and club-page is now
   the FALLBACK for a cached page that predates the attribute — not the default
   for everything. Rows before this shipped keep the old meaning; the cutoff
   is recorded in docs/FUNNEL.md. */
var kind=(root&&root.getAttribute('data-kind'))||'';
var meta={surface:daily?'daily-page':((kind&&kind!=='unknown')?kind+'-page':'club-page')};
if(kind)meta.kind=kind;
try{
  var r=document.querySelector('[data-slug]');
  var s=r&&r.getAttribute('data-slug');if(s)meta.slug=s;
  /* Language identifies the localised layer without needing a second flag:
     the English pages are lang="en", the 42 localised ones carry their own. */
  var lg=document.documentElement.getAttribute('lang');if(lg)meta.lang=lg;
}catch(e){}
if(x)for(var xk in x){if(Object.prototype.hasOwnProperty.call(x,xk))meta[xk]=x[xk]}
try{if(window.biqTrack)window.biqTrack(n,meta)}catch(e){}
try{fetch(BQ_SB+'/rest/v1/rpc/record_funnel_event',{method:'POST',keepalive:true,
headers:{'content-type':'application/json','apikey':BQ_PK,'authorization':'Bearer '+BQ_PK},
body:JSON.stringify({p_event:n,p_meta:meta,p_visitor:bqVid()})}).catch(function(){})}catch(e){}}
/* SHARED ON PURPOSE, so the Football Grid does not grow a writer of its own.
   The grid ships on 76 club pages and every one of them already carries this
   engine (verified at build: 76 of 76), so it can borrow this function and
   inherit bqSynthetic(), bqVid() and the slug/lang/surface meta rather than
   restate them. That matters because defect class (a) in the instrument
   register is exactly this: a guard applied to one writer and not its sibling
   in the same surface, which is how club_quiz_results wrote ungated for three
   weeks while bqev() beside it was clean. Two writers can drift; one cannot.
   NOTE: no backticks in this file -- it is inlined into a template literal. */
window.__bqev=bqev;
function tag(k,v){try{if(window.clarity)window.clarity('set',k,String(v))}catch(e){}}
/* ── OWNING THE MEASUREMENT ──────────────────────────────────────────────────
   Clarity RECORDS these rounds but will not report them by name: custom API
   events aggregate into an unnamed "Other" bucket, so the score distribution
   that gates lever 4 is unreadable. Verified 2026-08-14 that this is not our
   bug — the loader is present, the emit code is correct, 12 clubq- occurrences
   are in the shipped HTML, and 9 distinct events sits well under Clarity's cap
   of 20. It is their reporting model, not our instrumentation.

   So we record it ourselves. One row per FINISHED round, correct/total split by
   DIFFICULTY BAND — which is precisely the lever-4 question: if questions
   labelled "hard" are answered right at roughly the "medium" rate, the label is
   wrong. Band-level rather than per-question because these pages render
   data-diff but carry no stable question id, and the band split already
   answers it.

   NO PERSONAL DATA. No user id, no session id, no free text. A row says
   "someone finished a Liverpool round, 7 of 10, hard 1 of 3" and is not
   joinable to a person. The table grants anon NOTHING — prod's standing
   invariant is zero anon table grants and this keeps it. The only way in is
   log_club_quiz(), SECURITY DEFINER with silent throttles, the same pattern the
   anonymous question-reporter has used since launch.

   The key below is the PUBLISHABLE key, already public in the app bundle. It
   carries no privilege beyond calling that one function.

   ⚠️ The slug is whatever /quiz/<slug>/ holds, so this also captures player and
   category quizzes, not only clubs. That is deliberate — more of the same
   question — but it means the "club" column is really "page slug".

   NOTE FOR EDITORS: this whole block lives inside a template literal. A
   backtick, or a dollar sign immediately followed by a brace, terminates or
   interpolates the string — and every backslash is consumed before it reaches
   the page. Both bit me writing this: a backticked word killed the build, and
   an escaped-slash regex would have emitted as a line comment, silently
   disabling the beacon. The slug is parsed with split() to avoid backslashes
   entirely. Prefer plain words over punctuation in here.

   keepalive:true so a result screen that gets closed still reports. Totally
   failure-tolerant: any throw and the quiz carries on unaffected. */
var BQ_SB='__BQ_SUPABASE_URL__';
var BQ_PK='__BQ_PUBLISHABLE_KEY__';
/* The web-push public key. Empty on a local build (.env.local has none), so
   the reminder offer below stays inert there and appears only on Vercel. */
var BQ_VK='__BQ_VAPID_PUBLIC_KEY__';
/* ⚠️ THE SAME GATE AS bqev(), AND IT WAS MISSING HERE FOR THREE WEEKS.
   bqSynthetic() sits at :141 and was called from exactly one place, bqev()
   :162 -- while this function, invoked from the SAME finish() a few lines
   later, wrote club_quiz_results with no check at all. That table is not
   decoration: the front door orders its club list by these counts
   (src/marketing/FrontDoor.jsx), and the thin-pack question trade is argued
   from them. On 2026-08-29 one visitor put 46 rows on Arsenal in 92 seconds,
   identical 1/10 each time -- about 6% of that club's month.
   ⚠️ AND IT IS NOT ENOUGH. bqSynthetic() refuses navigator.webdriver and
   localhost; a crawler's headless Chrome is neither, so this closes our OWN
   e2e and dev traffic and nothing more. Do not read this line as "the table
   is clean now". The server-side caps in v1_5_club_quiz_results.sql are
   volume-only and have no notion of a robot. */
/* ── THE ROUND FOLLOWS THEM INTO THE APP (2026-09-09) ──────────────────────
   The page and the app now compute the same number (see grade), but the app
   never SAW a club round: an Arsenal fan could play here every day and open
   /play to an empty Premier League face. This queues the round's answers in
   the shape the app's own writer takes, on the same origin; the app drains
   the queue through recordAnswers() on its next boot.
   ⚠️ ONE WRITER, DELIBERATELY. The engine does NOT compute a rating or touch
   biq_stats — duplicating recordAnswers here in vanilla JS is exactly the
   drift this file has been bitten by before. It writes answers; the app
   scores them. data-face is emitted at build time from the same generated
   map the app routes with, so the page cannot claim a league the card would
   not (a club whose league has no face ships no data-face and queues
   nothing). Capped, and dropped silently on any storage failure. */
var QKEY='biq_pending_rounds';
function queueForApp(rows){try{
var face=root.getAttribute('data-face');if(!face)return;
var q=[];try{q=JSON.parse(localStorage.getItem(QKEY)||'[]')||[]}catch(e){q=[]}
if(!q.length&&!Array.isArray(q))q=[];
for(var i=0;i<rows.length;i++){
var d=String((rows[i].el&&rows[i].el.getAttribute('data-diff'))||'medium').toLowerCase();
if(d!=='easy'&&d!=='hard')d='medium';
q.push({cat:face,diff:d,isCorrect:rows[i].got===1,web:1})}
/* 400 answers is forty rounds; a queue longer than that is a tab left open,
   not a player, and the oldest answers are the least worth carrying. */
if(q.length>400)q=q.slice(q.length-400);
localStorage.setItem(QKEY,JSON.stringify(q))
}catch(e){}}

function logRound(score,rows,rnds){try{
if(bqSynthetic())return;
/* ⚠️ READ WHAT THE PAGE DECLARES, DO NOT PARSE ITS PATH (v2_0, 2026-09-07).
   The old gate was seg[0]!=='quiz'||!seg[1], and it had two faults at once.
   It let in five different page classes under one column — the club column was really
   "page slug", so clubs, players, nations and categories all filed as if they
   were clubs, and "893 club completions across 66 packs" was every /quiz/ slug
   rather than the 719 across 53 that are actually clubs.
   And it silently excluded the whole localised layer: /es/quiz/river-plate/
   has seg[0]==='es', so it returned before the fetch and no localised club
   play has EVER reached this table — while bqev tagged the same finish
   surface:'club-page'. /es/ River Plate is measured at 134 clicks against 8
   for its English twin.
   Reading data-slug also excludes the right pages for free: /lists/, the
   /football-quiz/ hub and the this-week pages render this widget with no slug,
   so they return here and do not start writing. */
var r=document.querySelector('[data-slug]');
var s=r&&r.getAttribute('data-slug');
if(!s)return;
var k=r.getAttribute('data-kind')||'unknown';
var lg=(document.documentElement.getAttribute('lang')||'en').slice(0,2);
var b={easy:[0,0],medium:[0,0],hard:[0,0]},i,d;
for(i=0;i<rows.length;i++){d=String(rows[i].el.getAttribute('data-diff')||'medium').toLowerCase();if(!b[d])d='medium';b[d][1]++;if(rows[i].got===1)b[d][0]++}
fetch(BQ_SB+'/rest/v1/rpc/log_club_quiz',{method:'POST',keepalive:true,
headers:{'content-type':'application/json','apikey':BQ_PK,'authorization':'Bearer '+BQ_PK},
body:JSON.stringify({p_club:s,p_kind:k,p_lang:lg,p_total:rows.length,p_correct:score,p_rounds:rnds,
p_easy_c:b.easy[0],p_easy_t:b.easy[1],p_med_c:b.medium[0],p_med_t:b.medium[1],
p_hard_c:b.hard[0],p_hard_t:b.hard[1]})}).catch(function(){})
}catch(e){}}
function paintMeter(){if(!meter)return;var h='';for(var i=0;i<run.length;i++){var st=run[i].got;h+='<i class="'+(st===1?'ok':st===0?'no':'')+'"></i>'}meter.innerHTML=h}
function show(){
for(var i=0;i<qs.length;i++)qs[i].hidden=true;
if(at>=run.length){return finish()}
var q=run[at].el;q.hidden=false;
var n=q.querySelector('.bq-qn');if(n)n.textContent=T('question','Question')+' '+(at+1)+' '+T('of','of')+' '+run.length+(q.getAttribute('data-diff')?' · '+diffLabel(q.getAttribute('data-diff')):'');
if(sbadge)sbadge.hidden=streak<2,sbadge.textContent='▲ '+streak+' '+T('streakWord','streak');
paintMeter()}
function answer(q,rec,k){
var a=+q.getAttribute('data-a'),os=q.querySelectorAll('.bq-o');
for(var b=0;b<os.length;b++){os[b].disabled=true;
if(b===a){os[b].className='bq-o ok';os[b].setAttribute('aria-label',T('ariaCorrect','Correct answer: ')+os[b].querySelector('.tt').textContent);var kc=os[b].querySelector('.k');if(kc)kc.textContent='✓'}
else if(b===k){os[b].className='bq-o no';os[b].setAttribute('aria-label',T('ariaWrong','Your answer, incorrect: ')+os[b].querySelector('.tt').textContent);var kw=os[b].querySelector('.k');if(kw)kw.textContent='✗'}
else os[b].className='bq-o dim'}
/* WCAG 1.4.1 + 4.1.3 on the busiest game surface in the product. Right and
   wrong used to be carried by colour ALONE — the letter chip still read "A"
   and "D" after answering, and under deuteranopia the two chip backgrounds
   simulate to #B4B41C vs #9D9D3A, a luminance ratio of 1.30. Effectively the
   same olive, i.e. no signal at all for roughly 1 in 12 male football fans,
   which is a costly slice of THIS audience specifically. The chip now becomes
   a tick or a cross, so the glyph carries the meaning and the colour merely
   reinforces it. The live region is the screen-reader half: nothing announced
   the outcome at all, so a blind player pressed a button and heard silence. */
var lr=q.querySelector('.bq-sr');
if(lr)lr.textContent=(k===a?T('srCorrect','Correct. '):T('srWrong','Incorrect. The answer is '))+os[a].querySelector('.tt').textContent+'.';
var w=q.querySelector('.bq-why');if(w)w.hidden=false;
/* ⚠️ THE EXPLANATION USED TO OPEN BELOW THE FOLD. Measured live 2026-09-05 at
   375x812: after tapping option A on question 1, .bq-why began at y=852 (the
   viewport ends at 812) and "Next question" ended at 1024 — 212px out of
   view, worse than the 18px clip the 09-03 critique measured. The WHY is the
   product's differentiator and the button is already the most dead-clicked
   element on these pages; both were invisible at the moment they mattered.
   Two fixes, one here, one in CSS: .bq-next is position:sticky so it is
   always reachable, and the explanation scrolls into view ONLY when it is
   below the fold — block:'nearest' moves the page the minimum distance, and
   .bq-why's scroll-margin-bottom keeps it clear of the sticky button.
   'instant', not 'auto', for reduced motion: the site sets
   html{scroll-behavior:smooth}, and 'auto' defers to that CSS — so 'auto'
   would still animate for exactly the people who asked it not to. Never
   scroll when it is already visible: a page that jumps under a finger that
   just tapped is the other failure. */
if(w){try{var wr=w.getBoundingClientRect();
/* 64px was tuned with no consent bar; the bar is 172-192px tall and .bq-next now
   rides above it (its bottom reads --biq-consent-h), so the clearance must too. */
var ch=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--biq-consent-h'))||0;
if(wr.bottom>window.innerHeight-64-ch){var rm=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
w.scrollIntoView({block:'nearest',behavior:rm?'instant':'smooth'})}}catch(e){}}
/* Fired once per round, on the first answer. The gap between clubq-start and
   clubq-play is the honest engagement number: started the quiz vs actually
   answered something. */
if(at===0&&rec.got===-1)bqev('clubq-play');
if(k===a){sc++;streak++;if(streak>best)best=streak;rec.got=1}else{streak=0;rec.got=0}
if(sbadge)sbadge.hidden=streak<2,sbadge.textContent='▲ '+streak+' '+T('streakWord','streak');
paintMeter();
var nx=q.querySelector('.bq-next');if(nx){nx.hidden=false;nx.textContent=(at+1>=run.length)?T('seeResult','See your result →'):T('next','Next question →')}}
/* ── STILL OPEN TODAY (2026-10-05) ──────────────────────────────────────────
   The Footle and Trail results list the day's other games; this finish did
   not. Measured 4 Oct: a club-page lander comes back 2.6% of the time, a
   daily-game lander about 10%, and the Daily 7 finish offered no route to any
   other game at all (product walkthrough, shot j4a-05). So a finisher is now
   shown the dailies they have NOT played today. Done-state is read the way
   the front door reads it (FrontDoor.jsx): Footle and Trail by status, Mystery
   by a won or given-up record, Daily 7 by its key. Local date, like the games.
   skip lists what never to offer: the game just finished, and Daily 7 on a
   translated page (its questions are English; the other three are names).
   max caps the rows: two on a club card, so the app line under it stays
   near the result (that line's position is a measured 4x on store taps). */
function openList(skip){
var d=new Date(),k=d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2);
function rd(key){try{var r=localStorage.getItem(key+k);return r?JSON.parse(r):null}catch(e){return null}}
function fin(p){return !!(p&&(p.status==='won'||p.status==='lost'))}
var m=rd('biq_mystery_');
var all=[['footle','Footle',T('openFootle','Guess the footballer in six'),'/footle',fin(rd('biq_wordle_'))],
['daily','Daily 7','Today\u2019s seven questions','/daily-football-quiz/',!!rd('biq_daily_')],
['trail','Transfer Trail',T('openTrail','Name the player from his clubs'),'/transfer-trail/',fin(rd('biq_trail_'))],
['mystery','Mystery Player',T('openMystery','Find the secret footballer'),'/mystery-player/',!!(m&&(m.won||m.gaveUp))]];
return all.filter(function(g){return !g[4]&&skip.indexOf(g[0])<0})}
/* The first daily still open today, for the finish card's one green button
   (2026-10-17). Same order and same done-checks as the rows below it. */
function heroDaily(skip){var r=openList(skip);return r.length?r[0]:null}
function openToday(skip,max){
var all=openList(skip);
var rows='',n=0;for(var i=0;i<all.length;i++){var g=all[i];if(n>=max)continue;n++;
rows+='<a class="bq-open-r" href="'+g[3]+'" data-open="'+g[0]+'"><span class="bq-open-n"><b>'+g[1]+'</b><i>'+esc(g[2])+'</i></span><em>'+esc(T('openPlay','Play'))+'</em></a>'}
return rows?'<div class="bq-open"><div class="bq-open-t">'+esc(T('openTitle','Still open today'))+'</div>'+rows+'</div>':''}
function wireOpen(){var os=res.querySelectorAll('[data-open]');for(var i=0;i<os.length;i++)(function(el){el.addEventListener('click',function(){bqev('clubq-open-next',{to:el.getAttribute('data-open'),hero:el.hasAttribute('data-hero')?1:0})})})(os[i])}
function dailyLabel(){var p=daily.split('-');var d=new Date(+p[0],+p[1]-1,+p[2]);return d.toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long'})}
/* The Daily 7 result. One primary (share: a score everyone can compare is
   the whole point of the same seven), the explained answers one tap away,
   the app once, the clock to the next seven. fresh=true is a finish just
   made: it writes the record; a reload or a second visit renders from it. */
function dailyCard(score,n,fresh){
var G=grade(score,n);var url=location.origin+'/daily-football-quiz/';
if(fresh){try{localStorage.setItem('biq_daily_'+daily,JSON.stringify({score:score,wrongAnswers:[],allAnswers:[],web:1}))}catch(e){}}
res.innerHTML='<div class="bq-rank">'+(fresh?'Your Daily 7':'You played today\u2019s Daily 7')+'</div><div class="bq-big">'+score+'<small>/'+n+'</small></div>'
+'<span class="bq-tier">'+esc(G.tier)+'</span>'
+'<div class="bq-sub">'+esc(dailyLabel())+' \u00b7 the same seven for everyone</div>'
+'<div class="bq-row"><button class="bq-go bq-wide" type="button" data-share="1">Share your score</button></div>'
+'<a class="bq-share" href="/daily-football-quiz/answers/">Why each answer is right \u2192</a>'
+openToday(['daily'],3)
+'<p class="bq-note">A new seven at midnight \u2014 in <b class="bq-cd"></b>.</p>'
+'<a class="bq-app" href="'+bqStoreHref+'?src=daily-finish">Also in the app \u2014 streaks, reminders and live 1v1 \u2192</a>';
res.hidden=false;if(head)head.hidden=true;if(lenwrap)lenwrap.hidden=true;wireOpen();
var cd=res.querySelector('.bq-cd');
function tick(){var now=new Date(),t=new Date(now);t.setDate(t.getDate()+1);t.setHours(0,0,0,0);var ms=t-now,h=Math.floor(ms/3600000),m=Math.floor(ms%3600000/60000),sec=Math.floor(ms%60000/1000);
if(cd)cd.textContent=(h<10?'0':'')+h+':'+(m<10?'0':'')+m+':'+(sec<10?'0':'')+sec}
tick();setInterval(tick,1000);
var sh=res.querySelector('[data-share]');if(sh)sh.addEventListener('click',function(){bqev('clubq-share');
var txt='Daily 7 \u00b7 '+dailyLabel()+' \u00b7 '+score+'/'+n+' \u2014 the same seven for everyone. Beat that.';
if(navigator.share){navigator.share({title:'Daily 7',text:txt,url:url})['catch'](function(){})}
else if(navigator.clipboard){navigator.clipboard.writeText(txt+' '+url).then(function(){sh.textContent='Copied \u2014 paste it anywhere'},function(){})}});
var outs=res.querySelectorAll('a[href]');for(var oi=0;oi<outs.length;oi++)(function(el){el.addEventListener('click',function(){var h=el.getAttribute('href');bqev(h.indexOf('/answers')>=0?'clubq-out-answers':'clubq-out-store')})})(outs[oi]);
}
function finish(){
rounds++;var G=grade(sc,run.length,run);
bqev('clubq-finish');tag('clubq-rounds',rounds);
if(daily){dailyCard(sc,run.length,true);return}
var sday=bumpStreak();tag('clubq-streak',sday);if(sday>=2)bqev('clubq-returned');tag('clubq-score',G.pct>=85?'85+':G.pct>=65?'65-84':G.pct>=45?'45-64':'under-45');
logRound(sc,run,rounds);
queueForApp(run);
/* ⚠️ THE PRIMARY ACTION MUST KEEP THEM ON THIS PAGE — but NOT for the reason
   originally written here, which was wrong.

   The original claim: "488 of 516 sessions viewed exactly ONE page — 94.6% …
   nobody navigates onward, ever." Re-measured 2026-08-14 and that figure is
   substantially an instrumentation artifact. Clarity starts a NEW session on
   the club-page → /play navigation: 60 of 202 single-page sessions (30%) carry
   an INTERNAL balliq.app referrer, and sampled recordings show /play sessions
   whose referrerUrl is /quiz/cruyff/ and /quiz/atletico-madrid/, each logged as
   pagesCount:1. Someone who reads a club page and then opens the app is counted
   as TWO one-page sessions. Per journey, onward navigation is roughly 40%.

   The DECISION still stands, on better evidence. Session recordings show
   6m40s/94 clicks and 13m18s/57 clicks on /quiz/cruyff/, both playing multiple
   rounds and using the length picker. People stay because staying is good, not
   because leaving is impossible — so keep the staying action primary, and stop
   treating the app crossing as a rounding error.
   So the club page IS the product for almost every visitor, and the old result
   screen was built for the other 5%: the green primary button was "Play the
   full quiz", which NAVIGATES AWAY, while "Keep going" — the one action that
   works where the reader already is — was secondary and capped at two rounds
   before being swapped for an app-store link.
   Inverted. While questions remain, keeping going is the primary action and the
   cap is gone; a reader who wants a third round should get one. The full-quiz
   link stays, demoted. The app link only appears once we have actually run out
   of questions, which is the first moment it is a genuine next step rather than
   an interruption. */
served=off+run.length;var hasMore=total>served;
/* ⚠️ THE APP LINK NOW SHOWS ON EVERY FINISHED ROUND, not only once the club's
   questions run out. The old gate was a deliberate call — hold the app link
   back until it is "a genuine next step rather than an interruption" — but
   measurement on 2026-08-22 showed what it cost: the median club carries 40
   hint-bearing questions against a 10-question round, 68 of 88 clubs need
   three or more rounds, and only 2 could be exhausted in one sitting. So the
   link was not weak, it was unreachable: clubq-out-store recorded ZERO clicks
   because it had rendered to essentially nobody.
   The intent survives intact. Finishing a round is itself the proof of
   interest the gate was waiting for, and "Keep going" remains the primary
   action, so staying on the page is still what the layout pushes hardest.
   Ordering is deliberate: stay here, then play on the web, then install. */
/* ⚠️ THREE DESTINATIONS, THREE WEIGHTS — and they used to be two greens.
   Rendered, the old row put "Keep going" and "Get the app" in the SAME green
   at the SAME size, diagonally opposite in a 2x2 grid, with the club-coloured
   "Play the full quiz" as the loudest thing on the card. The stated ordering
   here has always been "stay here, then play on the web, then install", and
   the markup said so — but the paint did not. A reader who has decided the
   green button means "more questions here" does not read a second, identical
   green button as a different place.
   That is not a theory: clubq-out-store recorded ZERO clicks in 30 days
   against 107 finishers, while clubq-out-play (the visually distinct red one)
   got 16. The link was not unpersuasive, it was camouflaged — the same defect
   as the Stadiums "A…" chip, an affordance whose appearance contradicts it.
   Now: Keep going is full width and unmistakably primary, the web-app cross
   keeps the club colour, and the store link gets its own quiet treatment so it
   reads as a third thing rather than a second copy of the first. */
/* ⚠️ THE DAILY DOOR — this slot's third redesign, and the first one that
   points somewhere we own. Audited 2026-08-31: of every visitor who has ever
   finished a club quiz, the number whose first app-side event came on a LATER
   day is zero, all time. The site and the daily games are one product joined by
   nothing, and this is the highest-intent moment on the static surface — they
   just answered ten questions about their club and are still here.
   It replaces the store link, which recorded ZERO clicks across two different
   treatments and 200+ finishers: first camouflaged as a second green button,
   then quietened into a third thing. Both read as "leave and install", which is
   the largest possible ask at the smallest possible moment. /footle is one tap,
   needs no account, and is the loop that actually retains (66.9% of players who
   ever play come back on another day).
   ⚠️ METHOD NOTE for whoever reads the number: this is the same slot that has
   twice produced a zero, so a zero here cannot cleanly separate "wrong offer"
   from "dead slot". A NON-zero is the informative result. The fair comparator
   is clubq-out-play in the row above — 30 of 208 finishers ≈ 14%. */
/* ⚠️ THE DAILY DOOR, FOURTH TREATMENT (2026-09-04). The third one — a grey
   sentence of a link, "Today's Football Wordle — a new one at midnight →" —
   recorded ZERO clubq-out-daily clicks against 262 finishers in 30 days. The
   same defect as the two store links before it: an affordance whose look
   says "footnote". This slot is the single most valuable pixel on the site
   (the club page IS the product for ~90% of visitors, 10 of 637 come back on
   another day, and Footle is the loop that retains), so the door is now a
   THING: a card with a board picture, a name and a green Play — outside
   .bq-row so it inherits none of the row's button paint. The click still
   lands on clubq-out-daily (destination match below), so the number is
   comparable with the zero it replaces. */
/* 2026-09-05: ONE primary. The row used to carry "Keep going" (green) AND a
   club-coloured "Play the full <club> quiz" that navigated to /play?club=…,
   and on the last batch the /play link WAS the primary. Two problems the
   critique measured: the red/club button out-shouted the green one on the
   card, and its verb told a reader who had just finished ten questions that
   the quiz they did was not the "full" one. With Alex's 2026-09-05 decision
   to retire the web /play game routes, that destination is also the wrong
   product: this page IS the club quiz. So: Keep going while there is more,
   Play again when there is not, and the app gets one quiet line at the foot
   of the card — a destination, not a competitor. */
/* ── TODAY'S DAILY TAKES THE GREEN (2026-10-17) ─────────────────────────────
   Club finishers who tapped into a daily came back on a later day 16.7% of
   the time (8 of 48, finishers 19 Sep to 15 Oct); those who did not, 3.6%
   (27 of 744). Only 6% took that step while it was one green pill among
   five. So the first daily still open today is the one solid button, Keep
   going is the club-coloured outline under it, and Share is a quiet line.
   With every daily done, Keep going takes the green back. English pages, or
   a page whose strings carry heroPlay, since the label names the game. */
var oskip=/^en/.test(root.getAttribute('data-lang')||'en')?[]:['daily'];
var hero=(/^en/.test(root.getAttribute('data-lang')||'en')||I18N.heroPlay!=null)?heroDaily(oskip):null;
var moreTx=hasMore?esc(fmt(T('keepGoing','Keep going — {more} more →'),{more:total-served+more})):esc(T('playAgain','Play again'));
var cont=hero
?'<a class="bq-go bq-wide" href="'+hero[3]+'" data-open="'+hero[0]+'" data-hero="1">'+esc(fmt(T('heroPlay','Play today\u2019s {game} \u2192'),{game:hero[1]}))+'</a>'
:(hasMore?'<a class="bq-go bq-wide" href="#quiz" data-more="1">'+moreTx+'</a>':'<button class="bq-go bq-wide" data-again="1">'+moreTx+'</button>');
var heroSub=hero?'<div class="bq-hero-sub">'+esc(hero[2])+' \u00b7 '+esc(T('heroNew','new every day'))+'</div>':'';
var stay=hero?(hasMore?'<a class="bq-share" href="#quiz" data-more="1">'+moreTx+'</a>':'<button class="bq-share" data-again="1">'+moreTx+'</button>'):'';
var bqStore=root.getAttribute('data-store')||'/get';
/* ── THE APP DOOR (2026-09-11) ─────────────────────────────────────────────
   MEASURED, THEN MOVED. This slot held the daily-Footle offer and took ZERO
   clicks from 488 finishers across TWO treatments — a grey link (0/262) and
   then a full card (0/228) — while a quiet store line at the FOOT of the card
   took 17 of 228, 7.5%. The slot was never the problem; the offer was.
   Meanwhile club-page → app fell 15.4% → 9.2% (z≈2.1, p≈0.04) when the /play
   door was retired on 09-04, while on-page replay rose 2.3% → 14.0%. Alex's
   call, 2026-09-11: a finisher is worth more as an install than as a replay,
   because a replay returns nobody — club-page readers are anonymous visitors
   no notification can reach, and this door is the only path from the page to
   a player who comes back.
   ⚠️ STILL NOT GREEN AND STILL OUTSIDE .bq-row. The single primary
   (2026-09-05) is "Keep going"/"Play again"; this is a card BELOW it, never a
   second button beside it — that pairing is the exact thing 09-05 fixed.
   ⚠️ THE COPY MUST NOT PROMISE THE RATING TRANSFERS. queueForApp() writes
   biq_pending_rounds to localStorage ON THE SAME ORIGIN, so a round follows a
   reader into the WEB app and cannot follow one into a freshly installed
   native app. Offer what is true of the app itself, not of this round. */
/* ── THE APP LINE IS BACK (2026-10-04) ─────────────────────────────────────
   The card above replaced a quiet line at the foot of this result, and the
   line won. Measured on clubq-out-store per distinct finisher: the quiet line
   (09-05 → 09-11) 16 of 191 = 8.4%; the card (09-11 → 10-04) 15 of 714 =
   2.1%. Four times fewer installs taps, every week since, while the card was
   meant to raise them. A boxed promo under a result reads as an ad; a line
   of text at the foot reads as part of the result. Same href, same src, so
   the series stays comparable. */
/* ── THE REMINDER LINE (2026-10-04) ────────────────────────────────────────
   Club pages carry most first visits and the worst return rate on the site:
   of 1,257 visitors whose first page since 09-07 was a club page, 2.5% ever
   came back, against 6-20% for visitors who started on a daily puzzle page.
   A club-page reader has no account, so the only thing that can bring them
   back tomorrow is a notification, and this screen never offered one. The
   7pm Footle reminder for signed-out browsers already exists (v2_5,
   subscribe_web_push + web_push_outbox); this line is a second door into it.
   Quiet, below the result like the app line, because a boxed promo here was
   measured to lose (see above). Shown only where push can work: never in an
   iOS Safari tab (no PushManager), never after a denial, never twice. */
function remindOk(){try{
return BQ_VK.length>40&&BQ_VK.indexOf('__')<0&&('Notification' in window)&&('serviceWorker' in navigator)
&&('PushManager' in window)&&Notification.permission!=='denied'&&!localStorage.getItem('biq_web_remind_endpoint')&&!!bqVid();
}catch(e){return false}}
function b64key(k){var pad='===='.slice((k.length%4)||4);var raw=atob((k+pad).replace(/-/g,'+').replace(/_/g,'/'));
var out=new Uint8Array(raw.length);for(var i=0;i<raw.length;i++)out[i]=raw.charCodeAt(i);return out}
/* English pages only, for now: the reminder that arrives is written in English
   and names English games, so offering it under a Spanish or Turkish quiz would
   promise one thing and deliver another. Open it per language when the push
   copy is translated (docs/TODO.md). */
function remindLang(){return /^en/.test(root.getAttribute('data-lang')||'en')}
function remindLine(){return remindLang()&&remindOk()?'<button class="bq-app bq-remind" type="button" data-remind="1"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg><span>'+esc(T('remind','Remind me to play tomorrow at 7pm'))+'</span></button>':''}
function wireRemind(box){var btn=box.querySelector('[data-remind]');if(!btn)return;
btn.addEventListener('click',function(){
bqev('clubq-remind-tap');btn.disabled=true;
function done(t){btn.textContent=t}
function fail(why){bqev('clubq-remind-fail',{reason:String(why).slice(0,60)});btn.disabled=false;done(T('remindFail','That did not work. Tap to try again'))}
var reg;
Notification.requestPermission().then(function(p){
if(p!=='granted'){bqev(p==='denied'?'clubq-remind-denied':'clubq-remind-dismissed');if(p==='denied')btn.hidden=true;else btn.disabled=false;throw 'skip'}
return navigator.serviceWorker.getRegistration('/')}).then(function(r){return r||navigator.serviceWorker.register('/sw.js')})
.then(function(r){reg=r;return navigator.serviceWorker.ready}).then(function(){return reg.pushManager.getSubscription()})
/* A subscription made under a DIFFERENT VAPID key cannot be pushed to by this
   server; reusing it would report success and never deliver. Same rule as
   enableVisitorPush() in src/lib/webpushVisitor.js: drop it and subscribe afresh. */
.then(function(sub){if(!sub)return null;var k=sub.options&&sub.options.applicationServerKey,want=b64key(BQ_VK),same=!!k;
if(k){var u=new Uint8Array(k);if(u.length!==want.length)same=false;else for(var i=0;i<u.length;i++){if(u[i]!==want[i]){same=false;break}}}
return same?sub:sub.unsubscribe().then(function(){return null})})
.then(function(sub){return sub||reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64key(BQ_VK)})})
.then(function(sub){var j=sub.toJSON();
return fetch(BQ_SB+'/rest/v1/rpc/subscribe_web_push',{method:'POST',
headers:{'content-type':'application/json','apikey':BQ_PK,'authorization':'Bearer '+BQ_PK},
body:JSON.stringify({p_visitor:bqVid(),p_subscription:j,p_endpoint:j.endpoint,p_tz:-new Date().getTimezoneOffset(),p_hour:19})})
.then(function(rr){if(!rr.ok)throw 'rpc-'+rr.status;
try{localStorage.setItem('biq_web_remind_endpoint',j.endpoint)}catch(e){}
bqev('clubq-remind-on');done(T('remindOn','Done. See you tomorrow evening'))})})
['catch'](function(e){if(e==='skip')return;fail((e&&(e.name||e.message))||e)})})}
var appLine='<a class="bq-app" href="'+bqStore+'?src=clubq-finish">'+esc(T('appLine','Also in the app \u2014 streaks, reminders and live 1v1 \u2192'))+'</a>';
res.innerHTML=(badge?'<div class="bq-crest">'+esc(badge)+'</div>':'')+'<div class="bq-rank">'+esc(fmt(T('yourIq','Your {name} IQ'),{name:name}))+'</div><div class="bq-big">'+G.iq+'</div>'
+'<span class="bq-tier">'+esc(G.tier)+'</span>'
+'<div class="bq-sub">'+esc(fmt(T('right','{sc} of {n} right · {pct}% · best streak {best}'),{sc:sc,n:run.length,pct:G.pct,best:best}))+'</div>'
/* THE BRIDGE (2026-09-09): the page and the app now say the same number, and
   this line says so. It is the first thing on the static surface that the
   app can honour — the app keeps this as the club's league rating. */
+'<div class="bq-rated">'+esc(T('ratedLine','Medium and hard questions count for more \u2014 the same maths as your Ball IQ card in the app.'))+'</div>'
+(sday>=2?'<div class="bq-days">'+esc(fmt(T('daysRow','{d} days in a row'),{d:sday}))+'</div>':'')
+'<div class="bq-row">'+cont+'</div>'+heroSub+stay
/* Share sits BELOW the green row, not above it. Keeping the reader on the page
   is still the primary action (that decision came from the 94.6% single-page
   measurement); share is the authority lever and gets full width and the club's
   colour, but it does not outrank staying. */
+'<button class="'+(hero?'bq-app bq-link':'bq-share')+'" data-share="1">'+esc(fmt(T('share','Share your {name} IQ'),{name:name}))+'</button>'
/* "That is every X question we have here" is only true where the widget holds
   the whole pool: a club, player, nation or category page. A hub or list
   taster is a sample (5 or 10 of thousands), so it says nothing (4 Dec 2026). */
+(!hasMore&&/^(club|player|nation|category)$/.test(root.getAttribute('data-kind')||'')?'<p class="bq-note">'+esc(fmt(T('allDone','That is every {name} question we have here \u2014 a fresh order tomorrow.'),{name:name}))+'</p>':'')
+openToday(hero?oskip.concat([hero[0]]):oskip,hero?1:2)
+remindLine()+appLine;wireOpen();
/* Remember today's result so a reload does not erase it. The critique's
   returning player finished, refreshed, and met question 1 with the score
   gone and the streak kept — the one number they came back for was the one
   thing not saved. Read at load (see the ribbon below); never blocks. */
try{localStorage.setItem('biq.quiz.last.'+(root.getAttribute('data-slug')||name),JSON.stringify({d:bqday(),sc:sc,n:run.length,iq:G.iq}))}catch(e){}
res.hidden=false;if(head)head.hidden=true;
/* The IQ counts up instead of appearing. It is the one number the round was
   played for, so it arrives last, after the card has risen in. Skipped for
   reduced motion, and the final text is always the real number: the tween only
   ever writes values on the way to it. */
(function(){var bg=res.querySelector('.bq-big'),to=+G.iq;
if(!bg||!(to>0)||!window.requestAnimationFrame)return;
if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
var t0=0;bg.textContent='0';
function tick(ts){if(!t0)t0=ts;var p=(ts-t0-260)/520;if(p<0)p=0;if(p>1)p=1;
bg.textContent=String(Math.round(to*(1-Math.pow(1-p,3))));if(p<1)requestAnimationFrame(tick)}
requestAnimationFrame(tick)})();
wireRemind(res);
var m=res.querySelector('[data-more]');if(m)m.addEventListener('click',function(e){e.preventDefault();bqev('clubq-more');start(len,served)});
var ag=res.querySelector('[data-again]');if(ag)ag.addEventListener('click',function(){bqev('clubq-again');start(len,off)});
/* The two ways OFF the page. Tracked so that choosing to optimise for staying
   cannot quietly kill the app funnel without us noticing — the guardrail on
   the whole rebuild. */
var outs=res.querySelectorAll('a[href]');
for(var oi=0;oi<outs.length;oi++)(function(el){el.addEventListener('click',function(){
if(el.hasAttribute('data-more'))return;var h=el.getAttribute('href');
/* ⚠️ THE DESTINATION DECIDES, not identity with the play href. Asking "is this
   the play link?" first was safe only while play could never be /footle — but
   the pages with no in-app quiz are about to point their play link AT the daily
   door, and on those pages every daily click would have been logged as
   clubq-out-play. That is the one comparator this slot is measured against
   (30 of 208 finishers), so the corruption would have been invisible and would
   have made the tripwire unreadable. Match the destination first. */
bqev(h.indexOf('/footle')>=0?'clubq-out-daily':h===play?'clubq-out-play':'clubq-out-store')})})(outs[oi]);
var sh=res.querySelector('[data-share]');if(sh)sh.addEventListener('click',function(){bqev('clubq-share');
/* THE AUTHORITY LEVER. Our ranking ceiling is links, not pages — 11 referral
   sessions in the week to 2026-08-13 — and a score is the one thing a football
   fan will voluntarily paste into a group chat. Sharing location.href unfurled
   the club's generic card, identical whether you scored 2 or 10, so there was
   nothing in the preview worth pasting.
   /iq/<slug>.<iq>.<score>.<total> is an edge-rendered card carrying the club's
   colour, the number and the club's own word for it. Humans who tap it land on
   the CLUB PAGE, not the app — so the loop can produce another share. */
var u=location.href.split('#')[0].split('?')[0];
/* Signed cards convert; ask for a first name ONCE, ever. '-' is the
   "declined" sentinel so cancel is also remembered and never re-asked. */
var pn='';try{pn=(localStorage.getItem('biq_share_name')||'').trim().slice(0,22)}catch(e){}
if(!pn){try{var pna=window.prompt(T('namePrompt','Add your first name to the score card? (optional)'),'');
pn=(pna||'').trim().slice(0,22);localStorage.setItem('biq_share_name',pn||'-')}catch(e){}}
if(pn==='-')pn='';
if(cslug){var t=cslug+'.'+G.iq+'.'+sc+'.'+run.length;
var qp='?n='+encodeURIComponent(name)+'&r='+encodeURIComponent(G.tier);
if(pn)qp+='&p='+encodeURIComponent(pn);
if(badge)qp+='&b='+encodeURIComponent(badge);
if(ccol)qp+='&c='+encodeURIComponent(ccol.replace('#',''));
u=location.origin+'/iq/'+t+qp}
var txt=fmt(T('shareTxt','My {name} IQ is {iq} \u2014 {tier} ({sc}/{n}). Beat that.'),{name:name,iq:G.iq,tier:G.tier,sc:sc,n:run.length});
if(navigator.share){navigator.share({title:fmt(T('quizTitle','{name} quiz'),{name:name}),text:txt,url:u})['catch'](function(){})}
else if(navigator.clipboard){navigator.clipboard.writeText(txt+' '+u).then(function(){sh.textContent=T('copied','Copied \u2713')})}
else{window.prompt(T('copyPrompt','Copy your score'),txt+' '+u)}})
/* Lever 3: the length picker moves OUT of the pre-quiz position and appears
   here instead. Meeting "How many questions?" before a single question is
   spending the highest-attention moment of the session on admin — they typed
   "liverpool quiz" into Google and had already decided. After a round it stops
   being a toll and becomes an offer to someone who now knows if they like it. */
if(lenwrap)lenwrap.hidden=false}
function start(n,from){
/* Only the FIRST start counts as a start. "Play again" and "Keep going" have
   their own events, so clubq-start stays a clean session-level denominator:
   clubq-play/clubq-start = did they engage, clubq-finish/clubq-start = did
   they get to the end. */
if(!rounds&&!started){started=1;tag('clubq-len',n);
/* ⚠️ THE EVENT WAITS FOR A HUMAN; THE QUIZ DOES NOT.
   start() runs unconditionally at the end of this script (see the bq-live
   line), so emitting here counted every JS-executing render as a session —
   including Googlebot's renderer and, verified in the table on 2026-08-21,
   two PageSpeed Insights runs. bqSynthetic() cannot help: it refuses
   navigator.webdriver and localhost, and a crawler's headless Chrome is
   neither. No user-agent blocklist catches a real browser either.
   A gesture does. Rendering stays immediate so the reader sees the quiz at
   once; only the MEASUREMENT waits for evidence that a person is present,
   which makes the denominator robot-proof by construction rather than by
   enumeration. Same shape the taster uses. */
/* ⚠️ bqFire/bqOff, NOT fire/off. The first version of this declared a
   variable named "off" — which is ALREADY module state four hundred lines up,
   the pagination offset in: var run=[],at=0,off=0,...
   var is function-scoped, not block-scoped, so it shadowed the offset across
   the whole of start(), and start() assigns off=from further down. One name,
   two failures:
     - off became a number, so the handler threw "off is not a function", the
       listener never detached, and clubq-start fired on EVERY tap: 30.5
       events per visitor against 1.1 before the change meant to REDUCE
       over-counting.
     - The real offset never reached module scope, so Play again restarted
       from question 0 instead of serving the next batch. A gameplay
       regression, caused by a measurement change.
   Neither showed up in the build: this lives inside a template literal, so
   ESLint never parses it. Found by reading the numbers the instrument
   produced, then catching the TypeError in the live page.
   Prefix anything declared in here. */
/* Belt to bqOff's braces: at most ONE clubq-start per page load whatever the
   listener does. 2026-08-23, two days after the detach fix shipped, one
   visitor still logged 220 starts in four minutes (a cached pre-fix page, most
   likely) and became 20% of the month's starts on one club. A flag cannot be
   stale-cached out of. */
var bqStarted=false;var bqFire=function(){if(bqStarted)return;bqStarted=true;bqev('clubq-start');bqOff()};
var bqOff=function(){
try{root.removeEventListener('pointerdown',bqFire);root.removeEventListener('keydown',bqFire);
root.removeEventListener('touchstart',bqFire)}catch(e){}};
try{root.addEventListener('pointerdown',bqFire,{once:false});
root.addEventListener('keydown',bqFire,{once:false});
root.addEventListener('touchstart',bqFire,{once:false,passive:true})}catch(e){}}
/* ⚠️ NO BACKTICKS OR DOLLAR-BRACES ANYWHERE IN THIS BLOCK — it lives inside a
   template literal, so either one ends the string and the build dies with a
   syntax error pointing at the comment rather than the code.
   The offset parameter is why start() takes two arguments. "Keep going — 30
   more" used to
   call start(20), and start always filled from qs[0] — so a reader who had just
   answered ten questions was handed those same ten again, followed by ten new
   ones. The button promised new material and delivered a replay, which is
   corrosive in exactly the place we are asking someone to stay.
   Now: "Keep going" advances past what has been served, "Play again" replays
   the round just finished (same offset), and a fresh length pick restarts. */
if(from==null)from=0;
off=from;
len=n;res.hidden=true;if(head)head.hidden=false;if(lenwrap)lenwrap.hidden=true;
run=[];sc=0;at=0;streak=0;best=0;
for(var i=from;i<qs.length&&run.length<n;i++){
var q=qs[i];run.push({el:q,got:-1});
var os=q.querySelectorAll('.bq-o');
/* Restore the LETTER on replay. answer() overwrites the chip with a tick or a
   cross, so resetting the class alone would leave a board of ticks on the
   second run through. */
for(var b=0;b<os.length;b++){os[b].disabled=false;os[b].className='bq-o';os[b].removeAttribute('aria-label');var kr=os[b].querySelector('.k');if(kr)kr.textContent='ABCD'.charAt(b)}
var sr=q.querySelector('.bq-sr');if(sr)sr.textContent='';
var w=q.querySelector('.bq-why');if(w)w.hidden=true;
var nx=q.querySelector('.bq-next');if(nx)nx.hidden=true}
show()}
list.addEventListener('click',function(ev){
var o=ev.target.closest?ev.target.closest('.bq-o'):null;
if(o&&!o.disabled){var q=o.closest('.bq-q');answer(q,run[at],+o.getAttribute('data-i'));return}
var nx=ev.target.closest?ev.target.closest('.bq-next'):null;
if(nx){at++;show();
/* ⚠️ ALWAYS BRING THE NEW QUESTION INTO VIEW. This used to scroll only when the
   card had already left the top of the viewport (top<0), which is precisely
   backwards. "Next question →" sits at the BOTTOM of the answered question, so
   the reader is looking at the foot of the card when they click; the next
   question then renders ABOVE that point and, with the card still nominally in
   view, nothing moved. The click appeared to do nothing.
   Clarity scored it exactly that way: "Next question →" is the single most
   dead-clicked element on the club pages by a wide margin, ahead of everything
   else combined. Not a broken handler — a handler that worked invisibly.
   Scrolling unconditionally costs a little motion when the card is already
   framed, and removes an interaction that reads as a dead button. */
/* Scroll what is SHOWN (4 Dec 2026). The first .bq-card is the question card,
   and after the last question finish() hides it and shows the result card, so
   the scroll went to a hidden element and did nothing: the result card's top,
   the score, was left 166-225px above the screen. Its scroll-margin-top in
   BQ_CSS keeps the card clear of the sticky site header. */
var c=res&&!res.hidden?res:root.querySelector('.bq-head .bq-card');
if(c&&c.scrollIntoView){var rmn=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
try{c.scrollIntoView({block:'start',behavior:rmn?'instant':'smooth'})}catch(e){c.scrollIntoView(true)}}}});
var lens=root.querySelectorAll('.bq-len button');
for(var i=0;i<lens.length;i++)lens[i].addEventListener('click',function(e){
var v=+e.currentTarget.getAttribute('data-n');
for(var j=0;j<lens.length;j++)lens[j].setAttribute('aria-pressed',lens[j]===e.currentTarget?'true':'false');
start(v,served>=total?0:served)});
var dl=root.querySelector('.bq-daily');
if(dl&&total>=24){var dtx=dl.querySelector('.bq-dtx');
if(dtx){var dd=new Date();
dtx.appendChild(document.createElement('b')).textContent=fmt(T('todaySet','Today\u2019s {name} set'),{name:name});
dtx.appendChild(document.createTextNode(fmt(T('freshOrder',' \u00b7 {date} \u2014 a fresh order every day'),{date:dd.toLocaleDateString(root.getAttribute('data-lang')||undefined,{day:'numeric',month:'long'})})));
dl.hidden=false}}
/* The ribbon carries its own base text only on 24+ question clubs. On a thin
   one it is empty, so appending " · day 4" produced a dangling fragment
   reading "· day 4 ✓". When there is nothing to append to, the
   streak becomes the ribbon's own label instead. */
var sv=readStreak(),td=bqday();
if(dl&&!daily&&sv&&sv.n>=2&&(sv.d===td||sv.d===td-1)){var dx=dl.querySelector('.bq-dtx');
if(dx){var msg=sv.d===td?fmt(T('dayOk','day {n} \u2713'),{n:sv.n}):fmt(T('dayKeep','day {n} \u2014 keep it going'),{n:sv.n});
if(dx.textContent){dx.appendChild(document.createTextNode(' · '+msg))}
else{dx.appendChild(document.createElement('b')).textContent=T('yourStreak','Your streak');
dx.appendChild(document.createTextNode(' '+msg))}}
dl.hidden=false}
/* Today's earlier result, if any — the light done-state. */
try{var lst=JSON.parse(localStorage.getItem('biq.quiz.last.'+(root.getAttribute('data-slug')||name))||'null');
if(dl&&lst&&lst.d===td&&lst.n){var lx=dl.querySelector('.bq-dtx');
if(lx){var lmsg=fmt(T('earlier','earlier today {sc} of {n}, IQ {iq}'),{sc:lst.sc,n:lst.n,iq:lst.iq});
if(lx.textContent){lx.appendChild(document.createTextNode(' · '+lmsg))}
else{lx.appendChild(document.createElement('b')).textContent=T('youPlayed','You played');lx.appendChild(document.createTextNode(' '+lmsg))}
dl.hidden=false}}}catch(e){}
if(daily){var played=null;try{played=JSON.parse(localStorage.getItem('biq_daily_'+daily)||'null')}catch(e){}
if(played&&typeof played.score==='number'){root.classList.add('bq-live');dailyCard(played.score,total,false);return}}
root.classList.add('bq-live');start(daily?total:Math.min(10,total));
})();