#!/usr/bin/env node
// THE LAPSED SIGNED-IN SESSION, REPRODUCED (9 Dec 2026; Sentry BALL-IQ-3V,
// 3W, 3X, 36, 37, 39). Kept so the fix can be proved again.
//
// What production showed (two real players on 1.9.2, both Android): the
// token refresh POST failed while the phone was off the network, the network
// came back, and within the next minute every read and write went out with
// the anon key as its bearer. PostgREST answered 401 / 42501 "permission
// denied", while the screen still showed the player signed in.
//
// The mechanism, from @supabase/auth-js 2.111: with the access token expired
// and the refresh failing, getSession() answers "no session", and
// supabase-js's fetch wrapper then sends the anon key instead of the user's
// token. auth-js also caches a failed refresh for 60 s
// (REFRESH_FAILURE_COOLDOWN_MS), so even after the network is back no new
// /token call goes out for up to a minute, and every request in that minute
// goes out as anon.
//
// Nothing here reaches production: every Supabase request is answered by a
// stub, every other outside request is aborted, WebSockets are refused, and
// the session is a made-up one. Run against a built dist:
//
//   node scripts/repro-lapsed-session.mjs [distDir] [--shots DIR] [--only a,b]
//
// Scenarios:
//   boot      expired session on disk, refresh fails on the network
//   back      ...then the network returns (token endpoint answers): within
//             the cooldown, and after it
//   midway    token expires while the app is open, refresh failing
//   signout   lapsed, the player taps Sign out, then the network returns
//   dead      expired session, the server refuses the refresh token
//
// "anonDataRequests" counts data requests (rest/functions/storage) sent with
// the anon key while a session was stored and the player was shown signed
// in. Before the fix it is above zero; after it, zero.

import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { webkit } from 'playwright'

const args = process.argv.slice(2)
const shotsIdx = args.indexOf('--shots')
const SHOTS = shotsIdx >= 0 ? args[shotsIdx + 1] : null
const onlyIdx = args.indexOf('--only')
const ONLY = onlyIdx >= 0 ? args[onlyIdx + 1].split(',') : null
const positional = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--shots' && args[i - 1] !== '--only')
const distDir = path.resolve(positional[0] || 'dist')
const WIDTH = Number(process.env.WIDTH || 393)

const USER_ID = '0b1e55ed-0000-4000-8000-00000000c0de'
const STORAGE_KEY = 'sb-blcisypmngimqkwxrrdm-auth-token'
const SUPA = 'https://blcisypmngimqkwxrrdm.supabase.co'

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.txt': 'text/plain', '.xml': 'application/xml', '.webmanifest': 'application/manifest+json' }
function serve(dir) {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const u = decodeURIComponent(new URL(req.url, 'http://x').pathname)
      let f = path.join(dir, u)
      if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html')
      if (!fs.existsSync(f)) {
        if (path.extname(u)) { res.writeHead(404); res.end(); return }
        f = path.join(dir, 'index.html')
      }
      res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' })
      fs.createReadStream(f).pipe(res)
    })
    srv.listen(0, '127.0.0.1', () => resolve(srv))
  })
}

const b64u = (o) => Buffer.from(JSON.stringify(o)).toString('base64url')
function fakeJwt(expSec) {
  return `${b64u({ alg: 'HS256', typ: 'JWT' })}.${b64u({ sub: USER_ID, role: 'authenticated', aud: 'authenticated', exp: expSec })}.c2lnbmF0dXJl`
}
const USER = {
  id: USER_ID, aud: 'authenticated', role: 'authenticated', email: 'lapsed@example.test',
  user_metadata: { username: 'lapsed_tester' }, app_metadata: { provider: 'email' },
  created_at: '2026-06-01T10:00:00Z',
}
function sessionBlob(expiresAtSec, refresh = 'refresh-1') {
  return { access_token: fakeJwt(expiresAtSec), token_type: 'bearer', expires_in: 3600, expires_at: expiresAtSec, refresh_token: refresh, user: USER }
}
const PROFILE_ROW = { id: USER_ID, username: 'Sam Server', avatar_id: 'c05', avatar_url: null, total_score: 140, games_played: 22, correct_answers: 140, xp: 900, stats: {}, onboarded_at: '2026-06-01T10:05:00Z' }
const GAME_STATE = { user_id: USER_ID, daily_scores: {}, daily_wrong_answers: {}, daily_all_answers: {}, wordle_state: {}, login_streak: { streak: 3, lastDay: 0, best: 5 } }

