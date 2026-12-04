// THE QUIZ TOPIC SCREEN ON A PHONE (26 Nov 2026). The third drawing,
// ball-iq-audit/2026-11-24/finish/quiz-picker-3.png (the right phone), which Alex
// approved with "Yes, build it": every topic the same row in a plain card, a
// league's row led by its country's flag, the chosen row a soft green wash and a
// tick, and the one solid "Start quiz". What this pins:
//   1. every topic of QUIZ_CAT_SECTIONS, and Everything and Legends, has a
//      row; a tap on a row chooses it, and Start starts that quiz through the
//      launcher it used before;
//   2. a league row's mark is its country's flag from public/flags/, the file
//      src/data/nationFlags.json names, fetched as a picture; no league logo and
//      no colour of a topic's own anywhere on the list, but a club's disc;
//   3. the wide window (1024 and up) still draws pills;
//   4. the list's CSS starts at .qz-screen.is-list and keeps to the type scale.
// 30 Nov 2026, ONE PICKER FOR EVERY QUIZ (home-club-5.png, the right phone; Alex:
// "Yes, build it"): the clubs came in from Home with their search, Everything is
// a row of its own with no "Mix" over it, Legends closes the Themes and Chaos is
// not offered here. Both layouts offer the same groups in the same order.
// No DOM here: the screen is called as a function with React's hooks stood in
// for, and its element tree is walked (a row's onClick is called as a tap would).
// H.typed is what the search field holds (the one piece of state that starts "").
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const H = vi.hoisted(() => ({ sets: [], typed: "" }));
vi.mock("react", async (orig) => {
  const R = await orig();
  const useState = (init) => { let v = typeof init === "function" ? init() : init; if (v === "") v = H.typed; const set = (x) => H.sets.push(x); return [v, set]; };
  const useEffect = () => {};
  const useSyncExternalStore = (sub, get) => get();
  const useRef = (current) => ({ current });
  const useCallback = (fn) => fn;
  const over = { useState, useEffect, useSyncExternalStore, useRef, useCallback };
  return { ...R, ...over, default: { ...R.default, ...over } };
});
vi.mock("../../src/lib/feedback.js", async (orig) => ({ ...(await orig()), haptic: () => {} }));

const { QuizScreen, normaliseQuizTopic, QUIZ_CAT_SECTIONS, QUIZ_LEAGUE_FLAGS, QUIZ_TOPIC_ICONS } = await import("../../src/screens/QuizScreen.jsx");
const { CLUB_PACKS, CLUB_ABBR, CLUB_SEARCH_NICKNAMES } = await import("../../src/data/clubPacks.js");
const { findClubs, pickerClubs, PICKER_CLUBS, CLUB_NICKNAMES } = await import("../../src/lib/clubSearch.js");
const flags = JSON.parse(readFileSync(fileURLToPath(new URL("../../src/data/nationFlags.json", import.meta.url)), "utf8"));
const CSS = readFileSync(fileURLToPath(new URL("../../src/screens/quiz.css", import.meta.url)), "utf8");

// Every element in a tree (arrays, fragments and falsy children flattened).
function walk(node, out = []) {
  if (Array.isArray(node)) { node.forEach((n) => walk(n, out)); return out; }
  if (!node || typeof node !== "object") return out;
  out.push(node);
  walk(node.props?.children, out);
  return out;
}
const cls = (el) => String(el.props?.className || "");
function flat(node) {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(flat).join("");
  return flat(node.props?.children);
}

const spies = () => ({ onStartMode: vi.fn(), onStartCat: vi.fn(), onStartClub: vi.fn(), onAllClubs: vi.fn(), onStadiums: vi.fn(), onBack: vi.fn() });
const screen = (props) => walk(QuizScreen({ catStats: {}, cardLeague: "PL", ...props }));
const rows = (els) => els.filter((e) => e.type === "button" && /\bqz-chip\b/.test(cls(e)));
const clubsCard = (els) => walk(els.find((e) => e.props?.["aria-labelledby"] === "qz-h-Clubs"));
const clubRows = (els) => rows(clubsCard(els));
const name = (row) => flat(walk(row).find((e) => /\b(qz-name|cf-chip-name)\b/.test(cls(e))).props.children);
const N = Object.keys(CLUB_PACKS).length;
const startBtn = (els) => els.find((e) => e.type === "button" && /\bqz-start\b/.test(cls(e)));

