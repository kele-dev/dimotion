# Improvement Backlog

Project: dimotion
Last updated: 2026-12-30 (cycle 002)

Score = Impact × Confidence / Effort, adjusted for hotspots.

| ID | Pri | Score | Dimension | Title | Evidence | Effort | Status | Cycle |
|----|-----|-------|-----------|-------|----------|--------|--------|-------|
| IC-001 | P0 | 11.3 | UX & accessibility | Recover both manual script drafts | dimotion/aplikasi.js:364,402,425,428,312-313: Naskah rebuilds from project on tab change; pasted text only in memory. Data loss override; hotspot x1.5; std: practice: Nielsen heuristic 5; goal: G4: recover unapplied scripts | M | done | 001 |
| IC-002 | P1 | 15.0 | UX & accessibility | Offer a keyless starting path before AI setup | dimotion/aplikasi.js:9,137,239,300,327: AI defaults on even when unavailable, credentials and automation precede manual start; hotspot x1.5; std: practice: Nielsen heuristic 6; goal: G1: discover keyless route | S | done | 001 |
| IC-003 | P1 | 15.0 | UX & accessibility | Name the script editor for assistive technology | dimotion/aplikasi.js:364: #teksNaskah has neither label nor accessible name; hotspot x1.5; std: WCAG 2.2 SC 1.3.1; goal: G3: labelled forms | S | done | 001 |
| IC-004 | P1 | 12.0 | UX & accessibility | Keep focus clear of the sticky preview | dimotion/gaya.css:8,31-32: at 390x844 Shift+Tab to MP4 focuses y12–56 under preview ending at y352; std: WCAG 2.2 SC 2.4.11; goal: G3: visible focus | S | done | 001 |
| IC-005 | P1 | 12.0 | UI | Keep Video and other tabs in view on narrow screens | dimotion/gaya.css:37-38,60: 400px strip inside 358px; Video spans x360–415 with clipping at x374 even before Antrean appears; std: none: judgement; goal: G2: unclipped controls | S | done | 001 |
| IC-006 | P1 | 12.0 | UX & accessibility | Meet light-theme text contrast on both surfaces | dimotion/gaya.css:4,15 and dimotion/ponsel.css:4,19: white on #d8432e is 4.41:1 at 16px, accent on card 4.34:1; std: WCAG 2.2 SC 1.4.3; goal: G2: readable controls | S | done | 001 |
| IC-007 | P1 | 9.0 | UX & accessibility | Honor the character AI opt-out in direct MP4 | dimotion/aplikasi.js:295,344,348 and dimotion/produksi.mjs:137,73: manual queue discards the unchecked option and calls Gemini with a configured key; hotspot x1.5; std: practice: Nielsen heuristic 3; goal: Must not fail: preserve creator control over paid work | M | done | 001 |
| IC-008 | P1 | 9.0 | UX & accessibility | Explain opening suggestions using actual view evidence | dimotion/aplikasi.js:161,245-248 and dimotion/otomatis.js:412,466: stats are separate from choice; only an AI badge at selection, no matched evidence or insufficient-signal note; hotspot x1.5; std: practice: Nielsen heuristic 6; goal: G5: informed experimentation | M | done | 001 |
| IC-009 | P1 | 9.0 | UI | Group editing tools and story ideas by task | dimotion/index.html:23-24, dimotion/aplikasi.js:384-406,621: seven web or eight desktop peer tabs; two rows at 390px. Keep four desktop destinations, move Ideas under Start and four tools into Edit; hotspot x1.5; std: none: judgement; goal: G6: simplify the first export path | M | done | 002 |
| IC-010 | P1 | 9.0 | UX & accessibility | Keep the creation form above optional settings | dimotion/aplikasi.js:308-314: AI flow puts credentials, services, automatic creation and schedule before writing. Collapse setup and automation, preserving visible errors and key shortcuts; hotspot x1.5; std: practice: Nielsen heuristic 8; goal: G6: prioritize creation over setup | M | done | 002 |
| IC-011 | P1 | 15.0 | UX & accessibility | Show queued jobs and results before batch tools | dimotion/aplikasi.js:190,207-214: direct export navigates to a batch form and phone controls before progress and results. Put jobs first and fold batch input when populated; hotspot x1.5; std: practice: Nielsen heuristic 1; goal: G6: find the first export | S | done | 002 |

## Archive

| ID | Pri | Score | Dimension | Title | Evidence | Effort | Status | Cycle |
|----|-----|-------|-----------|-------|----------|--------|--------|-------|

## Status legend

Proposed: awaiting choice. Picked: selected. In-progress: under implementation. Done: verified and committed. Blocked: unresolved. Deferred: reconsider later. Stale: evidence gone. Rejected: declined.
