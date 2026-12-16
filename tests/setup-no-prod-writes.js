// No unit test may write to the production database (16 Dec 2026).
//
// api/c.js records every share-link visit through Supabase's
// record_funnel_event RPC, with the production URL and key baked in. The share
// link tests (challenge-store-redirect, share-link-title, share-picture,
// share-detail) call the real handler, so every `npm run build`, locally and
// in both CI jobs, wrote a few hundred "human" loop-hit rows with no country
// into production funnel_events. Between 14 and 16 Dec that was about 1,315 of
// 1,318 human share-link visits: the share loop looked busy and was not.
//
// Any fetch to a Supabase REST or RPC endpoint is answered here with an empty
// 204 instead of leaving the machine. Every other fetch is untouched.
const realFetch = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const url = typeof input === 'string' ? input : input?.url || String(input);
  if (/\.supabase\.co\/(rest|functions|auth)\//.test(url)) return new Response(null, { status: 204 });
  return realFetch(input, init);
};
