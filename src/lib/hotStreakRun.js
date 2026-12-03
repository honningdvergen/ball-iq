// One Hot Streak run's answers, kept apart from the clock (3 Dec 2026).
//
// The finish used to count the questions moved past (`total: idx`), which left
// out the question answered as the run ended: a miss that spends the last
// seconds, or the clock running out during a right answer's reveal. Five right
// then a run-ending miss read "5 of 5" and counted as perfect. The count is now
// every answer given, right plus missed, and each miss's number in the list
// (`at`) comes from the same count, so the two cannot disagree.
//
// A miss keeps the Quiz's shape ({ id, q, correct, user, cat, hint }, English
// option texts: the list shows them in the player's language and a report files
// the English), plus `at`. No list of every answer: it would feed the rating.

export const newHotStreakRun = () => ({ right: 0, missed: [] });

export function hotStreakAnswer(run, q, choice) {
  if (choice === q.a) return { right: run.right + 1, missed: run.missed };
  const at = run.right + run.missed.length + 1;
  return { right: run.right, missed: [...run.missed, { id: q.id, q: q.q, correct: q.o[q.a], user: q.o[choice], cat: q.cat, hint: q.hint, at }] };
}

export const hotStreakFinish = (run) => ({
  score: run.right,
  total: run.right + run.missed.length,
  bestStreak: run.right,
  wrongAnswers: run.missed,
});
