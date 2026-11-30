// A club quiz under the shared header (screens/QuizEngine.jsx, 30 Nov 2026):
// the colour its question card wears, and its name where the whole one does
// not fit. Loaded with the engine's chunk, never with Home.
//
// THE COLOUR. A club round's questions are filed under "ClubQuiz", so their
// card wore that rating's orange for every club. It wears the club's own colour
// now, by the rule the approved drawing used (ball-iq-audit 2026-11-30/app-pass/
// header/rule.mjs): the hue is kept and the lightness raised only until the
// colour stands 3 to 1 off the card; one with almost no hue (black, white or
// grey) is the light neutral. The club's colour in the data, the rating a round
// builds and the Ball IQ card's colours do not change.
import { contrast } from "./colourMath.js";

const CARD = "#13151C";
const NEUTRAL = [226, 228, 236];
const toHex = (rgb) => `#${rgb.map((v) => v.toString(16).padStart(2, "0")).join("")}`;

/** The club's colour on the question card, as [r, g, b]. */
export function clubCardColour(hex) {
  const n = parseInt(String(hex).slice(1), 16);
  let rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  const [r, g, b] = rgb.map((v) => v / 255);
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let l = (mx + mn) / 2, h = 0, s = 0;
  if (d) {
    s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    h = mx === r ? ((g - b) / d + (g < b ? 6 : 0)) / 6 : mx === g ? ((b - r) / d + 2) / 6 : ((r - g) / d + 4) / 6;
  }
  if (s < 0.12 || l < 0.06 || l > 0.94) return NEUTRAL;
  while (contrast(toHex(rgb), CARD) < 3 && l < 0.85) {
    l += 0.01;
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
    const ch = (t) => {
      const u = t < 0 ? t + 1 : t > 1 ? t - 1 : t;
      return u < 1 / 6 ? p + (q - p) * 6 * u : u < 1 / 2 ? q : u < 2 / 3 ? p + (q - p) * (2 / 3 - u) * 6 : p;
    };
    rgb = [ch(h + 1 / 3), ch(h), ch(h - 1 / 3)].map((v) => Math.round(v * 255));
  }
  return rgb;
}

/** Inline style for the card, as lib/questionAccent.js does for a topic. */
export function clubCardStyle(hex) {
  const rgb = clubCardColour(hex);
  return { "--qq-k": toHex(rgb), "--qq-kr": rgb.join(",") };
}

// THE SHORT NAME, only where the whole name does not fit beside the badge and
// the clock (on a 320 wide phone these 28 do not; every other club's does). A
// screen reader always hears the whole name. By the pack's own name.
export const CLUB_SHORT_NAMES = {
  "Borussia Mönchengladbach": "Gladbach",
  "Queens Park Rangers": "QPR",
  "Sheffield Wednesday": "Sheff Wed",
  "Olympique Lyonnais": "Lyon",
  "Paris Saint-Germain": "PSG",
  "Borussia Dortmund": "Dortmund",
  "Heart of Midlothian": "Hearts",
  "Eintracht Frankfurt": "Frankfurt",
  "Nottingham Forest": "Forest",
  "Preston North End": "Preston",
  "Bayer Leverkusen": "Leverkusen",
  "Newell's Old Boys": "Newell's",
  "Bolton Wanderers": "Bolton",
  "Red Star Belgrade": "Red Star",
  "Blackburn Rovers": "Blackburn",
  "Charlton Athletic": "Charlton",
  "Birmingham City": "Birmingham",
  "Sheffield United": "Sheff Utd",
  "FC Copenhagen": "Copenhagen",
  "Atlético Mineiro": "Atlético-MG",
  "Werder Bremen": "Bremen",
  "Atletico Madrid": "Atleti",
  "Vasco da Gama": "Vasco",
  "Dinamo Zagreb": "D. Zagreb",
  "Middlesbrough": "Boro",
  "Bayern Munich": "Bayern",
  "Standard Liège": "Standard",
  "Vélez Sarsfield": "Vélez",
};
