# Larger Text in Ball IQ: how the app handles it, and the rules for a fix

First written 2 December 2026 (commit bef5e237). Rewritten 4 December 2026, after the 3 December fixes and round 11, because its first premise was out of date.

## The short answer

- **The app is built to hold the phone's Larger Text.** The 3 December fixes on Home, Multiplayer and Profile (commits 71606633 and 48c88bf3) and the round 11 fixes below treat Larger Text as reaching the page as `-webkit-text-size-adjust`, which grows the text and number line heights. The first version of this doc said the app almost certainly ignores Larger Text. That is no longer the working assumption.
- **What still needs a phone.** Nothing in the repo sets `text-size-adjust` or a text zoom: there is no text-zoom plugin, no `-apple-system-body` font and no WebView text setting in `index.html`, `capacitor.config.json`, `ios/` or `android/` (searched 4 December 2026). So how much the installed app grows its text is still to be confirmed once on a phone: set Settings, Accessibility, Display and Text Size, Larger Text to a big size, then open the app. The fixes below hold either way. Some also change the screen at 100%, only where it was broken there too (the table says which).
- **On the web, pinch-zoom and browser zoom work.** `index.html` sets no `maximum-scale`; the native shell adds it only while a text field has focus, to stop iOS zooming into the field (WCAG 1.4.4 keeps pinch-zoom on the web).
- **The plugin route stays open.** Capacitor's `@capacitor/text-zoom` reads the phone's preferred size and applies it to the WebView. If the phone check shows the app does not grow, that is the way to turn it on, capped at 1.2 at first.

## The rules for every Larger Text fix

From the round 11 brief (4 December 2026):

1. **A name wraps to two lines rather than being cut.** No ellipsis on a name. Where a name cannot fit two lines, it steps down a size, then it may break (FitName, `src/components/FitName.jsx`, does this in order).
2. **A button sizes to its text.** A height that holds text is a minimum (`min-height`), never a fixed `height`.
3. **A header keeps one line by stepping the size down**, through set sizes, never by wrapping a title or splitting a season at its hyphen.
4. **Nothing changes at 100% text unless it was also broken there.**
5. **Rows inside a list stay even with each other.** When one row grows, they all grow to match, or none do.

And the house way for line boxes (71606633, 48c88bf3): a one-line box that hides its overflow is `1lh` high, or uses a line height that fits its glyphs, never `1em`. The em does not grow with `-webkit-text-size-adjust` but the line does, so an em-high box cuts the tails off g, p and y.

## How it is checked

- The stand-in is `body { -webkit-text-size-adjust: 120% }`, measured in Chromium with a phone viewport (`isMobile`). Text grows 1.2 times there (13.5px reads as 16.2px). Playwright's WebKit on Linux ignores the property, so Larger Text cannot be measured in WebKit here; 100% is measured in WebKit.
- Each screen is captured at 393 and 320 wide, at 100% and at 120%, and a probe counts the text cut by its box (an ellipsis or hidden overflow), the elements that run past the right edge, and the page's width against the viewport.
- The first version of this doc measured with a `zoom: 1.3` stand-in, which grows boxes and text alike. Its table is not comparable with the 120% survey and is left out here; it is in bef5e237.

## What round 11 fixed (4 December 2026)

Cut counts are from the probe, before and after, at 120% at 393 and 320.

| Screen | Was | Now |
|---|---|---|
| Name the stadium, the board | Bournemouth broke mid-word at 320; Hint buttons shorter than their text; title on two lines and the season split, leaving 27 alone | Bournemouth whole at a smaller size; Hint buttons grow with their text; title and season one line each |
| Mystery Player race | Title on three lines at 320; the field's prompt cut | The title steps down to one line, the line under it to 11 (one line at 100%; at 320 with Larger Text it still takes two, as one would need less than 11); the prompt steps down to fit (only the prompt: a typed name stays 16, so iOS does not zoom into the field) |
| Multiplayer tab | The rival's name in the vs card and the recent opponents cut (3 at 393, 1 at 320) | Two lines at most, stepping to 11 before a word breaks; the rows stay even (0 and 0) |
| Web app bar (signed in) | The Settings gear past the right edge at 393, in a row with a hidden scrollbar | The tabs take less padding from 341 to 400 wide; the gear stays on the row |
| Top 10 in turns | Every row's line box an em high, tails cut (10 at 393, 8 at 320; also g at 100% in WebKit) | Line height 1.25 in the same fixed rows (0 and 0) |
| Draft pitch while drafting | Names one line at 11.5 with an ellipsis: 2 of 8 cut at 393, 4 at 320 and at 120%, and the pitch ran 47 past the screen at 320 and 120% | The finished pitch's rule: two lines at most with soft hyphens, every chip in a row as tall as the tallest (0 cut, the pitch inside the screen). A name under 9 letters breaks only where no size holds it whole |

Also changed at 100%, because each was broken there too: the Top 10 in turns tails (in WebKit), the race's line under its title at 320, the Multiplayer names, the app bar's padding from 341 to 400 wide (signed in it was 6 too wide at 375), and the drafting pitch.

## Still open

- The Mystery Player race's score strip still runs past the right edge with three players, at 100% as at 120%: a sideways scroller by design, which scrolls to the player who is up (`src/screens/MysteryRace.jsx`, the effect after the comment "The player who is up keeps their chip in view"). Round 11 did not change it, and only Player 1's turn was captured. Whether it should wrap instead is the owner's call.
- The race's prompt with a 16-letter player name is still cut at 320 with Larger Text: at 11 it needs 185 of 172.
- In Spanish at 320 the race's title and the line under it take two lines each with Larger Text, and the line under it takes two at 100%: one line would need less than 11.
- In the Multiplayer vs card, a name of 24 letters with no space breaks mid-word rather than going under 11, and with Larger Text at 393 Kristoffer Haugland-Johansen takes three lines at 11 (the floor) rather than two.
- The web site header: at 120% its search placeholder is cut and Get app spills its pill (round 10 survey). The Mates' league row on the Multiplayer tab cuts "Scored Monday to Sunday" at 320 with Larger Text.
- The web app bar in Spanish with Larger Text, and phones from 401 to 720 wide, were not measured.
- Not re-measured at 120%: Sign-in, Mystery Player won, True or false, the "Why?" box, Hot Streak and onboarding.
