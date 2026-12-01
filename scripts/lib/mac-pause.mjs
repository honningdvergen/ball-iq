// mac-pause.mjs — a long, light job steps aside while the Mac is busy.
//
// await waitForMac() before each request or picture. It waits, checking every
// 30 seconds, while someone holds the heavy-job lock, free disk is under 9 GB
// or swap in use is over 7 GB. It never touches the lock.
import { existsSync, statfsSync } from 'fs';
import { execFileSync } from 'child_process';

export const LOCK = '/tmp/hq-gate.lock';
export const MIN_FREE_GB = 9;
export const MAX_SWAP_GB = 7;

export function macState() {
  const d = statfsSync('/System/Volumes/Data');
  const freeGb = (d.bavail * d.bsize) / 2 ** 30;
  const used = /used = ([\d.]+)M/.exec(execFileSync('/usr/sbin/sysctl', ['-n', 'vm.swapusage'], { encoding: 'utf8' }));
  // An unreadable number pauses the job; it never passes as "fine".
  return { lock: existsSync(LOCK), freeGb, swapGb: used ? Number(used[1]) / 1024 : Infinity };
}
export function pauseReason(s) {
  if (s.lock) return 'the heavy-job lock is held';
  if (!(s.freeGb >= MIN_FREE_GB)) return `${s.freeGb.toFixed(1)} GB of disk free`;
  if (!(s.swapGb <= MAX_SWAP_GB)) return `${s.swapGb.toFixed(1)} GB of swap used`;
  return null;
}

let checked = 0;
export const pauses = { count: 0, seconds: 0 };
export async function waitForMac(log = console.log) {
  // The lock is looked at every time; disk and swap at most every 30 seconds.
  if (Date.now() - checked < 30000 && !existsSync(LOCK)) return;
  let said = null;
  for (;;) {
    const why = pauseReason(macState());
    checked = Date.now();
    if (!why) { if (said) log(`[${new Date().toISOString()}] going on`); return; }
    if (why !== said) { if (!said) pauses.count++; log(`[${new Date().toISOString()}] paused: ${why}`); said = why; }
    await new Promise((s) => setTimeout(s, 30000));
    pauses.seconds += 30;
  }
}