const CATS = QUIZ_CAT_SECTIONS.flatMap((s) => s.items);
const NATIONS = { PL: "England", LaLiga: "Spain", SerieA: "Italy", Bundesliga: "Germany", Ligue1: "France", SuperLig: "Turkey", Primeira: "Portugal" };

beforeEach(() => { H.sets.length = 0; H.typed = ""; vi.stubGlobal("window", { matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }) }); });
afterEach(() => { vi.unstubAllGlobals(); });

describe("the phone list: every topic, and each one starts its own quiz", () => {
  it("Everything, three clubs, every topic of QUIZ_CAT_SECTIONS in its order, and Legends last", () => {
    const els = screen(spies());
    expect(els.some((e) => /\bis-list\b/.test(cls(e)))).toBe(true);
    const names = rows(els).map((r) => flat(r.props.children));
    expect(names).toEqual(["Everythingall topics mixed", "ARSArsenal", "LIVLiverpool", "FCBBarcelona", ...CATS.map((it) => it.name), "Legendspre-2000"]);
    expect(CATS.map((it) => it.cat)).not.toContain("Legends"); // one door for Legends
    expect(flat(els.find((e) => /\bqz-line\b/.test(cls(e))).props.children)).toBe("Pick a club, a league or a theme");
  });

  it("the groups in order: Everything with no name over it, Clubs, Leagues, Tournaments, Themes, Not ten questions", () => {
    const els = screen(spies());
    expect(els.filter((e) => e.type === "h2").map((e) => flat(e.props.children))).toEqual(["Clubs", "Leagues", "Tournaments", "Themes", "Not ten questions"]);
    const cards = els.filter((e) => /\bqz-card\b/.test(cls(e)));
    expect(cards.length).toBe(6);
    expect(rows(walk(cards[0])).map((r) => flat(r.props.children))).toEqual(["Everythingall topics mixed"]);
    const themes = els.find((e) => e.props?.["aria-labelledby"] === "qz-h-Themes");
    expect(rows(walk(themes)).map((r) => flat(r.props.children))).toEqual(["Managers", "Records", "Legendspre-2000"]);
  });

  it("every row is 50 high: only Stadiums, with its second line, is bigger", () => {
    const els = screen(spies());
    expect(rows(els).every((r) => !/\bis-big\b/.test(cls(r)))).toBe(true);
    expect(els.filter((e) => /\bis-big\b/.test(cls(e))).map((e) => flat(e.props.children))).toEqual(["StadiumsName every ground in a league"]);
  });

  it("a tap on a row chooses that topic", () => {
    const els = screen(spies());
    rows(els).forEach((r) => r.props.onClick());
    expect(H.sets).toEqual(["classic", "club:Arsenal", "club:Liverpool", "club:Barcelona", ...CATS.map((it) => it.cat), "legends"]);
  });

  it("with a league topic chosen, its row is the chosen one and Start calls launchLeagueQuiz's hand-off with it", () => {
    for (const it of CATS) {
      const s = spies();
      const els = screen({ ...s, initialTopic: it.cat });
      const on = rows(els).filter((r) => r.props["aria-pressed"] === true);
      expect(on.length, it.cat).toBe(1);
      expect(flat(on[0].props.children), it.cat).toBe(it.name);
      expect(cls(on[0])).toMatch(/\bis-on\b/);
      startBtn(els).props.onClick();
      expect(s.onStartCat).toHaveBeenCalledWith(it.cat, it.cat);
      expect(s.onStartMode).not.toHaveBeenCalled();
    }
  });

  it("Everything and Legends start their own modes, as the old tiles did; Everything is chosen until something else is", () => {
    for (const key of ["classic", "legends"]) {
      const s = spies();
      const els = screen({ ...s, initialTopic: key });
      startBtn(els).props.onClick();
      expect(s.onStartMode).toHaveBeenCalledWith(key, key);
      expect(s.onStartCat).not.toHaveBeenCalled();
    }
    // Nothing chosen yet: Everything, as before.
    const s = spies();
    const els = screen({ ...s });
    expect(rows(els).filter((r) => r.props["aria-pressed"]).map(name)).toEqual(["Everything"]);
    startBtn(els).props.onClick();
    expect(s.onStartMode).toHaveBeenCalledWith("classic", "classic");
  });

  it("Chaos is not offered, and a leftover \"chaos\" topic is Everything; its link still starts the mode", () => {
    for (const wide of [false, true]) {
      vi.stubGlobal("window", { matchMedia: () => ({ matches: wide, addEventListener() {}, removeEventListener() {} }) });
      const s = spies();
      const els = screen({ ...s, initialTopic: "chaos" });
      expect(els.some((e) => /chaos/i.test(flat(e.props?.children)))).toBe(false);
      startBtn(els).props.onClick();
      expect(s.onStartMode).toHaveBeenCalledWith("classic", "classic");
    }
    expect(normaliseQuizTopic("chaos")).toBe("classic");
    const app = readFileSync(fileURLToPath(new URL("../../src/App.jsx", import.meta.url)), "utf8");
    expect(app).toMatch(/\["classic", "survival", "hotstreak", "legends", "chaos", "clubquiz", "leaguequiz"\]\.includes\(gameSlug\)\) \{ startMode\(gameSlug\); return; \}/);
    expect(app).toMatch(/else if \(m === "chaos"\) \{/);
  });

  it("Stadiums is still a row of its own, and back still leaves", () => {
    const s = spies();
    const els = screen(s);
    const st = els.find((e) => e.type === "button" && /\bqz-stadiums\b/.test(cls(e)));
    expect(flat(st.props.children)).toBe("StadiumsName every ground in a league");
    st.props.onClick();
    expect(s.onStadiums).toHaveBeenCalledTimes(1);
    const back = els.find((e) => e.type === "button" && /\bback-btn\b/.test(cls(e)));
    expect(back.props.onClick).toBe(s.onBack);
  });

  it("one solid button on the screen, and the summary names the choice in the app's own line", () => {
    const els = screen({ ...spies(), initialTopic: "PL" });
    expect(els.filter((e) => /next-btn-primary/.test(cls(e))).length).toBe(1);
    const sum = els.find((e) => /\bqz-sum\b/.test(cls(e)));
    expect(flat(sum.props.children).replace(/ /g, " ").trim()).toBe("Premier League · 10 questions · builds your EPL rating");
  });
});

