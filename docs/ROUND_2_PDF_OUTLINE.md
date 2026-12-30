# BriefReady — Round 2 Submission Outline

- **Date:** December 30, 2026
- **Team:** Team ComX (Shreyas Chandrakant Patankar)
- **Tagline:** *"Don't just generate a project brief. Know whether your project is ready to begin."*
- **Live Demo:** https://briefready-comx.vercel.app/ (zero sign-in required)
- **GitHub Repository:** https://github.com/shreyaspatankar-07/BriefReady
- **Demo Video:** https://drive.google.com/file/d/1lo6DInE74LKUHT9WTjElCXDenzdwV66C/view?usp=sharing (BriefReady_DemoVideo.mp4 — zero sign-in required)

---

## Executive Update

In Round 1, BriefReady was a concept for preventing premature project kickoffs. In Round 2, Team ComX shipped a working, 100% local browser application built with React, TypeScript, Vite, and Tailwind CSS v4. Every analysis step—extraction, conflict auditing, weighted readiness scoring, and output generation—runs deterministically in-browser with zero backend, zero external AI APIs, and zero telemetry.

*Note: `H01–H06` peer-authored cases and the primary user survey remain **pending / not yet completed**.*

---

## Screenshot Placement Guide (`docs/screenshots/`)

1. `docs/screenshots/01-example2-desktop.png` — Desktop view of Example 2 showing the 3-column Kanban board (`Missing`, `Unclear`, `Confirmed`) and Readiness Score.
2. `docs/screenshots/02-example3-conflicts.png` — Desktop view of Example 3 showing the `Page count mismatch` `ConflictBanner`, excluded `login system`, `Blockers Only (4)` vs `3 Blockers` KPI card, and `Missing`/`Unclear`/`Confirmed` column counts.
3. `docs/screenshots/03-explain-score.png` — `Explain Score` modal showing the 9-category breakdown, `Blocker?` column, and N/A justification controls.
4. `docs/screenshots/04-mobile-375.png` — `375px` mobile responsive layout showing the stacked header, 2x2 KPI strip (`45%`, `4 / 9`, `2 Blockers`, `BLOCKED`), and highlighted `Client Request` box with zero horizontal overflow.
5. `docs/screenshots/05-dev-blueprint.png` *(Optional)* — Toggled-ON **Developer Roadmap & Stack Blueprint** panel showing Phase 0 readiness gating, local SVG stack logos, and 3 sub-tabs.

*Note: Screenshots `01–04` were captured prior to the optional `Dev Blueprint` sidebar link and `BLOCKING CATEGORIES` label rename.*

---

## Completed Round 2 Features

- 4-phase local deterministic pipeline (`src/engine/`: `extract` -> `audit` -> `score` -> `generate`).
- 3-column Kanban board (`Missing`, `Unclear`, `Confirmed`) + isolated `Explicit Exclusions`.
- UTF-16 `<mark>` quote highlighting with click-to-highlight card linking (`SourcePanel.tsx` -> `ClassificationPanel.tsx`).
- Weighted 9-category Readiness Score + Critical Blocker Override + `Explain Score` N/A guardrails.
- Conflict/contradiction & revision detection (`ConflictBanner.tsx`).
- 4 project-type rubrics (`Website`, `E-commerce`, `Mobile app`, `Branding`) + `General` fallback with sidebar auto-expand & manual switching.
- Inline edits, `+ Add User Note / Clarification`, `Mark Resolved`, and live score delta toast.
- Interactive `Client Questions` inline replies bound by `targetItemId`.
- `Human Sign-off` snapshots listed under `MY REVIEWS` (with the timestamp stored and shown in the item's `title` tooltip).
- Editable brief, checklists, and wrapping export toolbar (`Copy Brief`, `Copy Checklist`, `Copy Questions`, `Send via Email`, `Download .md`, `Print / Save PDF`).
- **Optional Developer Roadmap & Stack Blueprint (OFF by default):** Pure rule-based TypeScript (`src/data/techPlaybook.ts`) with in-memory toggle state, 20 self-hosted inline SVG logos (`src/components/TechLogos.tsx`), Phase 0 readiness gating, explicit exclusion skipping, 5 playbooks, 3 sub-tabs, and standalone `Copy Blueprint` with manual fallback (zero leakage into client-facing exports, zero external URLs).
- **Parser & State Hardening:** Parenthesized page-list stop at `)`, negation-first extraction into `Explicit Exclusions`, manual `Project Type` preservation (ignoring negated keywords), conflicting budgets, exclusion-vs-inclusion conflicts, relative duration conflicts, empty `Run Review` & blank-note inline alerts, immediate stale XSS warning clearing, and `Clear Session` unchecking `Save draft locally`.

---

## Tech & Implementation Details

- **Stack:** React 19, TypeScript 7 (`strict: true`), Vite 8, Tailwind CSS v4 (`@tailwindcss/vite`), Vitest 5, Oxlint.
- **Security (`vercel.json`):** Strict CSP (`default-src 'self'`, `script-src 'self'`, `connect-src 'self'`, `object-src 'none'`, `frame-ancestors 'none'`), `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`.
- **Verification:** `npm run typecheck` (exit `0`), `npm run lint` (`0` warnings, `0` errors across **37 files**, 116 rules, 25ms), `npm run test:run` (**5 test files, 87/87 tests passing**: `evidence.test.ts`: 21, `exportBrief.test.ts`: 6, `techPlaybook.test.ts`: 7, `benchmark.test.ts`: 46, `integration.test.ts`: 7), `npm run build` (`267ms`: `dist/index.html` `0.81 kB`, `dist/assets/index-C4pzWQvP.css` `37.01 kB`, `dist/assets/index-D8OidWHZ.js` `365.99 kB`).

---

## Round 1 -> Round 2 Changes

| Area | Round 1 Plan | Round 2 Implementation |
| --- | --- | --- |
| UI & Onboarding | Static brief preview | 3-column Kanban UI + 3 one-click worked examples |
| AI / Privacy | Considered external AI / Adaption Labs | 100% local deterministic TypeScript; zero external APIs |
| Tooling | Basic lint/test | Oxlint + strict TypeScript + Vitest (87/87 tests across 5 test files; 37 linted files) |
| Team Identity | Mixed naming | Standardized on **Team ComX** |
| Scope | Full conflict & revision history | Deferred deeper deadline/budget conflicts & full history to Round 3 |

---

## Three Major Improvements Planned for Round 3

| Improvement | Goal |
| --- | --- |
| Transparent Score-Deduction Breakdown & N/A Audit Trail | Per-category point deductions and structured N/A justification log |
| Deeper Conflict & Intent Intelligence | Beyond baseline budget/exclusion/duration checks: multi-currency normalization, calendar-date arithmetic, multi-step revision histories, and `H01–H06` |
| Refined Provenance Lifecycle & Live Export Sync | Inline resolution history per item and live-synced Markdown/PDF previews |

---

## Integrity, Incognito Checklist & AI-Assistance Disclosure

- **Incognito Check:** Tested at https://briefready-comx.vercel.app/ with zero sign-in, zero cookies, and zero network requests after initial load.
- **AI-Assistance Disclosure:** AI coding assistants were used to accelerate TypeScript/React implementation, QA fixes, and documentation; all deterministic engine rules, tests, and final outputs were verified locally via `npm run typecheck`, `npm run lint`, `npm run test:run`, and `npm run build`.
