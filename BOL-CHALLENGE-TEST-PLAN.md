# BOL Annual End-of-Year Bible Challenge — QA and launch status

**Audited:** 29 November 2026. **Test date:** Monday 30 November 2026 (Europe/Vienna).

## Current reality, not a launch claim
- Participant service: ACTIVE Supabase Edge Function `bol-challenge-participants`. Public site uses HTTPS.
- Registration, one-time recovery code, stored device session, account recovery: implemented.
- Day 0 `The Borrowed Iron` (2 Kings 6:1–7): implemented; server preserves one immutable entry per participant. Day 0 does not score.
- Existing stored state at audit: two active participant records, one Day 0 submission, zero official submissions. Never print private participant codes in a report.
- Day 0 replay: a participant who has already submitted can now open the case and rehearse without submitting another answer. There is no repeat scoring or mutation. Do not expose correctness to participants.
- Days 1–24: **NOT ACTIVE**. The backend specifically refuses nonzero days with `competition_not_yet_open`. The current site has no approved 24-day question bank; no protected scoring, no real leaderboard. A calendar becoming date-unlocked is not proof that submission is enabled.
- The generic `bible-questions.js` trivia bank is unrelated to the daily competition; never use it as a stand-in for approved challenge questions.
- A newly drafted editorial pack and private key may be prepared separately; do **not** add answer keys to the public repository or reveal them on the site before the agreed finale.

## Browser test checklist for 30 November
1. Open `https://bolchristianfellowship.eu/bible-challenge.html` on a clean browser profile. Confirm the centered welcome scroll always opens.
2. Click **Enter**. Before 2 December, a browser without saved consent must read the rules and acknowledge. With saved consent, it should go directly to the numbered challenge page.
3. Click **Identity**, then use a distinct *test* participant display name. Confirm the recovery code is shown only once and save it privately.
4. Choose **Day 0**. Verify the identity scroll appears before the practice case. Read 2 Kings 6:1–7, choose an option, review the confirmation and submit once.
5. Close and reopen Day 0. It should display the locked-submission message with **Rehearse Day 0 again (no submission)**. Complete a rehearsal and verify the backend still contains only one submission for that participant.
6. In a different device or private session, choose **Recover my account** with the saved display name and recovery code. Check the previously locked Day 0 remains locked.
7. Confirm Days 1–24 remain correctly locked/unavailable before their 07:00 Vienna release, and the leaderboard makes no claim of live official scoring.
8. Click floating **Welcome**, **Rules**, **Challenge**, **Identity**, and **Leaderboard** shortcuts. Test a narrow mobile viewport and check readable type (at least 20px for guidance).
9. Refresh to verify the welcome appears on every page load; accepted rules are remembered, not redisplayed.
10. If a request fails, report the real network error, status code, step and device. Do not claim the answer submitted unless the server acknowledged it.

## Outstanding launch blockers
- Source and approve **24 official** difficult Bible questions, four plausible options each, with unique unambiguous Scripture-grounded answers, hints and an editorially verified **private** answer key.
- Deploy the server-side timed question delivery, protected answer validation, immutable submission per participant/day, deadline enforcement and scoring; verify independently that no key leaks to the client.
- Implement daily and overall leaderboard only after real scoring is operating; reveal official solutions only at the designated Christmas finale.
- Resolve submission-window discrepancy. The website labels **72 hours** as a *proposal*; a draft WhatsApp reminder said *up to seven days*. Neither is an active backend rule. Avoid broadcasting an unapproved duration.
- Approve launch after tests; do not automatically activate an incomplete competition just because a calendar date begins.

## Private practice reference for organiser only
The Day 0 practice source is 2 Kings 6:1–7. Organiser answer is **B** (Elisha cut a stick, threw it in, and the iron floated). This fact is already apparent from the passage. This file is public, so **do not extend it with official Day 1–24 answer keys**.
