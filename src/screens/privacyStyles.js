// Shared long-form text styles (privacy, help, known issues). Split from
// PrivacyScreen so that screen can be a lazy chunk while App keeps the styles.
export const privacyH2 = {fontSize: 17, fontWeight: 700, color: "var(--text)", margin: "28px 0 10px"};
// overflowWrap: an unbroken address ("policies.google.com/technologies/partner-sites")
// ran 2 past the right edge at 320 (found 2 Dec 2026); it may break anywhere now.
export const privacyP = {fontSize: 15, color: "var(--t2)", marginBottom: 12, overflowWrap: "anywhere"};
export const privacyLi = {fontSize: 15, color: "var(--t2)", marginBottom: 6, overflowWrap: "anywhere"};