async function run(name, browser, base, opts) {
  const ctx = await browser.newContext({ viewport: { width: WIDTH, height: 852 }, deviceScaleFactor: 2, serviceWorkers: 'block' })
  const nowSec = Math.floor(Date.now() / 1000)
  const seed = {
    biq_consent_analytics: 'denied', biq_onboarded: '1', biq_first_tip_shown: '1', 'biq-splash': 'shown', biq_sample_card_dismissed: '1',
    [STORAGE_KEY]: JSON.stringify(sessionBlob(nowSec + opts.expiresIn)),
    [`biq_profile_row_${USER_ID}`]: JSON.stringify({ username: 'Sam Cached', avatar_id: 'c05', total_score: 140, games_played: 22, correct_answers: 140, onboarded_at: '2026-06-01T10:05:00Z' }),
  }
  await ctx.addInitScript((s) => {
    if (sessionStorage.getItem('__seeded')) return
    sessionStorage.setItem('__seeded', '1')
    for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v)
    localStorage.removeItem('ballIQ_guestMode')
  }, seed)
  await ctx.addInitScript(() => {
    Object.defineProperty(navigator, 'standalone', { get: () => true })
    window.__biqEvents = []
    for (const e of ['biq:session-back', 'biq:session-expired', 'biq:hydrated']) {
      window.addEventListener(e, (ev) => window.__biqEvents.push({ e, at: Date.now(), detail: ev.detail && typeof ev.detail === 'object' ? Object.keys(ev.detail) : null }))
    }
    // Realtime must never open a socket to production with a made-up token:
    // a socket that never connects.
    class FakeWS { constructor(u) { this.url = String(u); this.readyState = 0 } send() {} close() { this.readyState = 3 } addEventListener() {} removeEventListener() {} }
    FakeWS.CONNECTING = 0; FakeWS.OPEN = 1; FakeWS.CLOSING = 2; FakeWS.CLOSED = 3
    window.WebSocket = FakeWS
  })

  const log = { token: [], data: [], console42501: 0, consoleHeldBack: 0 }
  let tokenMode = opts.tokenMode   // 'network' | 'ok' | 'dead'
  const page = await ctx.newPage()
  page.on('console', (m) => {
    const t = m.text()
    if (/42501/.test(t)) { log.console42501++; if (process.env.SHOW42501) console.error('[42501]', t.slice(0, 400)) }
    if (/NoLiveSessionError|held back/i.test(t)) log.consoleHeldBack++
  })
  page.on('pageerror', (e) => { log.pageErrors = (log.pageErrors || 0) + 1; log.lastPageError = String(e).slice(0, 200) })

  await ctx.route('**/*', async (route) => {
    const req = route.request()
    const url = new URL(req.url())
    if (url.hostname === '127.0.0.1') return route.continue()
    if (url.origin !== SUPA) return route.abort()
    if (url.pathname.startsWith('/auth/v1/token')) {
      log.token.push({ at: Date.now(), mode: tokenMode })
      if (tokenMode === 'network') return route.abort('internetdisconnected')
      if (tokenMode === 'dead') return route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ code: 'refresh_token_not_found', error_code: 'refresh_token_not_found', msg: 'Invalid Refresh Token: Refresh Token Not Found' }) })
      const s = sessionBlob(Math.floor(Date.now() / 1000) + 3600, 'refresh-2')
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(s) })
    }
    if (url.pathname.startsWith('/auth/v1/')) return route.fulfill({ status: 200, contentType: 'application/json', body: '{}' })
    const h = req.headers()
    const anon = !h.authorization || h.authorization === `Bearer ${h.apikey}`
    log.data.push({ at: Date.now(), path: url.pathname, method: req.method(), anon })
    if (anon && process.env.SHOW42501) console.error('[anon]', req.method(), url.pathname + url.search.slice(0, 120))
    if (anon) {
      const table = url.pathname.split('/').pop()
      return route.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ code: '42501', details: null, hint: null, message: `permission denied for table ${table}` }) })
    }
    if (req.method() === 'GET') {
      const table = url.pathname.split('/').pop()
      const body = table === 'profiles' ? [PROFILE_ROW] : table === 'user_game_state' ? [GAME_STATE] : []
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) })
    }
    return route.fulfill({ status: 200, contentType: 'application/json', body: 'null' })
  })

  const t0 = Date.now()
  await page.goto(base + '/', { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(opts.settle || 9000)
  const out = { name }
  const snap = async (label) => {
    const st = await page.evaluate(() => ({
      guestFlag: localStorage.getItem('ballIQ_guestMode'),
      stored: !!localStorage.getItem('sb-blcisypmngimqkwxrrdm-auth-token'),
      events: window.__biqEvents.map((x) => x.e),
      text: document.body.innerText.slice(0, 4000),
    }))
    return {
      label,
      tokenCalls: log.token.length,
      dataRequests: log.data.length,
      anonDataRequests: log.data.filter((d) => d.anon).length,
      anonPaths: [...new Set(log.data.filter((d) => d.anon).map((d) => d.path))],
      userDataRequests: log.data.filter((d) => !d.anon).length,
      console42501: log.console42501,
      consoleHeldBack: log.consoleHeldBack,
      storedSession: st.stored,
      guestFlag: st.guestFlag,
      showsCachedName: /Sam Cached/.test(st.text),
      showsServerName: /Sam Server/.test(st.text),
      showsWelcomeBack: /Welcome back\. Sign in/.test(st.text),
      events: st.events,
      secs: Math.round((Date.now() - t0) / 1000),
    }
  }
  const shot = async (label) => {
    if (!SHOTS) return
    fs.mkdirSync(SHOTS, { recursive: true })
    await page.screenshot({ path: path.join(SHOTS, `${name}-${label}-${WIDTH}.png`) })
  }
  const nudge = async () => {
    // The phone coming back: what Android and iOS fire when the network
    // returns and the app is in front.
    await page.evaluate(() => { window.dispatchEvent(new Event('online')); document.dispatchEvent(new Event('visibilitychange')) })
  }

  if (name === 'boot') {
    out.after = await snap('after boot, refresh failing')
    await shot('home')
  } else if (name === 'back') {
    out.offline = await snap('offline')
    tokenMode = 'ok'
    await page.waitForTimeout(16000)   // past useAuth's 15 s throttle
    await nudge()
    await page.waitForTimeout(4000)
    out.withinCooldown = await snap('network back, inside the 60 s cooldown')
    await shot('within-cooldown')
    await page.waitForTimeout(80000)   // cooldown over, next auto-refresh tick
    await nudge()
    await page.waitForTimeout(6000)
    out.afterCooldown = await snap('after the cooldown')
    await shot('recovered')
  } else if (name === 'midway') {
    out.start = await snap('token still live')
    await page.waitForTimeout(opts.expiresIn * 1000 + 8000 - (Date.now() - t0))
    await nudge()
    // The refresh is retried for up to 30 s; requests wait for it, then go.
    await page.waitForTimeout(40000)
    await nudge()
    await page.waitForTimeout(5000)
    out.afterExpiry = await snap('token expired while open, refresh failing')
    await shot('after-expiry')
  } else if (name === 'signout') {
    // Sign out while lapsed (the 1.9.3 review, 9 Dec 2026): the server cannot
    // take it, so the phone must forget the session itself, send nothing as
    // anon, and stay signed out when the network returns.
    out.before = await snap('lapsed, before sign-out')
    const mark = log.data.length
    await page.getByRole('button', { name: /settings/i }).first().click()
    await page.waitForTimeout(1500)
    await page.locator('.settings-row.danger', { hasText: 'Sign out' }).first().click()
    await page.waitForTimeout(800)
    await page.getByRole('dialog').getByRole('button', { name: 'Sign out' }).click()
    await page.waitForTimeout(5000)
    out.afterTap = await snap('5 s after tapping Sign out, network still down')
    out.afterTap.anonSinceTap = log.data.slice(mark).filter((d) => d.anon).length
    await shot('after-signout')
    tokenMode = 'ok'
    await page.waitForTimeout(70000)
    await nudge()
    await page.waitForTimeout(6000)
    out.networkBack = await snap('network back, 76 s after the tap')
    out.networkBack.anonSinceTap = log.data.slice(mark).filter((d) => d.anon).length
    out.networkBack.userDataSinceTap = log.data.slice(mark).filter((d) => !d.anon).length
    await shot('signout-network-back')
  } else if (name === 'dead') {
    out.after = await snap('refresh refused')
    await shot('signed-out')
  }
  await ctx.close()
  return out
}

const SCEN = {
  // auth-js retries a failing refresh for up to 30 s before giving up, and
  // requests wait for it: the lapsed state starts after that.
  boot: { expiresIn: -3600, tokenMode: 'network', settle: 40000 },
  back: { expiresIn: -3600, tokenMode: 'network', settle: 40000 },
  midway: { expiresIn: 100, tokenMode: 'network', settle: 6000 },
  dead: { expiresIn: -3600, tokenMode: 'dead' },
  signout: { expiresIn: -3600, tokenMode: 'network', settle: 40000 },
}

const srv = await serve(distDir)
const base = `http://127.0.0.1:${srv.address().port}`
const browser = await webkit.launch({ executablePath: process.env.HOME + '/Library/Caches/ms-playwright/webkit-2359/pw_run.sh' })
const results = []
try {
  for (const [name, opts] of Object.entries(SCEN)) {
    if (ONLY && !ONLY.includes(name)) continue
    results.push(await run(name, browser, base, opts))
  }
} finally {
  await browser.close()
  srv.close()
}
console.log(JSON.stringify(results, null, 2))
