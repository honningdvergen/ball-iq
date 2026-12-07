import { describe, it, expect } from "vitest";
import fs from "node:fs";
import { WORDLE_ANSWER_POOL, WORDLE_ANSWER_LOG } from "../../src/lib/wordle.js";
import { TRAIL_PLAYERS, TRAIL_ANSWER_LOG } from "../../src/lib/trail.js";
import dailyLog from "../../src/data/dailyLog.js";
import { QB } from "../../src/questions.js";

// Names shown on Ball IQ's marketing slides (per-mode end slides, 7 Dec 2026).
// A slide shows a played board, so if one of these ever became a real answer,
// every post carrying that slide would give a future daily away. Asked for by
// the chief marketer session; picks and checks in
// ~/ball-iq-audit/2026-12-06/marketing/modes-safe-check/MODES_SAFE.md.
// To use one of these names in a game later, first retire the slides that
// show it, then remove it here.

const FOOTLE_DEMO = ["BOOGERS", "CARBONE", "BREVETT", "DOSSENA"];
const TRAIL_DEMO = /chamakh/i;
const MYSTERY_SHOWN = { id: "Q10560", day: 16 }; // Freddie Ljungberg, Mystery #16

const read = (p) => JSON.parse(fs.readFileSync(new URL(`../../${p}`, import.meta.url), "utf8"));
const FIRST_FUTURE_DAY = Math.round(Date.UTC(2026, 11, 6) / 86400000); // 6 Dec 2026

describe("names reserved for marketing slides", () => {
  it("keeps the Footle demo words out of every Footle answer", () => {
    const pub = read("public/data/footle.json").days;
    for (const w of FOOTLE_DEMO) {
      expect(WORDLE_ANSWER_POOL, w).not.toContain(w);
      expect(WORDLE_ANSWER_LOG, w).not.toContain(w);
      expect(pub, w).not.toContain(w);
    }
  });

  it("keeps the Footle demo names off every scheduled Daily 7 day from 6 Dec 2026", () => {
    const byId = new Map(QB.map((q) => [q.id, q]));
    const re = new RegExp(`\\b(${FOOTLE_DEMO.join("|")})\\b`, "i");
    const logs = [dailyLog, read("public/data/daily7.json")];
    for (const log of logs) {
      log.days.forEach((ids, i) => {
        if (log.anchor + i < FIRST_FUTURE_DAY) return;
        for (const id of ids) {
          const q = byId.get(id);
          if (!q) continue;
          const text = [q.q, ...(q.o || []), q.hint || "", q.why || ""].join(" ");
          expect(re.test(text), `${id} on Daily 7 day ${i + 1}`).toBe(false);
        }
      });
    }
  });

  it("keeps Marouane Chamakh off the Transfer Trail roster", () => {
    expect(TRAIL_PLAYERS.filter((p) => p && TRAIL_DEMO.test(p.display.join(" ")))).toEqual([]);
    const keys = [...TRAIL_ANSWER_LOG, ...read("public/data/trail.json").days];
    expect(keys.filter((k) => TRAIL_DEMO.test(String(k)))).toEqual([]);
  });

  it("never brings Freddie Ljungberg back to Mystery Player after #16", () => {
    for (const days of [read("src/data/mysterySchedule.json"), read("public/data/mystery.json").days]) {
      const at = days.map((id, i) => (id === MYSTERY_SHOWN.id ? i + 1 : 0)).filter(Boolean);
      expect(at).toEqual([MYSTERY_SHOWN.day]);
    }
  });
});
