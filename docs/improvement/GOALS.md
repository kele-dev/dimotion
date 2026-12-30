# Project goals

- Status: confirmed
- Last confirmed: 2026-12-30 (cycle 001)

## Profile
- Purpose: Turn a first vertical story into a repeatable local production workflow, from a manual script to an informed next episode.
- Users: Solo Indonesian-speaking creators using a laptop, optionally reviewing on a phone.
- Risk tier: prototype
- Must not fail: Keyless creation, recovery without retyping or duplicate paid work, protection of projects, keys and rendered videos.
- Success measure: Creators can find the keyless route, operate the editor across screen sizes and input methods, recover interrupted work, and understand why an opening is suggested.
- Out of scope: Automatic publishing, social account integration, replacing the renderer and paid tests.
- Constraints: Keep the current HTML/CSS/JS stack. Include readiness, recovery, quota and feedback in UI/UX work.

## Targets
| ID | Target | Kind | Verify / Signal | Status | Evidence |
|----|--------|------|-----------------|--------|----------|
| G1 | Discover the manual route to MP4 without an AI key | capability | From a fresh editor find own script, preview and MP4 controls without credentials | met | Cycle 001: Fresh keyless editor → manual dialog → preview → enabled MP4 action. |
| G2 | Keep primary controls visible and usable | quality | No overlap or clipping at 1366x768 and 390 CSS px wide | met | Cycle 001: All eight tabs fit at 320, 390, 1024 and 1366 px. No body overflow. |
| G3 | Support keyboard and assistive navigation | quality | Operable main navigation and forms with visible focus and programmatic labels | met | Cycle 001: Twenty forward and backward keyboard moves unobscured; script textbox name and description in Chromium accessibility tree. |
| G4 | Recover work instead of restarting | capability | Unapplied script survives reload exactly; missing tools or quota show a way forward without retyping | met | Cycle 001: Both drafts retained on navigation and reload. Missing tools offered installation and resume; simulated quota retry finished without retyping. |
| G5 | Learn from earlier episodes | capability | Below six view-count entries show missing data; after six show a justified opening suggestion and let creators choose or experiment | met | Cycle 001: 0/5/6 observations tested, including ties, absent matches, a median and manual override. |

## Sources
- Purpose, users and risk: README.md:3-5, README.md:14-20; user confirmation 2026-12-30.
- Must not fail, scope and constraints: README.md:43, dimotion/produksi.mjs:2, user confirmation 2026-12-30.
- Success and targets: first local setup session, dimotion/aplikasi.js:300-313, CHANGELOG.md:15-17, user confirmation 2026-12-30.

## History
| Date | Cycle | Field | Old | New |
|------|-------|-------|-----|-----|
| 2026-12-30 | 001 | Profile and targets | unset | Confirmed G1–G5 |
| 2026-12-30 | 001 | Target G1 | unmet | met |
| 2026-12-30 | 001 | Target G2 | unmet | met |
| 2026-12-30 | 001 | Target G3 | unmet | met |
| 2026-12-30 | 001 | Target G4 | unmet | met |
| 2026-12-30 | 001 | Target G5 | unmet | met |