describe("the clubs in the picker", () => {
  it("a new player sees Arsenal, Liverpool, Barcelona; recent clubs go first, newest first, never twice, never more than three", () => {
    const three = (recent) => pickerClubs(CLUB_PACKS, recent);
    expect(three()).toEqual(["Arsenal", "Liverpool", "Barcelona"]);
    expect(three(["Wrexham"])).toEqual(["Wrexham", "Arsenal", "Liverpool"]);
    expect(three(["Liverpool"])).toEqual(["Liverpool", "Arsenal", "Barcelona"]);
    expect(three(["Celtic", "Wrexham", "Arsenal", "Chelsea"])).toEqual(["Celtic", "Wrexham", "Arsenal"]);
    expect(three(["NotAClub"])).toEqual(["Arsenal", "Liverpool", "Barcelona"]);
    for (const k of PICKER_CLUBS) expect(CLUB_PACKS[k], k).toBeTruthy();
  });

  const find = (q, limit) => findClubs(CLUB_PACKS, CLUB_ABBR, q, limit).map((k) => CLUB_PACKS[k].name);

  it("the search: any case or accent, the name or the code, the start of a name first", () => {
    expect(find("ARSENAL")).toEqual(["Arsenal"]);
    expect(find("atlético")).toEqual(find("ATLETICO"));
    expect(find("atletico")).toEqual(["Atletico Madrid", "Atlético Mineiro"]);
    expect(find("bvb")).toEqual(["Borussia Dortmund"]);
    expect(find("man")).toEqual(["Man City", "Man United"]);
    expect(find("a")).toHaveLength(6);
    expect(find("a", 99).length).toBeGreaterThan(6);
    expect(find("a")).toEqual(find("a", 99).slice(0, 6));
    expect(find("xyzzy")).toEqual([]);
    expect(find("   ")).toEqual([]);
  });

  // 30 Nov 2026: "Manchester United", "Man Utd", "Spurs" and "Barça" all found nothing here.
  it("a club is found by what a fan calls it: the nickname or the long name, whole or from its third letter", () => {
    for (const [typed, name] of [
      ["Barça", "Barcelona"], ["barca", "Barcelona"], ["spurs", "Tottenham"], ["juve", "Juventus"], ["madrid", "Real Madrid"],
      ["man utd", "Man United"], ["Manchester United", "Man United"], ["manchester city", "Man City"], ["nerazzurri", "Inter Milan"],
      ["gunners", "Arsenal"], ["saints", "Southampton"], ["foxes", "Leicester City"], ["toon", "Newcastle"],
    ]) expect(find(typed)[0], typed).toBe(name);
    // While it is still being typed.
    expect(find("manchester")).toEqual(["Man City", "Man United"]);
    expect(find("manchester u")).toEqual(["Man United"]);
    expect(find("spu")).toEqual(["Tottenham"]);
    // A name's own match still comes before the start of a nickname.
    expect(find("hamm").at(-1)).toBe("West Ham");
    // One or two letters never reach the nicknames.
    expect(find("gu", 99)).not.toContain("Arsenal");
  });

  it("every search nickname leads to a club with a quiz", () => {
    const names = new Set(Object.values(CLUB_PACKS).map((p) => p.name));
    for (const [typed, name] of Object.entries(CLUB_SEARCH_NICKNAMES)) expect(names.has(name), typed).toBe(true);
    expect(CLUB_NICKNAMES.length).toBeGreaterThan(Object.keys(CLUB_SEARCH_NICKNAMES).length);
  });

  it("the all-clubs screen searches by the same rule, with no copy of its own", () => {
    const all = readFileSync(fileURLToPath(new URL("../../src/screens/ClubQuizScreen.jsx", import.meta.url)), "utf8");
    expect(all).toContain("findClubs(CLUB_PACKS, CLUB_ABBR, clubQuery, Infinity)");
    expect(all).not.toMatch(/startsWith\(nq\)|CLUB_SEARCH_NICKNAMES|CLUB_COLOUR_ALIASES/);
  });

  it("a club is chosen by a tap (nothing starts), its row has the tick, and Start calls the club launcher with its key", () => {
    const s = spies();
    clubRows(screen({ ...s }))[0].props.onClick();
    expect(H.sets).toEqual(["club:Arsenal"]);
    for (const f of [s.onStartClub, s.onStartMode, s.onStartCat]) expect(f).not.toHaveBeenCalled();
    for (const wide of [false, true]) {
      vi.stubGlobal("window", { matchMedia: () => ({ matches: wide, addEventListener() {}, removeEventListener() {} }) });
      const spy = spies();
      const els = screen({ ...spy, initialTopic: "club:Arsenal" });
      const on = rows(els).filter((r) => r.props["aria-pressed"] === true);
      expect(on.map(name)).toEqual(["Arsenal"]);
      expect(cls(on[0])).toMatch(/\bis-on\b/);
      const sum = els.find((e) => /\bqz-sum\b/.test(cls(e)));
      expect(flat(sum.props.children).replace(/\u00a0/g, " ").replace(/ +/g, " ").trim()).toBe("Arsenal · 10 questions");
      startBtn(els).props.onClick();
      expect(spy.onStartClub).toHaveBeenCalledWith("Arsenal", "club:Arsenal");
      expect(spy.onStartMode).not.toHaveBeenCalled();
      expect(spy.onStartCat).not.toHaveBeenCalled();
    }
  });

  it("the club the screen opens on leads the three, so its tick is in sight", () => {
    expect(clubRows(screen({ ...spies(), initialTopic: "club:Wrexham" })).map((r) => [name(r), r.props["aria-pressed"]]))
      .toEqual([["Wrexham", true], ["Arsenal", false], ["Liverpool", false]]);
    expect(normaliseQuizTopic("club:NotAClub")).toBe("classic");
    expect(normaliseQuizTopic("club:toString")).toBe("classic");
  });

  it("typing swaps the three for the matches, and the all-clubs row stays; a found club also leads once the field is clear", () => {
    H.typed = " MAN ";
    const s = spies();
    const els = screen({ ...s });
    expect(clubRows(els).map(name)).toEqual(["Man City", "Man United"]);
    const all = clubsCard(els).find((e) => e.type === "button" && /\bqz-all\b/.test(cls(e)));
    expect(flat(all.props.children)).toBe(`All ${N} clubs`);
    clubRows(els)[1].props.onClick();
    expect(H.sets).toEqual(["club:ManUtd", "ManUtd"]); // the topic, then the club that leads
    expect(s.onStartClub).not.toHaveBeenCalled();
  });

  it("no match: one quiet line with what was typed, and the all-clubs row under it", () => {
    for (const wide of [false, true]) {
      vi.stubGlobal("window", { matchMedia: () => ({ matches: wide, addEventListener() {}, removeEventListener() {} }) });
      H.typed = "xyzzy ";
      const card = clubsCard(screen(spies()));
      expect(rows(card)).toEqual([]);
      const none = card.filter((e) => /\bqz-none\b/.test(cls(e)));
      expect(none.map((e) => flat(e.props.children))).toEqual(["No club called “xyzzy”"]);
      expect(card.some((e) => /\bqz-all\b/.test(cls(e)))).toBe(true);
    }
  });

  it("Enter takes the best match; with nothing typed it only puts the keyboard away; Escape clears", () => {
    const field = () => clubsCard(screen(spies())).find((e) => e.type === "input");
    const blur = vi.fn();
    field().props.onKeyDown({ key: "Enter", currentTarget: { blur } });
    expect(blur).toHaveBeenCalledTimes(1);
    expect(H.sets).toEqual([]);
    H.typed = "man";
    field().props.onKeyDown({ key: "Enter", currentTarget: { blur } });
    expect(H.sets).toEqual(["club:ManCity", "ManCity"]);
    H.sets.length = 0;
    field().props.onKeyDown({ key: "Escape", currentTarget: { blur } });
    expect(H.sets).toEqual([""]);
  });

  it("\"All N clubs\" counts the data and hands over the topic, so coming back finds the same row chosen", () => {
    expect(N).toBeGreaterThan(100);
    const s = spies();
    clubsCard(screen({ ...s, initialTopic: "PL" })).find((e) => /\bqz-all\b/.test(cls(e))).props.onClick();
    expect(s.onAllClubs).toHaveBeenCalledWith("PL");
  });

  it("a row is named by what it prints (no aria-label), and the field by its own words, at 16px so iOS does not zoom", () => {
    for (const r of rows(screen(spies()))) expect(r.props["aria-label"]).toBeUndefined();
    const input = clubsCard(screen(spies())).find((e) => e.type === "input");
    expect([input.props.placeholder, input.props["aria-label"]]).toEqual(["Find your club", "Find your club"]);
    expect(CSS).toMatch(/\.qz-screen\.is-list \.qz-in\{[^}]*font-size:16px/);
    expect(CSS).toMatch(/\.cf-input \{[^}]*font-size: 16px/);
  });
});

