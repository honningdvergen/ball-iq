# Bug fixes found during the groundwork (for HQ to land)

Three commits on this branch change the app. Each is one fix, so HQ can cherry-pick any of them on its own. Each pair of pictures here shows the old build on the left and this branch on the right, in WebKit at the width in the file name.

1. **Hot Streak finish: the best-score lines never showed.** (`src/App.jsx`) `handleComplete` saved the new best before the finish drew, so the finish compared the score with itself and always said "Personal best: N" with this run's own score. The best from before the run is now kept and passed to the finish. Pictures: `hotstreak-finish-first-393.png` ("First Hot Streak run: 3 correct"), `hotstreak-finish-new-best-393.png` ("New Hot Streak best. It was 3.").
2. **Buttons drawn in the browser's font, not Inter.** (`src/Login.jsx`, `src/App.jsx`, `src/app.css`) The four sign-in text buttons (top "Log in", "Forgot?", the log-in or create-account switch, "All sign-in options"), the "?" button (`.icon-btn`), "Got it" and the level-up "Let's go" set no font, and a button does not inherit one. They now inherit Inter. Measured: every visible text on those screens is Inter after the change. The difference is small in Linux WebKit, whose default face is close to Inter; on an iPhone the old buttons drew in SF. Pictures: `signin-login-form-393.png`, `hotstreak-question-393.png`, `results-level-up-overlay-393.png`.
3. **The toast ran off the screen at 320.** (`src/app.css`) `.toast` was `nowrap` with no max width, so "Already done today, 4/7, come back tomorrow" ran past both edges. It is now one line when it fits and wraps inside the screen when it does not. Picture: `results-daily7-already-played-320.png`.

Checked on this branch: `eslint src` clean, all unit tests pass (258 files, run with a dummy Supabase key), `vite build` passes, and the Home JS budget gate passes (871 KB of 909 KB). The full `npm run build` was not run here.

Dropped on purpose: two fixes to the typed-answer input. Alex, 2 December 2026: typed answers are not in use, and no question in the bank is typed. Deleting the dead `TypedInput` path from `QuizEngine.jsx` is HQ's call.

Not fixed here (HQ's call, not a one-line bug): on the web, a data chunk that fails to load reloads to bare `/play`, which a browser sends to the front door, so the player never sees a screen's own failure text (`src/main.jsx:204-233` with `:299`). And `index.html` loads the Anton face from Google Fonts on every app start, though no app stylesheet uses it.
