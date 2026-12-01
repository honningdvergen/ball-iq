// mac-pause.mjs — a long, light job steps aside while the Mac is busy.
//
// await waitForMac() before each request or picture. It waits, checking every
// 30 seconds, while someone holds the heavy-job lock, free disk is under 9 GB
// or swap in use is over 7 GB. It never touches the lock. After three hours in
// one wait it gives up and says so.
import { existsSync, statfsSync } from 'fs';
import { execFileSync } from 'child_process';

export const LOCK = '/tmp/hq-gate.lock';
export const MIN_FREE_GB = 9;
export const MAX_SWAP_GB = 7;
export const MAX_WAIT_MINUTES = 180;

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

export const pauses = { count: 0, seconds: 0 };
/**
 * Lock, disk and swap, every time it is called. `giveUp(why)` is called after
 * MAX_WAIT_MINUTES in one wait, and must end the run. `state` is for tests.
 */
export async function waitForMac({ log = console.log, giveUp = (why) => { throw new Error(why); }, state = macState } = {}) {
  let said = null, waited = 0;
  for (;;) {
    const why = pauseReason(state());
    if (!why) { if (said) log(`[${new Date().toISOString()}] going on`); return; }
    if (why !== said) { if (!said) pauses.count++; log(`[${new Date().toISOString()}] paused: ${why}`); said = why; }
    await new Promise((s) => setTimeout(s, 30000));
    pauses.seconds += 30; waited += 30;
    if (waited >= MAX_WAIT_MINUTES * 60) return giveUp(`waited ${MAX_WAIT_MINUTES} minutes: ${why}`);
  }
}
