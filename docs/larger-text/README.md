# Larger Text: pictures

What the phone's text size does to the app at 120%, the cap that `src/lib/textZoom.js` sets. The pictures come from Chromium in phone mode with `body { -webkit-text-size-adjust: 120% }`, the line the plugin runs on iOS, and the installed app's layout. Linux WebKit ignores that property, so confirm on an iPhone.

- `*-120.png`: before (main) on the left, after (this branch) on the right, both at 120%. One pair per fix commit; the commit says what it changed.
- `*-100.png`: the same at 100%. Only fixes that change the look at 100% have one. Today that is the Settings gap.
- `flagged/`: what is left on purpose for Alex or the design session, at 120% with no fix applied:
  - `profile-guest-card-labels-375-120.png`: the guest card's area labels end in "…" ("NATIO…"). Their sizing is shared with the share image, which is drawn pixel for pixel to match.
  - `draft-pitch-name-375-120.png`: "Anders…" on the Draft pitch. Draft's pitch names wait for the design session's ruling.
  - `hotstreak-long-question-375-120.png`: a long Hot Streak question leaves option D at the bottom edge of a 375x667 screen, in a 60-second round.
  - `profile-mates-names-393-120.png`: long names are cut beside Accept and the cross. They are cut at 100% too.
