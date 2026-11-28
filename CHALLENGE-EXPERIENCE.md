# Annual End-of-Year Bible Challenge 2026 — live UI

The approved three-screen design has been implemented in **`bible-challenge.html`**, **`challenge-experience.css`**, and **`challenge-experience.js`**. Original vector artwork lives in `images/challenge-nativity.svg` and `images/challenge-parchment.svg`.

## Three-stage flow

1. **Annual challenge welcome scroll** — animated parchment, Nativity illustration, "Click here to enter". The welcome is shown **every time the challenge page is loaded or refreshed**, regardless of the device or previous consent. The Welcome floating navigation button also reopens it on demand. The optional `bol-challenge-welcome-seen-2026-v1` records a previous entry so the message can acknowledge returning visitors, but never suppresses the welcome.
2. **Instruction and consent scroll** — shown automatically after the welcome only if consent has not been recorded and the **Vienna local time is earlier than 2026-12-02 00:00** (i.e. through 1 December, 23:59). The user must scroll to the end and acknowledge the final-answer rule. Existing compatible key: `bol-challenge-rules-read-2026-v1=yes`. After the cutoff, the instructions never open automatically; the user can still review rules from the Rules section manually.
3. **Challenge page** — the header says "Lift the Veil of Revelation" and contains Day 0 practice plus 24 numbered veils. Clicking any veil opens the **Your Bible Challenge Identity** parchment modal first. A user can register, recover a pass, or confirm the existing identity. When registered and any first-time recovery code has been acknowledged, the Continue action returns to the selected veil. Day 0 retains the existing practice question and secure submission flow. Official days remain inaccessible for submission until the backend is activated.

## Registration and scoring safeguards

The secure participant service and token, register/recover, and practice submission code are **unchanged** in `bible-challenge-preview.js`. The new experience file does not store or expose recovery codes or issue API requests. New recovery codes remain shown only at creation. Returning participant cards do not fabricate or redisplay a private code.

The floating navigation goes to **Welcome, Challenge, Identity, Leaderboard, Rules, Top**, following desktop scrolling and becoming a bottom bar on narrow screens. When participant access is validated on the current device, the **current December day's veil glows gold**; before 1 December the upcoming Day 1 is marked **UP NEXT**, without claiming it is available for submission.

## Verification checklist

- First visit before 2 December 2026 00:00 Vienna: welcome → rules (scroll and consent required) → identity modal.
- Same browser re-entry after consent: the welcome still opens every visit, but the rules and consent are not repeated.
- First visit after cutoff: welcome → calendar, without automatic rules.
- Click Day 0: identity modal, then existing secure Day 0 experience after registration or recovery.
- Click locked Day 1–24: identity modal first, then the original unavailable message; do **not** claim official questions have been activated.
- Recovery code appears only during registration; reload retains registered participant when the API token is valid.
- Keyboard: dialogs trap focus, and required consent cannot be dismissed with Escape.
- Mobile: the fixed vertical navigation becomes a bottom bar; scrolls remain scrollable and reduced-motion preference suppresses animated movement.

The Challenge page uses a **fixed Midnight & Gold theme** independent of the remembered site-wide theme setting. The theme toggle is hidden on this page only, while the original theme preference remains available on other pages. The header dropdown has an explicit ivory background and dark text for contrast. The vector parchment and Nativity artwork were created specifically for this implementation rather than embedding a third-party Vecteezy asset. The challenge landing banner uses the restored original animated midnight-and-gold gradient (not a cartoon Nativity background). All three scroll dialogs are centered in the viewport, with scrollable content and accessibility text of at least 20 CSS pixels (approximately 15 points).

**Deployment:** GitHub `main` commits are source changes. Confirm the website deployment and perform browser tests before considering live publication verified.
