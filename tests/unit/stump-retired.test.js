// "Stump a mate" came off every finish screen on 24 Nov 2026. Since 13 Sept it was shared 26 times,
// opened 4 times and answered twice. On 3 Dec 2026 HQ retired the rest: the landing screen, its
// words and its share card. A link already out in a chat still goes somewhere: /q answers with a
// 307 to the home page, and an old ?stump= link in the app is stripped and lands on Home with no
// message.
import { describe, it, expect } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import qHandler from "../../api/q.js";
import en from "../../src/i18n/en.js";
import es from "../../src/i18n/es.js";

const path = (p) => fileURLToPath(new URL("../../" + p, import.meta.url));
const read = (p) => readFileSync(path(p), "utf8");

describe("Stump a mate is retired", () => {
  it("the results screens and the finish panel do not draw it", () => {
    for (const f of ["src/screens/ResultsScreen.jsx", "src/components/DailyDone.jsx"]) {
      expect(read(f), f).not.toMatch(/onStump|stumpQ|dd\.stump|rs\.stumpQ|dd-stump/);
    }
  });

  it("its screen and share code are gone", () => {
    expect(existsSync(path("src/screens/StumpScreen.jsx"))).toBe(false);
    expect(existsSync(path("src/lib/stump.js"))).toBe(false);
    expect(read("src/App.jsx")).not.toMatch(/StumpScreen|stumpRow|lib\/stump/);
    expect(read("api/og.js")).not.toMatch(/stumpCard|'stump'/);
  });

  it("its words are gone in both languages", () => {
    for (const [name, dict] of [["en", en], ["es", es]]) {
      const keys = Object.keys(dict).filter((k) => /^sm\.|^share\.stump|^dd\.stump$|^rs\.stumpQ$|^tt\.stump$/.test(k));
      expect(keys, name).toEqual([]);
    }
  });

  it("an old ?stump= link is still stripped from the address", () => {
    const app = read("src/App.jsx");
    expect(app).toMatch(/sp\.get\("stump"\)/);
    expect(app).toMatch(/searchParams\.delete\("stump"\)/);
  });

  it("an old /q link goes to the home page with a 307, keeping only utm tags", async () => {
    const res = await qHandler(new Request("https://balliq.app/q?id=q_abc123&qt=Who%3F&p=Alex&utm_source=whatsapp&utm_campaign=x"));
    expect(res.status).toBe(307);
    const loc = new URL(res.headers.get("location"));
    expect(loc.origin + loc.pathname).toBe("https://balliq.app/");
    expect([...loc.searchParams.keys()].sort()).toEqual(["utm_campaign", "utm_source"]);
    expect(loc.searchParams.get("utm_source")).toBe("whatsapp");
  });

  it("an old /q link with no tags goes to the bare home page", async () => {
    const res = await qHandler(new Request("https://balliq.app/q?id=q_abc123"));
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("https://balliq.app/");
  });
});
