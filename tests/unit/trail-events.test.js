import { describe, it, expect } from "vitest";
import { TRAIL_EVENTS, trailEventOn } from "../../src/lib/trailEvents.js";
import { TRAIL_ANSWER_LOG, TRAIL_PLAYERS, getTrailDayIndex, getTrailAnswerForDayIndex } from "../../src/lib/trail.js";

// The January 2027 store event (Deadline Day Countdown): the screen line and
// the days in TRAIL_ANSWER_LOG must agree, or the store card promises a run
// the game does not serve.
describe("Trail store events", () => {
  it("counts the days of the Deadline Day Countdown", () => {
    expect(trailEventOn("2027-01-23")).toBeNull();
    expect(trailEventOn("2027-01-24")).toMatchObject({ id: "deadline-day-2027", day: 1, of: 9 });
    expect(trailEventOn("2027-01-28")).toMatchObject({ day: 5, of: 9 });
    expect(trailEventOn("2027-02-01")).toMatchObject({ day: 9, of: 9 });
    expect(trailEventOn("2027-02-02")).toBeNull();
    expect(trailEventOn("not a date")).toBeNull();
  });

  it("ends on deadline day, Monday 1 February 2027", () => {
    const e = TRAIL_EVENTS.find((x) => x.id === "deadline-day-2027");
    expect(e.to).toBe("2027-02-01");
    expect(new Date(Date.UTC(2027, 1, 1)).getUTCDay()).toBe(1);
  });

  it("serves nine different, active careers on the event's days", () => {
    const keys = [];
    for (let d = 24; d <= 32; d++) {
      const date = new Date(2027, 0, d, 12);
      const i = getTrailDayIndex(date);
      const player = getTrailAnswerForDayIndex(i, TRAIL_ANSWER_LOG, TRAIL_PLAYERS);
      expect(player, `day ${d - 23}`).toBeTruthy();
      expect(player.retired).toBeFalsy();
      keys.push(player.key);
    }
    expect(new Set(keys).size).toBe(9);
  });
});
