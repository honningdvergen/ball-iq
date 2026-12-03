// The old Stump a mate link (balliq.app/q?id=...). Stump a mate was retired on
// 24 Nov 2026, so a link still out in a chat sends the visitor to the home page
// with a 307, quietly. Any utm_ tag on the link rides along so a visit from an
// old share is still counted where it came from. Nothing else on the link (the
// question id, its text, the sender's name) is passed on.

export const config = { runtime: 'edge' };

export default function handler(req) {
  const url = new URL(req.url);
  // One line per hit, so the logs show whether old links still arrive.
  // Grep Vercel logs for t:"loop-hit" with loop:"q".
  console.log(JSON.stringify({ t: 'loop-hit', loop: 'q', retired: true }));
  const dest = new URL('/', url.origin);
  for (const [k, v] of url.searchParams) {
    if (/^utm_[a-z_]+$/i.test(k)) dest.searchParams.append(k, v);
  }
  return new Response(null, {
    status: 307,
    headers: {
      location: dest.toString(),
      'cache-control': 'public, max-age=0, s-maxage=300',
    },
  });
}
