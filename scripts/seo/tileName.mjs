// A related-quiz tile's name, as HTML.
//
// The trailing "quiz" (or "Questions and Answers") repeats the section heading
// ("Pick a quiz", "More quizzes to try"). It goes in its own span, which the
// page hides from sight on a phone but keeps in the link text. So a two-column
// tile shows "Robert Lewandowski" on two whole lines instead of cutting a word
// to make room for the suffix, while crawlers and screen readers still read
// "Robert Lewandowski quiz".
const esc = (s) =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

export function tileName(name) {
  const m = /^(.+?)(\s+(?:Quiz\s+)?(?:quiz|Questions and Answers))$/i.exec(String(name));
  if (!m) return esc(name);
  return `${esc(m[1])}<span class="tq">${esc(m[2])}</span>`;
}