describe("league rows lead with their country's flag; no logo, no colour of a topic's own", () => {
  it("each league's flag is the file nationFlags.json names for its country, and the file is there", () => {
    expect(Object.keys(QUIZ_LEAGUE_FLAGS).sort()).toEqual(QUIZ_CAT_SECTIONS.find((s) => s.label === "Leagues").items.map((it) => it.cat).sort());
    for (const [cat, file] of Object.entries(QUIZ_LEAGUE_FLAGS)) {
      expect(file, cat).toBe(flags[NATIONS[cat]]);
      expect(existsSync(fileURLToPath(new URL(`../../public/${file}`, import.meta.url))), file).toBe(true);
    }
    // England's own cross, never the Union flag.
    expect(QUIZ_LEAGUE_FLAGS.PL).toBe("flags/england.png");
  });

  it("a flag is a plain picture with its size and loading set, decorative beside the league's name", () => {
    const els = screen(spies());
    const imgs = els.filter((e) => e.type === "img");
    expect(imgs.length).toBe(7);
    for (const img of imgs) {
      expect(img.props.src).toMatch(/^\/flags\/[a-z-]+\.png$/);
      expect([img.props.width, img.props.height, img.props.loading]).toEqual(["26", "18", "lazy"]);
      expect(img.props.alt).toBe("");
      expect(img.props["aria-hidden"]).toBe("true");
    }
  });

  it("no row carries a style, a logo, a badge or a colour of its own, but a club's disc (30 Nov 2026)", () => {
    const list = screen(spies());
    const clubs = clubRows(list);
    for (const r of clubs) {
      expect(walk(r).filter((e) => e.props?.style).map((e) => cls(e))).toEqual(["qz-disc"]);
      expect(walk(r).some((e) => e.type === "img")).toBe(false);
    }
    const clubNames = clubs.map(name);
    for (const r of rows(list).filter((x) => !clubNames.includes(name(x)))) {
      for (const e of walk(r)) {
        expect(e.props?.style, flat(r.props.children)).toBeUndefined();
        expect(cls(e)).not.toMatch(/cf-abbr|logo/);
        if (e.type === "img") expect(e.props.src).not.toMatch(/logo/i);
      }
    }
    // The other topics: one grey line icon each, from lucide.
    expect(Object.keys(QUIZ_TOPIC_ICONS).sort()).toEqual(["Euros", "Managers", "Records", "UCL", "WorldCup"]);
  });
});

