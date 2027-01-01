# Project goals

- Status: confirmed
- Last confirmed: 2026-12-30 (cycle 001)

## Profile
- Purpose: Turn a first vertical story into a repeatable local production workflow, from a manual script to an informed next episode.
- Users: Solo Indonesian-speaking creators using a laptop, optionally reviewing on a phone.
- Risk tier: prototype
- Must not fail: Keyless creation, recovery without retyping or duplicate paid work, protection of projects, keys and rendered videos.
- Success measure: Creators can publish a consistent series while retaining control of cost and quality, from a guided first export to evidence-based iteration.
- Out of scope: Automatic publishing, social account integration, replacing the renderer and paid tests.
- Constraints: Keep the current HTML/CSS/JS stack. Include readiness, recovery, quota and feedback in UI/UX work.

## Targets
| ID | Target | Kind | Verify / Signal | Status | Evidence |
|----|--------|------|-----------------|--------|----------|
| G6 | Make the first export self-explanatory | quality | With a fresh profile and installed tools, paste dialogue and find the MP4, cover and caption in at most three clicks without an AI key | met | Cycle 002: fresh keyless Chromium session, one direct export click after entering dialogue. MP4 served, 1080x1920 cover decoded and caption visible in Antrean. |
| G7 | Understand the budget before running production | capability | For batches of 1 and 5, show providers, estimated usage and data sent before starting. Cancelling makes zero production requests | met | Cycle 003: a batch start of 1 and 3 videos listed Gemini for script, voice and checking, the ElevenLabs letter estimate when chosen, and the data sent; dismissing the confirm posted nothing to api/antrean. Keyless builds show only the existing toy-voice confirm. |
| G8 | Keep series continuity under creator control | capability | Preview the recap and returning cast before the next episode and undo unintended appearance or voice changes before rendering | met | Cycle 003: the continuation card shows the remembered thread and every returning character; a changed look or voice adds a restore button that writes the series value back to the stored cast and the project, verified by reapplying the change. |
| G9 | Compare revisions on a phone without losing versions | capability | Show the original, revised video and revision note. Selecting the original triggers neither a new render nor new cost | met | Cycle 003: revised cards show the revision note and a toggle between the original and the current version; `GET asli` streams the stored original mp4 with range support and no render or paid call; covered by uji/ponsel.mjs with a two-version fixture. |
| G10 | Compare opening experiments within one series | capability | Compare two opening types by sample count and median views. Do not declare a winner if either has fewer than two samples | met | Cycle 003: `S.bandingPembuka` groups a series' rated videos by opening type with count and median views; the learning card shows the rows and names a winner only when two types each have two or more videos; uji/banding.mjs covers median, no-winner and series isolation, and the card was read in Chromium with a seeded series. |

## Completed targets — cycle 001
| ID | Target | Kind | Verify / Signal | Status | Evidence |
|----|--------|------|-----------------|--------|----------|
| G1 | Discover the manual route to MP4 without an AI key | capability | From a fresh editor find own script, preview and MP4 controls without credentials | met | Cycle 001: Fresh keyless editor → manual dialog → preview → enabled MP4 action. |
| G2 | Keep primary controls visible and usable | quality | No overlap or clipping at 1366x768 and 390 CSS px wide | met | Cycle 001: All eight tabs fit at 320, 390, 1024 and 1366 px. No body overflow. |
| G3 | Support keyboard and assistive navigation | quality | Operable main navigation and forms with visible focus and programmatic labels | met | Cycle 001: Twenty forward and backward keyboard moves unobscured; script textbox name and description in Chromium accessibility tree. |
| G4 | Recover work instead of restarting | capability | Unapplied script survives reload exactly; missing tools or quota show a way forward without retyping | met | Cycle 001: Both drafts retained on navigation and reload. Missing tools offered installation and resume; simulated quota retry finished without retyping. |
| G5 | Learn from earlier episodes | capability | Below six view-count entries show missing data; after six show a justified opening suggestion and let creators choose or experiment | met | Cycle 001: 0/5/6 observations tested, including ties, absent matches, a median and manual override. |

## Sources
- G6–G10 and revised success measure: user selection after cycle 001, 2026-12-30; README.md:14-26, CHANGELOG.md:7-17, dimotion/produksi.mjs:50.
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
| 2026-12-30 | 001 | Success measure | Creators can find the keyless route, operate the editor across screen sizes and input methods, recover interrupted work, and understand why an opening is suggested. | Creators can publish a consistent series while retaining control of cost and quality, from a guided first export to evidence-based iteration. |
| 2026-12-30 | 001 | Target G6 | unset | Make the first export self-explanatory (unmet) |
| 2026-12-30 | 001 | Target G7 | unset | Understand the budget before running production (unmet) |
| 2026-12-30 | 001 | Target G8 | unset | Keep series continuity under creator control (unmet) |
| 2026-12-30 | 001 | Target G9 | unset | Compare revisions on a phone without losing versions (unmet) |
| 2026-12-30 | 001 | Target G10 | unset | Compare opening experiments within one series (unmet) |
| 2026-12-30 | 002 | Target G6 | unmet | met: verified a one-click export without keys and all three outputs |
| 2027-01-01 | 003 | Target G7 | unmet | met: cost preview with provider list, estimate and data sent; cancel posts nothing |
| 2027-01-01 | 003 | Target G8 | unmet | met: recap and returning-cast preview, with restore for changed look or voice |
| 2027-01-01 | 003 | Target G9 | unmet | met: phone shows the revision note and plays the stored original beside the revised video, no render or cost |
| 2027-01-01 | 003 | Target G10 | unmet | met: per-series opening comparison by count and median views, winner only at two samples each |
