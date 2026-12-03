# Larger Text in Ball IQ: what happens today, and what it would take

Written 2 December 2026 from the code and the batch 2 to 5 captures, for Alex to decide on. Nothing here changes the app.

## The short answer

- **On an iPhone, the app almost certainly ignores Larger Text.** Every text size in the app is a fixed pixel value, and nothing reads the phone's text setting. Confirm it once on a phone: set Settings, Accessibility, Display and Text Size, Larger Text to a big size, then open the installed app.
- **On the web, pinch-zoom and browser zoom work.** The page does not block them. They zoom the whole page, not just the text.
- **Android is unknown.** The Android app sets no text zoom of its own, and whether its WebView follows the phone's font size by default needs a check on a phone.
- **The cheap way to honour Larger Text exists:** Capacitor's official `@capacitor/text-zoom` plugin reads the phone's preferred size and applies it to the WebView. But many screens are not ready for bigger text. Under a 130 percent stand-in, names are cut, rows run off the screen and main buttons drop below the fold on about half the screens captured.

## The facts

- **About 1,480 fixed text sizes:** 990 `font-size: …px` rules in the CSS and 494 inline `fontSize` numbers in the components. None are in `rem` or `em` (counted 2 December 2026).
- **Nothing reads the phone's setting.** There is no `-apple-system-body` font, no `text-size-adjust` handling, and no text-zoom plugin among the app's 14 Capacitor plugins (`package.json`). The Android `MainActivity.java` sets no text zoom.
- **The viewport allows zoom on the web.** `index.html:5` has no `maximum-scale`. The native shell adds `maximum-scale=1, user-scalable=no` only while a text field has focus, to stop iOS zooming into the field, and removes it on blur (`index.html:188-206`). That is deliberate and correct: the comment says the web must keep pinch-zoom for WCAG 1.4.4.
- **iPad:** the plugin's README says it only works on iPad if `ios.preferredContentMode` is `mobile` in `capacitor.config.json`. That key is not set today.

## What bigger text breaks, measured

Every capture set has a large-text state. The harness's stand-in is CSS `zoom: 1.3` on the page (see the README). The plugin enlarges text more than boxes, so the stand-in may understate the breakage on screens with fixed heights. Measured in WebKit:

| Screen | Under the stand-in |
|---|---|
| Footle won | The played rows run past the card's right edge at both widths |
| Transfer Trail won | Club names break mid-word; the header name is cut at 320 |
| Mystery Player won | The header name is cut at 320; Share drops below the first screen at 393 |
| Top 10 perfect | Holds: nothing cut |
| Draft finish | The record wraps to two lines; three pitch names are cut at 320 |
| True or false | The header line overflows its box at 320 before it switches to its short form |
| The "Why?" box | At 320 its heading goes above the top of the screen |
| Hot Streak | Only one answer shows at 320 |
| Results | A long club name reads "Quiz · B…" at 320 |
| Onboarding | The actions fall below the fold at 320 |
| Sign-in | Most buttons fall below the fold at 320 |
| History | The fifth column runs off the screen at 320; "Today" meets its first mark |
| Profile | The six card labels are cut at both widths; the guest name is cut at 320 |
| Settings | Holds: rows wrap and the page grows |

The pictures are in each batch's `out/` folder, named `<screen>-<state>-large-text-<width>.png` or similar (each note gives the exact name).

## The options

1. **Leave it.** Web visitors keep browser zoom. iPhone players who need big text get none in the app. Cost: nothing. Risk: App Store review rarely checks this, but it is the largest accessibility gap found in batches 2 to 5.
2. **Turn on the plugin, with a cap.** Add `@capacitor/text-zoom`, read `getPreferred()` at launch and on return to the app, and `set()` it, capped at, say, 1.2 at first. Then fix the screens in the table above, one by one, with the same captures as the check. Cost: a native build for both stores, plus the screen fixes. This is the quickest real route, and the capture scripts can already measure every screen at any scale.
3. **Move the type to `rem` and take the size from the phone.** Set `html { font: -apple-system-body }` on iOS and size everything in `rem`. That is the textbook route, but it means touching about 1,480 sizes and every fixed height that holds text. It is not worth it before option 2 has shown which screens matter.

**Recommendation:** option 2, capped, after one phone check confirms that Larger Text does nothing today. Fix the screens in the table first, at 1.2 and then at 1.3. The harness's `textScale` option measures exactly that.
