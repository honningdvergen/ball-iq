// Capture script for Impeccable groundwork batch 4.
// Run from the repository root, after `npm run build`:
//   node docs/impeccable-groundwork/capture-batch-4.mjs
// One screen only:  BIQ_ONLY=<screen> node docs/impeccable-groundwork/capture-batch-4.mjs
// One width only:   BIQ_WIDTHS=320 node docs/impeccable-groundwork/capture-batch-4.mjs
// Output: docs/impeccable-groundwork/out/batch-4/<screen>-<state>-<width>.png
//         and measurements-batch-4.json beside them (out/ is git-ignored).
// The states for each screen live in lib/batch-4/<screen>.mjs, and the
// shared server, network mocks, clock and measuring live in lib/harness.mjs.
// See batch-4-*.md for what each state is and why.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { runBatch } from './lib/harness.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const dir = path.join(here, 'lib', 'batch-4');
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.mjs')).sort();
const states = [];
for (const f of files) {
  const mod = await import(pathToFileURL(path.join(dir, f)).href);
  states.push(...mod.states);
}
await runBatch({ batch: 4, states });