describe("the wide window keeps its pills", () => {
  it("at 1024 and up the screen is pills with their badges, the same groups in the same order (30 Nov 2026)", () => {
    vi.stubGlobal("window", { matchMedia: () => ({ matches: true, addEventListener() {}, removeEventListener() {} }) });
    const els = screen(spies());
    expect(els.some((e) => /\bis-list\b/.test(cls(e)))).toBe(false);
    expect(rows(els).every((r) => /\bcf-chip\b/.test(cls(r)))).toBe(true);
    expect(els.filter((e) => /\bcf-abbr\b/.test(cls(e))).length).toBe(3 + CATS.length);
    expect(els.some((e) => e.type === "img")).toBe(false);
    expect(els.filter((e) => e.type === "h2").map((e) => flat(e.props.children))).toEqual(["Clubs", "Leagues", "Tournaments", "Themes", "Not ten questions"]);
    expect(rows(els).map(name)).toEqual(["Everything", "Arsenal", "Liverpool", "Barcelona", ...CATS.map((it) => it.name), "Legends · pre-2000"]);
    expect(clubsCard(els).filter((e) => e.type === "input").length).toBe(1);
  });
});

describe("the list's CSS", () => {
  const mark = CSS.indexOf("THE PHONE LIST (26 Nov 2026)");
  const list = CSS.slice(CSS.lastIndexOf("/*", mark)).replace(/\/\*[\s\S]*?\*\//g, "");
  it("every rule starts at .qz-screen.is-list, so the wide window is untouched", () => {
    expect(mark).toBeGreaterThan(0);
    const selectors = [...list.matchAll(/(^|[{}])\s*([^{}@]+?)\s*\{/g)].map((m) => m[2].trim()).filter((s) => !/^@|^\d/.test(s));
    expect(selectors.length).toBeGreaterThan(20);
    for (const sel of selectors) for (const one of sel.split(",")) expect(one.trim(), sel).toMatch(/^\.qz-screen\.is-list\b/);
  });
  // 4 Dec 2026 (round 11, the design lead's ruling): 12 is the floor, so the small size is 12, not 11.
  // The disc letters stay as drawn: they shrink to fit a fixed disc.
  it("type sizes are 12, 13.5, 16 and 24 only (but a club disc's letters, 9.5 as drawn and a size down for a wide code); no amber", () => {
    const disc = list.match(/\.qz-screen\.is-list \.qz-disc[^{]*\{[^}]*\}/g);
    expect(disc.map((r) => r.match(/font-size:([\d.]+)px/)[1])).toEqual(["9.5", "8.5"]);
    const sizes = new Set([...disc.reduce((css, r) => css.replace(r, ""), list).matchAll(/font-size:\s*([\d.]+)px/g)].map((m) => m[1]));
    for (const s of sizes) expect(["12", "13.5", "16", "24"]).toContain(s);
    expect(CSS).not.toMatch(/amber/i);
  });
});

// 26 Nov 2026: Stadiums' back arrow went Home even when it was opened from the
// Quiz topic list, one step too far (found by playing the live screen).
describe("Stadiums opened from the Quiz topic list goes back to that list", () => {
  const APP = readFileSync(fileURLToPath(new URL("../../src/App.jsx", import.meta.url)), "utf8");
  it("the list marks where Stadiums was opened from, and its exit returns there", () => {
    expect(APP).toContain('onStadiums={(t) => { if (typeof t === "string") setQuizTopic(t); stadiumsFromQuiz.current = true; setScreen("stadiums"); }}');
    expect(APP).toContain('<StadiumGame onExit={() => { if (stadiumsFromQuiz.current) { stadiumsFromQuiz.current = false; setScreen("quiz-topics"); } else goHome(); }}');
  });
  it("opened by its own link it still leaves to Home", () => {
    expect(APP).toContain('if (gameSlug === "stadiums") { stadiumsFromQuiz.current = false; setScreen("stadiums"); return; }');
  });
});

// 30 Nov 2026: the clubs came into the picker, so the two ways back from them lead to it.
describe("the all-clubs screen and a club quiz opened from the picker go back to it", () => {
  const APP = readFileSync(fileURLToPath(new URL("../../src/App.jsx", import.meta.url)), "utf8");
  it("the picker's doors are the launchers the finder used, each leaving its mark", () => {
    expect(APP).toContain('onStartClub={(k, t) => { setQuizTopic(t); clubRunFromQuiz.current = true; launchClubQuiz(k); }}');
    expect(APP).toContain('onAllClubs={(t) => { setQuizTopic(t); startMode("clubquiz"); clubListFromQuiz.current = true; }}');
  });
  it("the all-clubs screen's back arrow, and Android's, return to the picker; quitting the quiz does too", () => {
    expect(APP).toMatch(/const leaveClubList = \(\) => \{\s*if \(!clubListFromQuiz\.current\) \{ goHome\(\); return; \}\s*clubListFromQuiz\.current = false;\s*setScreen\("quiz-topics"\);\s*\};/);
    expect(APP).toContain('onBack={leaveClubList}');
    expect(APP).toContain('if (screen === "club-quiz") { leaveClubList(); return; }');
    expect(APP).toContain('else if (activeClub) { setScreen(clubRunFromQuiz.current ? "quiz-topics" : "club-quiz"); }');
  });
  // Until 30 Nov 2026 it always called startMode, which clears the club and the
  // league first: "Play again" after an Arsenal quiz was an Everything quiz.
  it("Play again plays the same quiz: the club, the league, or the mode", () => {
    expect(APP).toMatch(/onRetry=\{\(\) => \{\s*bumpUsage\('retry'\);(\s*\/\/[^\n]*)*\s*if \(activeClub\) launchClubQuiz\(activeClub\);\s*else if \(activeLeague\) launchLeagueQuiz\(activeLeague\);\s*else startMode\(mode\);\s*\}\}/);
  });
  it("by any other door both leave as they did", () => {
    expect(APP).toContain('if (m === "clubquiz") { clubListFromQuiz.current = false; setScreen("club-quiz"); return; }');
    expect(APP).toContain('if (catKey === "Clubs") { haptic("soft"); clubListFromQuiz.current = false; setScreen("club-quiz"); }');
    expect(APP).toContain('onStart={(k) => { clubRunFromQuiz.current = false; launchClubQuiz(k); }}');
  });
});
