# BOL Annual End-of-Year Bible Challenge — test and publication register

**Updated:** Sunday 29 November 2026 (Europe/Vienna)  
**Visitor test:** Monday 30 November 2026; Day 1 opens Tuesday 1 December 2026 at 07:00 Vienna time.

## Approved programme now loaded
- The organiser supplied and approved 24 daily questions: screenshots for Days 1–8 and full text for Days 9–24.
- All 24 questions, their original four options, Scripture readings, editorial hints and answer keys are stored in the restricted Supabase table `public.bol_challenge_questions_2026` (row-level security on; no direct `anon` or `authenticated` SELECT grant).
- The answer key is **not** stored in the public GitHub repository or served in the initial question response.
- The original approved wording is retained. Editorial note only: Day 14 uses the same passage as Day 0 practice (2 Kings 6:1–7); do not revise without the organiser's permission.
- Website uses `bible-challenge-official.js` and `bible-challenge-official.css` for the full question dialog, hint, review and final confirmation.

## Activation and timing
- Supabase Edge Function `bol-challenge-participants` deployed, **version 3**, with registration, recovery, Day 0 and official-day case/submission/leaderboard/solution endpoints.
- Each case opens at **07:00 Vienna time** on 1–24 December 2026. Server uses 06:00 UTC in December (CET = UTC+1).
- The submission deadline is **72 hours** after the opening, subject to a hard cutoff of **25 December 2026 at 07:00 Vienna time**. Therefore the last cases have shorter windows.
- One final answer per participant per day, enforced with the existing primary key `(participant_id, day)`. Score: 1 for correct, 0 for incorrect. Day 0 remains unscored.
- Correct answers are not returned by `case` or `submit`. Rankings use only scores for cases whose entry windows have **closed**; the Christmas reveal endpoint remains blocked until the final cutoff.
- The welcome appears on each visit and consent is remembered by browser; identity and recovery remain in the existing flow.

## Verified tests
- Database has 24 approved records, with A–D present for every day, unique titles and no malformed records.
- Private question table: RLS enabled; `anon` and `authenticated` cannot SELECT, while `service_role` can SELECT through the server.
- Backend simulation with the deployed function source passed: Day 1 locked before start; unlocked at Vienna 07:00; valid final submission returns 201; duplicate returns 409; daily scores withheld while open; scores available after closure; late submit refused; Christmas key withheld before cutoff and released after.
- The website scripts parse and page element IDs are unique. Full browser production deployment and real cross-device E2E verification are **not yet independently confirmed**.

## Practical browser test (30 November)
1. Open `https://bolchristianfellowship.eu/bible-challenge.html` in a clean profile. The welcome must open automatically; the rules scroll must request consent on a new device.
2. Select **Identity**. Register a *new test display name*, save the recovery code privately, and confirm.
3. Click **Day 0**, read 2 Kings 6:1–7, select an option, review the confirmation and submit. The entry must be locked on the next visit.
4. Select **Rehearse Day 0 again (no submission)** and check the flow can be repeated without any second server submission.
5. On a separate device, recover the participant with name + recovery code and confirm the original submission is still locked.
6. Confirm Days 1–24 are locked until 07:00 Vienna on their own dates. Do not test future-day submissions by bypassing release times.
7. Check the mobile dialogs, scrolling, large text, floating navigation and leaderboard placeholders.
8. Validate the live homepage and contact page separately if checking shared winter styling.

## Important operational notes
- Do not put official solutions into any public JavaScript, HTML, CSS or repository Markdown.
- Do not insert fabricated scores or participant names into leaderboards.
- Do not create real participants or submit official-day answers just to test the system.
- Track any errors with exact device, page, action and response status, excluding private recovery codes.
- After real deployment, recheck the browser at 07:00 Vienna on 1 December for Day 1 activation.

## Confidentiality
All official correct answers remain in the protected database until 25 December 2026 at 07:00 Vienna time. Publish solutions only through the server-gated Christmas reveal.
