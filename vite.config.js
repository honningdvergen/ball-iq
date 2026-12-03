import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { sentryVitePlugin } from '@sentry/vite-plugin'
import { execSync } from 'node:child_process'
import { writeFileSync, readFileSync, readdirSync, rmSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { retryableImportPlugin } from './src/lib/retryableImport.js'

// Capture the short git SHA at build time and inject it as VITE_GIT_SHA so
// Sentry events carry a release tag matching the actual code on production.
// Falls back to 'unknown' if git is missing (e.g., Docker build without .git).
let gitSha = 'unknown'
try {
  gitSha = execSync('git rev-parse --short HEAD').toString().trim()
} catch {}

// Tiny plugin: emits dist/version.json at build close so the deployed app
// can poll it from the client and detect when a new build has rolled out.
// Pairs with src/VersionBanner.jsx which compares the bundled VITE_GIT_SHA
// against the live /version.json sha. Vercel serves /version.json no-cache
// (per vercel.json) so polling always sees the freshest deploy state.
function versionJsonPlugin(sha) {
  return {
    name: 'version-json',
    apply: 'build',
    closeBundle() {
      const payload = { sha, builtAt: new Date().toISOString() }
      writeFileSync(resolve('dist', 'version.json'), JSON.stringify(payload))
    },
  }
}

// SOURCE-MAP SAFETY NET (2026-07-11 full-medical finding, High):
// map deletion used to live ONLY inside sentryVitePlugin's
// filesToDeleteAfterUpload — which never fires when the plugin is disabled
// (no token) OR when the upload fails (invalid token — observed on Vercel:
// Sentry receives events but shows minified names, and maps still shipped).
// Production served full sourcesContent maps: the complete readable App.jsx
// AND the entire question bank with answers. Deletion is now UNCONDITIONAL
// and runs in a dedicated plugin placed AFTER sentryVitePlugin, so a
// successful Sentry upload still happens first when the token works.
function stripSourcemapsPlugin() {
  return {
    name: 'strip-sourcemaps-always',
    apply: 'build',
    closeBundle() {
      const assets = resolve('dist', 'assets')
      if (!existsSync(assets)) return
      let n = 0
      for (const f of readdirSync(assets)) {
        if (f.endsWith('.map')) { rmSync(resolve(assets, f)); n++ }
      }
      console.log(`[sourcemap-safety] deleted ${n} .map files from dist/assets (unconditional)`)
    },
  }
}

// /play cold start used to burn a full extra round-trip: GameRoot.jsx is
// lazy, so the browser only discovers the chunk URL after downloading and
// executing the entry bundle (main.jsx kicks the import at module-eval, but
// by then the RTT is already spent). This plugin resolves the hashed
// GameRoot chunk from the bundle graph at build time and injects a tiny
// inline <script> that appends <link rel="modulepreload"> during HTML parse,
// starting the chunk fetch in parallel with the entry bundle. A static
// <link> tag is deliberately NOT used: it would make every marketing
// visitor at / download the game bundle, breaking the front-door guarantee
// in main.jsx ("marketing visitors never download the game bundle"). The
// script mirrors main.jsx's routing — it skips only plain browser tabs on
// / and / (the front door); native + PWA + every game path
// preload. Degrades gracefully: if the chunk isn't in the bundle (renamed,
// inlined, future refactor), nothing is injected and the build proceeds.
// Runs at closeBundle, resolving the chunk off disk rather than from the
// bundle graph: transformIndexHtml's ctx.bundle does not carry the lazy chunk
// at the point the HTML is transformed, so a graph lookup silently finds
// nothing and injects nothing (shipped that way once — green build, zero
// effect). It THROWS when the chunk is missing rather than warning: a preload
// that quietly stops working is indistinguishable from one that never worked.
// The chunk name is stable because GameRoot.jsx is the lazy entry (main.jsx).
function preloadGameRootPlugin() {
  return {
    name: 'preload-gameroot',
    apply: 'build',
    async closeBundle() {
      const assets = resolve('dist', 'assets')
      const indexHtml = resolve('dist', 'index.html')
      if (!existsSync(assets) || !existsSync(indexHtml) || process.env.VITEST) return
      const file = readdirSync(assets).find((f) => /^GameRoot-.*\.js$/.test(f))
      if (!file) {
        throw new Error(
          '[preload-gameroot] no GameRoot-*.js in dist/assets — the lazy entry was renamed or inlined. ' +
          'Update this plugin (or delete it) rather than shipping a dead preload.',
        )
      }
      // Marketing gets the mirror treatment (perf critique 2026-08-30: lab
      // LCP 4.0s at / — the hero text waits on entry bundle → THEN the lazy
      // marketing chunk, a full serial RTT). Same throw discipline. The
      // front door (FrontDoor.jsx) replaced the Scouting Report on 2026-09-03.
      const mktFile = readdirSync(assets).find((f) => /^FrontDoor-.*\.js$/.test(f))
      if (!mktFile) {
        throw new Error(
          '[preload-gameroot] no FrontDoor-*.js in dist/assets — the lazy entry was renamed or inlined. ' +
          'Update this plugin (or delete it) rather than shipping a dead preload.',
        )
      }
      // Injected as a script, not a static <link>: a static tag would make every
      // marketing visitor at / download the game bundle, breaking main.jsx's
      // "marketing visitors never download the game bundle" guarantee. Mirrors
      // main.jsx routing — skips only plain browser tabs on the marketing paths.
      // Native detection must NOT rely on protocol alone: Android sets
      // androidScheme:'https' (capacitor.config.json), so capacitor: catches iOS
      // only. index.html adds .native-app before this runs on both platforms.
      const js =
        '(function(){try{' +
        "var native=location.protocol==='capacitor:'" +
        "||document.documentElement.classList.contains('native-app')" +
        '||!!(window.Capacitor&&Capacitor.isNativePlatform&&Capacitor.isNativePlatform());' +
        "var standalone=(window.matchMedia&&matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true;" +
        'var p=location.pathname;' +
        "var mkt=(p==='/')&&!native&&!standalone;" +
        "var l=document.createElement('link');l.rel='modulepreload';" +
        `l.href=mkt?${JSON.stringify('/assets/' + mktFile)}:${JSON.stringify('/assets/' + file)};l.crossOrigin='';` +
        'document.head.appendChild(l);' +
        '}catch(e){}})();'
      let html = readFileSync(indexHtml, 'utf8')
      if (!html.includes('</head>')) throw new Error('[preload-gameroot] no </head> in dist/index.html')
      html = html.replace('</head>', `<script>${js}</script>\n</head>`)

      // THE STATIC SITE HEADER FOR BROWSER BOOTS (2026-09-04). PageSpeed's LCP
      // element on /play?game=footle is the header's search field, and on
      // /play the header is React — so nothing above the fold paints until
      // the 183 KB game chunk has arrived AND executed (lab LCP 6.0s, FCP
      // 1.2s). The generated pages already ship this exact header as static
      // HTML from scripts/seo/shell.mjs; the app's index.html now does too,
      // outside #root, with the shell CSS inline so it paints from the first
      // bytes. SiteHeader.jsx removes it in a layout effect the moment the
      // React header mounts, so there is never a frame with two. Hidden for
      // native and installed PWAs, which keep their own chrome.
      const [{ shellHeader, SHELL_CSS }, { rootCss }, { SITE }] = await Promise.all([
        import('./scripts/seo/shell.mjs'),
        import('./src/design/tokens.js'),
        import('./scripts/seo/content.mjs'),
      ])
      const staticHead =
        `<style id="biq-static-head-css">${rootCss()}${SHELL_CSS}` +
        // FIXED, not in flow (2026-10-04). In flow it pushed #root down 57px
        // until SiteHeader removed it, and the lazy FrontDoor/GameRoot chunk
        // means React commits an empty Suspense frame first: #root then jumped
        // 57px -> 0 on the swap. Lighthouse scored that as CLS 0.069 on / and
        // /play (field CLS is 0 only because most visits are warm). As an
        // overlay the React header lands on exactly the same pixels and
        // nothing below it moves.
        '#biq-static-head{position:fixed;top:0;left:0;right:0;z-index:100}' +
        '#biq-static-head .fd-head{font-family:var(--font);color:var(--tx)}' +
        '#biq-static-head a{color:inherit;text-decoration:none}' +
        'html.native-app #biq-static-head{display:none}' +
        '@media (display-mode: standalone){#biq-static-head{display:none}}</style>' +
        `<div id="biq-static-head">${shellHeader(SITE, '')}</div>` +
        // Removed, not just hidden, wherever the app has its own chrome: the
        // native shell (cap sync ships this same index.html), and iOS
        // home-screen apps, which report navigator.standalone rather than the
        // display-mode media query.
        "<script>try{if(navigator.standalone===true||location.protocol==='capacitor:'||document.documentElement.classList.contains('native-app')){var h=document.getElementById('biq-static-head');if(h)h.remove();var c=document.getElementById('biq-static-head-css');if(c)c.remove()}}catch(e){}</script>"
      if (!html.includes('<div id="root"')) throw new Error('[preload-gameroot] no <div id="root"> in dist/index.html')
      html = html.replace('<div id="root"', staticHead + '\n    <div id="root"')
      writeFileSync(indexHtml, html)
      console.log(`[preload-gameroot] injected modulepreload for /assets/${file} (game) + /assets/${mktFile} (marketing), and the static site header`)
    },
  }
}

// Build output tuning. The app is one large App.jsx (~1.4MB raw with the
// question bank), so splitting vendor dependencies into their own cacheable
// chunks means a code-only change doesn't invalidate the React/Supabase
// bundle in the browser cache on the next visit.
export default defineConfig(async ({ command }) => {
  // Question-bank size, injected as VITE_QB_COUNT so the marketing home can
  // show the real count without bundling the 1.3MB bank into its chunk; it
  // re-derives on every build so the number can never drift stale. DYNAMIC
  // import on purpose: a static `import { QB }` at the top makes questions.js
  // a watched config dependency, so every question-batch edit restarted the
  // dev server instead of hot-reloading (reproduced). Dynamic import stays
  // out of the config watch graph.
  const { QB } = await import('./src/questions.js')

  return {
  plugins: [
    react(),
    // A failed question file can be fetched again (src/lib/retryableImport.js).
    retryableImportPlugin(),
    versionJsonPlugin(gitSha),
    preloadGameRootPlugin(),
    // Sentry: debug IDs in EVERY build, source-map upload when there is a token.
    // Production builds on Vercel set SENTRY_AUTH_TOKEN; org/project slugs
    // accept env overrides so the user can adjust without code changes.
    //
    // ⚠️ THE PLUGIN IS NO LONGER SWITCHED OFF WHEN THE TOKEN IS MISSING
    // (25 Nov 2026). It used to be (`disable: !SENTRY_AUTH_TOKEN`), and the
    // phone apps are built on a Mac whose shell has no token: every native
    // build shipped chunks with no debug ID and no uploaded map, so every
    // crash from the apps reached Sentry as `qh (GameRoot-rI6VOHGA.js:94)`
    // ("frames have no debug ID", BALL-IQ-3T, -38, -36). Without a token the
    // plugin now still stamps each chunk with its debug ID and only skips the
    // upload (it says so in two warning lines; it never fails the build).
    //   What that buys: (1) the bytes, and so the hashed file names, no longer
    // depend on whether a token was in the shell (react-DghaKJPf.js without
    // the stamp, react-CTFiP4E1.js with it, on the same tree), so
    // scripts/preflight-release.mjs compares like with like and the Home
    // budget counts the same bytes on a Mac, in CI and on Vercel; (2) a debug
    // ID is a hash of the chunk's own code, and the same tree built twice
    // gives the same bytes (checked: 115 of 115 chunks). So a native build
    // made without the token can still be made readable afterwards: the same
    // commit, the same .env.local, the same build with SENTRY_AUTH_TOKEN set
    // uploads maps under the very IDs the shipped chunks carry. Chunks that
    // hold data regenerated by date (the Footle practice list) come out
    // different on another day and stay unreadable.
    //   For readable crashes from a release, the build that feeds `cap sync`
    // needs SENTRY_AUTH_TOKEN in its shell environment, nothing else. Maps
    // from Vercel never fit a native build: the commit's short SHA is baked
    // into the react chunk, and Vercel's is 7 characters where a Mac's is 8.
    //   `vite` (the dev server) without a token keeps the plugin off, as before.
    sentryVitePlugin({
      // Org slug MUST match the token's org — sentry-cli hard-errors on any
      // mismatch ("Two different org values supplied"), which failed the
      // 2026-07-13 prod build the moment the long-dead token was fixed
      // (env var had been misspelled ENTRY_AUTH_TOKEN since May 6).
      org: process.env.SENTRY_ORG || 'alexander-bryn-olsen',
      project: process.env.SENTRY_PROJECT || 'ball-iq',
      authToken: process.env.SENTRY_AUTH_TOKEN,
      release: { name: gitSha },
      disable: command !== 'build' && !process.env.SENTRY_AUTH_TOKEN,
      // The plugin reports its own usage to Sentry by default. A build with no
      // token must not talk to Sentry at all.
      telemetry: !!process.env.SENTRY_AUTH_TOKEN,
      // Upload problems must WARN, never fail the deploy — observability
      // tooling may not block shipping (it already cost us one prod build).
      errorHandler(err) { console.warn('[sentry-plugin] upload failed (non-fatal):', err?.message || err) },
      // Sprint #73 OO5: delete .map files after upload so they don't ship
      // to Vercel and become publicly fetchable at /assets/<hash>.js.map.
      // The plugin strips the inline sourceMappingURL comment regardless,
      // but the files themselves used to remain in dist/ — guessable
      // filename = source code leak. Now Sentry holds the only copy.
      sourcemaps: {
        filesToDeleteAfterUpload: ['./dist/assets/*.map'],
      },
    }),
    // MUST stay after sentryVitePlugin — see comment on the plugin.
    stripSourcemapsPlugin(),
  ],
  define: {
    // Sentry's documented tree-shaking flag: drops the SDK's own debug logging
    // (what `debug: true` would print, and nothing sets that). 5 KB of Home's
    // eager JS, measured 24 Nov 2026 on SDK 10.76.2: main 120 KB to 115 KB.
    // Set to true for one local build if the SDK ever has to explain itself.
    __SENTRY_DEBUG__: false,
    'import.meta.env.VITE_GIT_SHA': JSON.stringify(gitSha),
    // One version, from package.json (kept equal to MARKETING_VERSION). About
    // showed a hardcoded "1.1.0" on the web for months (review 2026-09-06, B5).
    'import.meta.env.VITE_APP_VERSION': JSON.stringify(JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')).version),
    'import.meta.env.VITE_QB_COUNT': JSON.stringify(QB.length),
  },
  build: {
    target: 'es2020',
    cssCodeSplit: true,
    // Source maps: required for Sentry to translate minified stacks back to
    // readable file:line. 'hidden' emits the .map files for the Sentry upload
    // but writes NO sourceMappingURL comment into the bundles — so shipped JS
    // never advertises map URLs even if a map were to slip through. (Also
    // rotates all chunk hashes vs the 'true' era, orphaning any previously
    // CDN-cached map URLs.) stripSourcemapsPlugin deletes the files post-build.
    sourcemap: 'hidden',
    // dist/.vite/manifest.json — gen-seo-pages.mjs reads it to place the
    // Footle island's hashed script and stylesheet on /football-wordle/.
    manifest: true,
    rollupOptions: {
      // The app (index.html) plus one small island per daily game, mounted by
      // gen-seo-pages.mjs into its static page: /football-wordle/,
      // /transfer-trail/, /mystery-player/ (src/islands/*.jsx).
      input: {
        main: new URL('./index.html', import.meta.url).pathname,
        footle: new URL('./src/islands/footle.jsx', import.meta.url).pathname,
        trail: new URL('./src/islands/trail.jsx', import.meta.url).pathname,
        mystery: new URL('./src/islands/mystery.jsx', import.meta.url).pathname,
      },
      output: {
        manualChunks: {
          // React + ReactDOM live together and change rarely — one stable chunk.
          react: ['react', 'react-dom'],
          // Supabase SDK is ~130KB minified — isolate so app-only changes
          // don't invalidate it in the HTTP cache on subsequent visits.
          supabase: ['@supabase/supabase-js'],
        },
      },
    },
  },
  }
})
