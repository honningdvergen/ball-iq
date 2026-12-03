// retryableImport.js: a failed question file can be asked for again.
//
// ⚠️ WHY (3 Dec 2026). A browser may keep a module it failed to load in its
// module map, under that URL, and answer every later import() of that URL with
// the same failure and no request. The HTML spec has allowed this, and the
// club tap noted on 2 Dec 2026 (App.jsx, launchClubQuiz) looked like it: a
// second tap after a 404 made no request. The loaders already drop a rejected
// promise so a later call can retry (questions-loader.js, lib/clubData.js), but
// a retry that asks the module map, not the network, can never recover.
//
// ⚠️ NOT REPRODUCED. On 3 Dec 2026 Playwright's WebKit (build 2370) and
// Chromium both fetched the file again on the next import() after a 404 or a
// dropped connection, with or without Vite's modulepreload link, service
// worker blocked. So this is a guard for engines that do keep the failure
// (older Safari is the suspect), not a fix for a failure seen in tests.
//
// THE GUARD. At build time (vite.config.js), each import() of a file below is
// rendered through RETRY_IMPORT_RUNTIME. The first attempt asks for the file's
// own URL, as before. After a failure, the next attempt adds ?retry=N, a new
// URL to the module map, so the browser has to fetch it again. The files are
// data whose only import is the shared react chunk (already loaded, one
// instance), so a second copy under another URL is harmless. Vercel and the
// service worker serve the same file with a query.
//
// Dev and Vitest never see this: the plugin runs only in a build.

// The dynamic imports that get the retry: the question bank, its index, the
// leak table and the club tables (all data, all loaded on demand).
export const RETRYABLE_IMPORT_TARGETS = /\/src\/(?:questions|questions-index|questionConflicts)\.js$|\/src\/data\/(?:clubPacks|legacyClubQuestions)\.js$/;

// The runtime, as one function expression inlined at each import site. It
// takes the absolute URL of the chunk. Failures are counted per URL on
// globalThis, so every import site of the same chunk shares one count.
export const RETRY_IMPORT_RUNTIME =
  '(function(u){var g=globalThis,f=g.__biqImportFails||(g.__biqImportFails={}),n=f[u]|0;' +
  'return import(n?u+(u.indexOf("?")<0?"?":"&")+"retry="+n:u).then(function(m){return m},function(e){f[u]=n+1;throw e})})';

export function retryableImportPlugin() {
  return {
    name: 'retryable-import',
    apply: 'build',
    // Rollup puts the chunk's relative path between left and right. new URL(...,
    // import.meta.url) makes it absolute, so the import resolves the same from
    // the runtime as from the chunk that asked.
    renderDynamicImport({ targetModuleId }) {
      if (!targetModuleId || !RETRYABLE_IMPORT_TARGETS.test(targetModuleId.replace(/\\/g, '/'))) return null;
      return { left: `${RETRY_IMPORT_RUNTIME}(new URL(`, right: ',import.meta.url).href)' };
    },
  };
}
