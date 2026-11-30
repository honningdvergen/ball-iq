// Sprint #63 EE4 — desktop quiz-screen audit at 1280 + 1920.
//
// Sprint #27 Y1 deferred the quiz-screen desktop audit to V1.1 because
// "mid-game state was hard to seed programmatically". Trying again: we
// click into each mode from Home as a guest, wait for the first question
// to render, and screenshot the mid-quiz layout at desktop widths.
//
// Output: test-results/sprint63-ee4-{mode}-{viewport}.png — one per
// mode × viewport combination. Alex reviews and triages.
//
// Run:
//   npx playwright test sprint63-ee4 --project=desktop-1280 --project=desktop-1920
//
// Targets balliq.app live so we audit what users actually see.

import { test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    try {
      localStorage.setItem('ballIQ_guestMode', 'true')
      localStorage.setItem('biq_onboarded', '1')
      localStorage.setItem('biq_first_tip_shown', '1')
      localStorage.setItem('biq-splash', 'shown')
    } catch {}
  })
})

async function shotMode({ page, testInfo, modeName, openLocator, chip, url }) {
  await page.goto(url || '/play?tab=home')
  await page.waitForLoadState('networkidle')
  await page.waitForTimeout(800)
  // A mode with no row on Home is opened by its own link (`url`): nothing to tap.
  if (!url) {
    const entry = openLocator(page)
    if (!(await entry.count())) {
      await page.screenshot({
        path: `test-results/sprint63-ee4-${modeName}-${testInfo.project.name}-NOENTRY.png`,
        fullPage: true,
      })
      return
    }
    await entry.first().click()
  }
  // Quiz-screen modes (16 Oct 2026): pick the chip, then the one Start button.
  if (chip) {
    await page.locator('.qz-chip').filter({ hasText: chip }).first().click()
    await page.locator('.qz-start').click()
  }
  // First question reaches the DOM within ~1500ms in normal conditions.
  // We don't interact — just want the mid-quiz steady-state layout.
  await page.waitForTimeout(2200)
  await page.screenshot({
    path: `test-results/sprint63-ee4-${modeName}-${testInfo.project.name}.png`,
    fullPage: true,
  })
}

test("Footle mid-play", async ({ page }, testInfo) => {
  await shotMode({
    page, testInfo, modeName: 'footle',
    // Mobile card is .footle-hero; desktop (>=1024px) hides it and shows the
    // inline DesktopFootleHero whose CTA is .ffh-cta. A hidden element still
    // counts, so filter for the visible one or the click hangs on desktop.
    openLocator: (p) => p.locator('.footle-hero, .ffh-cta').filter({ visible: true }),
  })
})

test("Today's 7 mid-quiz", async ({ page }, testInfo) => {
  await shotMode({
    page, testInfo, modeName: 'todays7',
    openLocator: (p) => p.locator('.todays-seven-secondary'),
  })
})

for (const [modeName, label, chip, url] of [
  // Classic and Legends are chips on the Quiz screen since 16 Oct 2026.
  ['classic', 'Quiz', 'Everything'],
  ['survival', 'Survival'],
  // Hot Streak's row left Home on 25 Nov 2026: opened by its link.
  ['hotstreak', 'Hot Streak', undefined, '/play?game=hotstreak'],
  ['legends', 'Quiz', 'Legends'],
  // 'balliq' removed — the Ball IQ Test mode was killed 2026-08-10.
  // Chaos left the Quiz screen on 30 Nov 2026: opened by its link.
  ['chaos', 'Chaos', undefined, '/play?game=chaos'],
  // 'wc2026' removed: the World Cup 2026 tile left Home on 22 Jul 2026
  // (359f633b) and the mode is retired (0 plays since 5 Aug), so this case
  // looked for a .play-card that no longer exists.
]) {
  test(`${modeName} mid-quiz`, async ({ page }, testInfo) => {
    await shotMode({
      page, testInfo, modeName,
      openLocator: (p) => chip ? p.locator('.quiz-entry') : p.locator('.home-list .todays-seven-secondary').filter({ hasText: label }),
      chip, url,
    })
    // Classic tap opens a difficulty picker rather than the quiz directly.
    if (modeName === 'classic') {
      const med = page.locator('button').filter({ hasText: /Medium/i }).first()
      if (await med.count()) {
        await med.click()
        await page.waitForTimeout(1500)
        await page.screenshot({
          path: `test-results/sprint63-ee4-${modeName}-${testInfo.project.name}.png`,
          fullPage: true,
        })
      }
    }
  })
}
