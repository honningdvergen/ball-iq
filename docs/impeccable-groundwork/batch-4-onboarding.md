# Batch 4: Onboarding (groundwork for an Impeccable review)

Source files:
- `src/screens/OnboardingScreen.jsx` (the one-step first-run screen)
- `index.html:703-835` (the static copy of it, painted before the app code arrives, and its tap handler)
- `src/app.css:1811-1860` (the `.onboard-*` rules)
- `src/App.jsx:3218-3250` (who skips it: deep links), `src/App.jsx:3506-3508` (the `biq_onboarded` gate), `src/App.jsx:7586-7615` (where it renders, and "Let's play" opening the Daily 7), `src/App.jsx:1024-1040` (removing the static copy)
- `src/main.jsx:299-308` (a browser tab at /play is marked onboarded before React mounts)
- Words: `src/i18n/en.home.js:217-224` and the `ob.*` lines in `src/i18n/es.js`

Capture status: tested in WebKit (Playwright's WebKit on Linux) here on 2 December 2026: 18 ok, 0 skipped, 0 failed (9 states at two widths), plus 4 Chromium pictures of the static shell. One caveat: in WebKit no frame is drawn while the app chunk is held back, so the two static-shell states also save a Chromium picture (see section 3).

Who sees this screen at all: an installed PWA or the native app, on a device without `biq_onboarded=1`. A browser tab never sees it (`src/main.jsx:306-308` writes the flag, and `index.html:744-745` returns early unless display-mode is standalone). A deep link (`?game=`, `?club=`, `/c/`, `/join/`, and the others in `src/App.jsx:3218-3250`) defers it for that session. A signed-in player whose profile has `onboarded_at` skips it (`src/App.jsx:4763-4795`).

## 1. States the player can see

| State | Trigger | File:line | Classes that draw it | Capture name |
|---|---|---|---|---|
| Static shell, unanswered | First launch of an installed app, before the GameRoot chunk has run | `index.html:703-735`, shown by `index.html:739-779` | `#preboot-onboard`, inline styles only; `[data-biq-opt]`, `[data-biq-act]` | `onboarding-preboot-shell-<w>` (+ `-chromium`) |
| Static shell, answered | A tap on an option in the shell | `index.html:803-834` | inline styles set by the script; `#preboot-fb`, `#preboot-start` | `onboarding-preboot-shell-answered-<w>` (+ `-chromium`) |
| Static shell, Skip or Start tapped | A tap on Skip or Start in the shell; replayed when React mounts | `index.html:808-816`, `OnboardingScreen.jsx:182-190` | the button dims to opacity 0.7 | not captured (lasts until the app mounts) |
| Question, unanswered | React screen mounted, no answer | `OnboardingScreen.jsx:192-268` | `.onboard-wrap`, `.onboard-mark`, `.onboard-title`, `.onboard-body`, `.onboard-sample-opt`, `.onboard-skip` | `onboarding-question-<w>` |
| Answered right | Tap "Cristiano Ronaldo" | `OnboardingScreen.jsx:208-248`, `:261-263` | `.onboard-sample-opt.correct`, `.onboard-sample-fb.is-correct`, `.onboard-fb-tick`, `.onboard-btn.onboard-btn-inline`; Skip relabelled "Look around first" | `onboarding-right-<w>` |
| Answered wrong | Tap any other option | same | `.onboard-sample-opt.wrong` and `.correct`, `.onboard-sample-fb` (no tick, no colour) | `onboarding-wrong-<w>` |
| After "Let's play" | Tap the green button | `App.jsx:7591-7603` (opens the Daily 7) | not this screen | `onboarding-after-play-<w>` |
| After Skip / Look around first | Tap Skip | `OnboardingScreen.jsx:158-161` | not this screen (Home) | not captured |
| Spanish, unanswered | `biq_lang=es` | `es.js` `ob.*`; shell words `index.html:758-766` | as above | `onboarding-es-question-<w>` |
| Spanish, wrong | as above, wrong answer | as above | as above | `onboarding-es-wrong-<w>` |
| Large text | Harness `textScale: 1.3` (page zoom 1.3 as a stand-in for Larger Text) | all sizes are px in `app.css:1811-1860` | as above | `onboarding-large-text-wrong-<w>` |
| 320 wide | every state above at 320x568 | | | `...-320` |
| Reduced motion | `prefers-reduced-motion` | the global killswitch in `app.css` stops `onboardFbPop` | | not captured (the brief's list does not ask for it; easy to add with `reducedMotion: true`) |
| Long names | not applicable: the sample question is fixed (`ONBOARD_SAMPLE`, `OnboardingScreen.jsx:36`), and there is no player name on this screen | | | |
| Empty, loading, error | not applicable: no data is fetched. The only write (`profiles.onboarded_at`, `OnboardingScreen.jsx:92-111`) is silent on failure by design | | | |
| Offline | not applicable as a visible state: the screen draws from local code; offline only drops the silent write | | | |
| Signed out | this screen is the signed-out (guest) case; a signed-in player normally skips it | | | |
| Already played | not applicable: once `biq_onboarded=1` the screen never returns | | | |

## 2. How to reach each state

All states (in `lib/batch-4/onboarding.mjs`):
- Seeds: the harness defaults (`ballIQ_guestMode=true`, `biq_consent_analytics=denied`) with `biq_onboarded` removed (seed value `null`).
- An installed PWA is faked with an init script (`fakeStandalone` in the module): `window.matchMedia('(display-mode: standalone)')` answers `matches: true` and `navigator.standalone` is `true`. Then bare `/play` is opened. This fakes the script checks only. CSS `@media (display-mode: standalone)` rules cannot be faked from script, so anything they change draws as in a browser tab. The onboarding overlay is `position:fixed` over the whole screen, so it is not affected.
- Clock: not moved for the onboarding states themselves (nothing on them depends on the day). `after-play` moves it back 5 days, because it opens the Daily 7.
- Static shell: the request for `/assets/GameRoot-*.js` is held for 20 seconds with `page.route`, so the shell stays up. The answered shell taps option 1 with a script click (`element.click()`), because WebKit draws no frame while the chunk is held and a Playwright click waits for one.
- Right: tap `.onboard-sample-opt` number 1 (Cristiano Ronaldo). Wrong: number 0 (Messi). Spanish wrong: number 3 (Neymar).
- Spanish: `lang: 'es'` (seeds `biq_lang=es`). Spanish is not live (`src/i18n/index.js:37`, `I18N_LIVE = false`), but an explicit `biq_lang` still applies.
- Large text: `textScale: 1.3` on the state (harness option).
- After play: answer right, then tap `.onboard-btn`.

No spoiler concern: the sample question is fixed in code and is not a daily. `after-play` shows the first question of a past day's Daily 7, never today's.

## 3. Capture script

`node docs/impeccable-groundwork/capture-batch-4.mjs` (or `BIQ_ONLY=onboarding`) runs 9 states at 393x852 and 320x568: 18 WebKit pictures, plus 4 Chromium pictures of the static shell named `onboarding-preboot-shell[-answered]-<w>-chromium.png`. Chromium is found the usual Playwright way, or at `BIQ_CHROMIUM_PATH`; if it is missing the run says so and carries on.

What the measurements showed (measured in WebKit on Linux; the Mac run should confirm):
- WebKit and the static shell: while the app chunk is held, `requestAnimationFrame` never fires and no frame is painted after the splash, so the WebKit picture of the shell shows the splash ("Ball IQ" and the bar), not the question. The shell is in the DOM, on top (z-index 499) and answers taps. Chromium paints it. Whether Safari on a real iPhone paints the shell before the app chunk runs is worth one check on a device, because the shell exists to be the first thing a new player sees.
- Fonts: Inter only on every state.
- Font sizes in use: 26px (mark, title), 15px (body, options, feedback), 14px (Skip), 16px ("Let's play").
- No text cut off and nothing past the right edge at either width.
- No tappable under 44 tall. Options are 50 tall, Skip 48, the green button 52.
- 320x568, answered wrong: the feedback line wraps to 3 lines and the action row moves down: Skip top 549, "Let's play" top 547 and bottom 599, so the green button is 31px below the fold and the player has to scroll the step to find it. Answered right at 320: the button bottom is 564, just inside.
- 320x568, Spanish wrong: "¡A jugar!" is squeezed to 80 wide and wraps onto two lines (72 tall), and "Primero echo un vistazo" wraps too (58 tall). The button bottom is 588, 20px below the fold.
- 320 wide: the title "Quick one. Give it a go." breaks with "go." alone on the second line (title box 272x62).
- 393 wide: the question sits mid-screen; title top 234, options 343 to 573, Skip at 772.
- Large text (harness `textScale: 1.3`, page zoom 1.3): at 393 the wrong-answer feedback wraps to 3 lines and "Let's play" wraps onto two lines inside its pill (121 wide, 92 tall); the actions still fit (button bottom 811 of 852). At 320 only the first three options and part of the fourth are on screen: the feedback, Skip and "Let's play" are all below the fold (the step scrolls).

## 4. Impeccable rules that bear on it

From `.claude/skills/impeccable/reference/`:
- onboard.md: "Get users to first value as fast as possible." "Let experienced users skip onboarding." "Celebrate completion (but don't overdo it)". "Clear next steps".
- critique-rubric.md: "Single focus: Can the user complete their primary task without distraction from competing elements?" and "Establish clear hierarchy: one primary element, 2–3 secondary, everything else muted."
- craft-floor.md: "Unicode glyphs or emoji standing in for an icon system." (the shell's title ends in an emoji football and the options use text ✓ and ✗) and "Contrast: body and placeholder text ≥4.5:1".
- layout.md: "Extremes: Do long content, empty states, overlays, sticky elements, safe areas, and small touch targets expose structural failures?"
- typeset.md: "Set `text-wrap: balance` on headings and short centered blocks" and "Preserve browser zoom, user font settings, Dynamic Type, and platform text scaling."
- colorize.md: "Keep the primary action easy to find; do not spend its color on decoration." and "Information conveyed by color also needs text, shape, iconography, or position."
- quieter.md: "Never bounce or elastic" and "Clean up effects: Reduce or remove blur effects, glows, multiple shadows".

House rules:
- One accent: `DESIGN.md:206` "Green means "press this to play" or "you got it right"."; the screen's own note on arriving with the verdict, `OnboardingScreen.jsx:254-260`.
- No glows or gradients: `DESIGN.md:167` "No lifted blacks, no gradients, no glows, no grain." and `DESIGN.md:250`.
- Inter only, weights 400/600/700/800: `DESIGN.md:212`.
- Type steps: `src/screens/signedProfile.css:16` ("type at 11 / 13.5 / 16 / 24 and nothing between"), and the ramp in `DESIGN.md` front matter (display, section 22, title 15, body 15, caption 13.5, meta 12.5, label 12, input 16, lead 20).
- Contrast floor: `DESIGN.md:208` "Nothing readable goes below 4.5:1, and nothing under 12px is user-facing text."
- Taps 44 or more: the Skip note, `src/app.css:1844-1850`.
- Tokens only: `src/design/tokens.js` (emitted as `src/design/tokens.css`).
- Shell and screen must match: `index.html:697-701` "KEEP IN SYNC with OnboardingScreen ... same title, question, options, buttons".

## 5. What is already wrong from the code alone

Facts only.

1. The static shell does not match the screen it hands over to, though `index.html:697-701` says it must:
   - Title: shell `index.html:707` "Quick one — give it a go ⚽" (em dash and emoji); screen `src/i18n/en.home.js:217` "Quick one. Give it a go."
   - The shell has no "Ball IQ" mark; the screen draws `.onboard-mark` (`OnboardingScreen.jsx:201`).
   - After an answer the shell keeps "Skip" (`index.html:731`); the screen relabels it "Look around first" (`OnboardingScreen.jsx:253`, `en.home.js:221`).
   - Shell feedback is plain text with no colour and no tick (`index.html:829-830`); the screen's right answer is green with a tick (`OnboardingScreen.jsx:244-247`, `app.css:1830-1835`).
   - Shell question text is 16.5px on purpose (`index.html:719`, explained in the comment above it); the screen's is 15px.
   - Shell text colour is `#fff` (`index.html:704`, `:724-727`), not the `--text` token `#F0F1F5`.
   - Shell correct-option ink is `#DFF5C8` (`index.html:826`); the screen uses `var(--green-ink)` (`app.css:1825`), which is aliased to `--grn` `#58CC02` in `src/design/tokens.css`.
2. Sizes outside 11/13.5/16/20/24 and outside DESIGN.md's ramp: `.onboard-mark` 26px weight 900 (`app.css:1820`), `.onboard-title` 26px weight 900 (`app.css:1838`), `.onboard-skip` 14px (`app.css:1851`), `.onboard-sample-opt` and `.onboard-body` 15px (`app.css:1823`, `:1839`; 15 is DESIGN.md's title/body step, not in the 11/13.5/16/20/24 set), the shell's 16.5px (`index.html:719`). Weight 900 is outside DESIGN.md's 400/600/700/800 (`DESIGN.md:212`).
3. Colours outside the tokens: `.onboard-sample-opt` background `#16181F` (`app.css:1823`; between `--card` `#13151C` and `--card2` `#1B1E27`); `.onboard-sample-opt.wrong` border `#ef4444`, tint `rgba(239,68,68,0.14)` and text `#fca5a5` (`app.css:1826`), where the token is `--wrong` `#FF4747`; the same three in the shell (`index.html:827`).
4. Background is a radial gradient (`app.css:1811`, `.onboard-wrap`; `index.html:704` for the shell), against `DESIGN.md:167` and `:250`.
5. Glows on the green: `.onboard-btn` carries `var(--btn-glow)` (`0 8px 22px -8px rgba(88,204,2,0.55)`, `app.css:1840`), and `.onboard-fb-tick` a green shadow `0 4px 14px -4px rgba(88,204,2,0.7)` (`app.css:1834`), against `DESIGN.md:250` "no glows behind heroes or buttons".
6. The right-answer pop uses an overshoot curve, `cubic-bezier(0.34,1.56,0.64,1)` (`app.css:1831`), against quieter.md "Never bounce or elastic".
7. Glyphs as icons: the options mark right and wrong with text ✓ and ✗ (`OnboardingScreen.jsx:227-228`, `index.html:826-827`) while the feedback line uses a lucide `Check` (`OnboardingScreen.jsx:246`). The shell title ends in an emoji (`index.html:707`). See craft-floor.md:40.
8. Dead rules still in `app.css`: `.onboard-icon` (`:1837`), `.onboard-club-grid`, `.onboard-club`, `.onboard-club-name` (`:1855-1860`) are not used by `OnboardingScreen.jsx`. `.onboard-icon` is still used by `UsernameSetupModal.jsx:154` (see batch-4-sign-in.md); the club rules are used nowhere in `src/` outside `app.css` (grep).
9. The em dashes in the shipped copy: `ob.right` "Nice — you’re a natural" and `ob.wrong` "It's {a} — the all-time record holder." (`en.home.js:219-220`).
10. Contrast, computed from the hexes: every text pair on this screen passes 4.5:1. Skip `#9BA0B8` on `#0B0C10` is 7.55:1; body `#9BA0B8` on the gradient's lightest point `#1B1E27` is 6.43:1; wrong text `#fca5a5` on its tint (about `#341E24`) is 8.15:1; right text `#58CC02` on its tint (about `#21351A`) is 6.33:1; `#06230C` on `#58CC02` is 8.02:1.
11. Tap sizes are fine in code: options are 50 tall, Skip has `min-height:48px` (`app.css:1851`), the green button 52.
12. Layout at 320x568, measured (section 3): after a wrong answer the green button is below the fold in English (bottom 599) and in Spanish (bottom 588), and the step needs a scroll (`.onboard-step` is `overflow-y:auto`, `app.css:1819`). In Spanish at 320 the green label wraps inside the pill. The title leaves "go." alone on its second line at 320; no `text-wrap: balance` on `.onboard-title` (`app.css:1838`).
