# BriefReady — Zero-Assumption Project Readiness Workspace

> *"Don't just generate a project brief. Know whether your project is ready to begin."*

- **Team:** Team ComX (Shreyas Chandrakant Patankar)
- **Live Demo:** https://briefready-comx.vercel.app/ (zero sign-in required)
- **GitHub Repository:** https://github.com/shreyaspatankar-07/BriefReady
- **Demo Video:** https://drive.google.com/file/d/1lo6DInE74LKUHT9WTjElCXDenzdwV66C/view?usp=sharing (BriefReady_DemoVideo.mp4 — zero sign-in required)

---

## Problem & Approach

Freelancers, agencies, and product teams routinely kick off projects from ambiguous client messages, risking scope creep, missed deadlines, and unstated assumptions. BriefReady is a **100% local, deterministic pre-kickoff Kanban workspace** that audits pasted client requests in the browser before work begins—never fabricating missing decisions, never calling external AI APIs, and never sending client text off-device.

---

## Setup & Verification Commands

```bash
npm install
npm run dev
npm run typecheck
npm run lint
npm run test:run
npm run build
```

---

## Completed Round 2 Features

- **4-Phase Local Pipeline:** Pure TypeScript analysis under `src/engine/` (`extract` -> `audit` -> `score` -> `generate`), deterministic byte-for-byte with zero network calls.
- **3-Column Kanban Board + Isolated Exclusions:** Organizes extracted items into `Missing`, `Unclear`, and `Confirmed` columns (`ClassificationPanel.tsx`), with `Explicit Exclusions` stored and displayed separately.
- **UTF-16 `<mark>` Quote Highlighting & Click-to-Highlight Linking:** Every `EvidenceQuote` is validated against `originalText.slice(startIndex, endIndex) === quote`. Clicking a highlighted phrase in `SourcePanel.tsx` smoothly scrolls to and highlights the corresponding item card.
- **Weighted 9-Category Readiness Score & `Explain Score` Modal:** Computes a 0–100% score with Critical Blocker Override and N/A justification guardrails (`ExplainScoreModal.tsx`).
- **Conflict & Revision Detection:** Flags contradictory statements (e.g., Example 3) and revision/superseded items (`ConflictBanner.tsx`).
- **Project-Type Rubrics:** 4 project-type rubrics (`Website`, `E-commerce`, `Mobile app`, `Branding`) plus `General` fallback (`src/data/rubrics.ts`, `RubricPanel.tsx`) with auto-expand from the sidebar and manual switching.
- **Inline Edits, Notes & Live Score Delta Toast:** Supports inline label/status/blocker edits, `+ Add User Note / Clarification` (without fabricating client quotes), `Mark Resolved`, and a 2.5-second live score delta toast (`55% -> 70% (+15%)`).
- **Interactive `Client Questions`:** Inline reply boxes under each question bound directly to `targetItemId` (`ClientQuestionEntry`), updating the target item to `Confirmed` and recalculating the score live.
- **`Human Sign-off` Snapshots:** Confirmation modal with optional reviewer name, recording a snapshot listed under `MY REVIEWS` in `Sidebar.tsx` (with the timestamp stored and shown in the item's `title` tooltip).
- **Outputs & Export Toolbar:** Editable brief, confirmed/unresolved checklists, and a wrapping export toolbar (`Copy Brief`, `Copy Checklist`, `Copy Questions` with manual fallback, `Send via Email` `mailto:`, `Download .md`, and `Print / Save PDF` with `@media print` styling).
- **3 One-Click Examples & Privacy Controls:** Built-in worked examples (`src/data/examples.ts`), in-memory state by default, opt-in unencrypted `localStorage` draft persistence (OFF by default; `Clear Session` resets state and unchecks the toggle), immediate stale XSS warning clearing on edit, and inline validation alerts for empty `Run Review` (`"Paste a client request before running a review"`) and blank user notes (`"Enter a note before adding"`).
- **Optional Developer Roadmap & Stack Blueprint (OFF by default):** Pure rule-based TypeScript (`src/data/techPlaybook.ts`) with in-memory toggle state, 20 self-hosted inline SVG logos (`src/components/TechLogos.tsx`), Phase 0 readiness gating, explicit exclusion skipping, 5 playbooks (`website`, `ecommerce`, `mobile`, `branding`, `general`), 3 sub-tabs (`Recommended Stack`, `Build Roadmap`, `Senior Guardrails`), and standalone `Copy Blueprint` with manual fallback—zero leakage into client-facing exports and zero external URLs.
- **Parser & Conflict Hardening:** Parenthesized page-list extraction stops at `)`, negation-first extraction (`no`, `without`, `don't (add|want|need)`, `skip (any)?`, `no ... needed`) routes to `Explicit Exclusions`, manual `Project Type` is preserved on `Run Review` while negated keywords are ignored in auto-detection, and conflicts cover conflicting budgets, exclusion-vs-inclusion contradictions, and relative durations.

---

## Tech Stack, Security & Boundaries

- **Stack:** React 19, TypeScript 7 (`strict: true`), Vite 8, Tailwind CSS v4 (`@tailwindcss/vite`), Vitest 5, Oxlint.
- **CSP & Privacy (`vercel.json`):** Strict `Content-Security-Policy` (`default-src 'self'`, `script-src 'self'`, `connect-src 'self'`, `object-src 'none'`, `frame-ancestors 'none'`), `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, and `Permissions-Policy` locking down device APIs.
- **Zero Backend / Zero AI / Zero Accounts:** No server, no external LLM/inference APIs, no analytics, no login.
- **Language & Input Guidance:** Deterministic rules are English-language only; user text of any language (including emoji/non-BMP) is preserved with UTF-16 safe offsets. Inputs over `10,000` characters may impact browser responsiveness.
- **Evaluation Status:** `H01–H06` peer-authored cases and the primary user survey remain **pending / not yet completed**.

---

## Verification & QA Summary (Dec 30, 2026)

- **`npm run typecheck` (`tsc --noEmit`):** exit code `0`.
- **`npm run lint` (`oxlint`):** `0 warnings and 0 errors` across **37 files** (116 rules, 25ms).
- **`npm run test:run` (`vitest run`):** **5 test files, 87/87 tests passing** (`evidence.test.ts`: 21, `exportBrief.test.ts`: 6, `techPlaybook.test.ts`: 7, `benchmark.test.ts`: 46, `integration.test.ts`: 7).
- **`npm run build` (`tsc -b && vite build`):** `267ms` (`dist/index.html`: `0.81 kB`, `dist/assets/index-C4pzWQvP.css`: `37.01 kB`, `dist/assets/index-D8OidWHZ.js`: `365.99 kB`).
- **QA Fixes Verified:** Resolved `BUG-01`–`BUG-05`, Q1->Q2 question reply `targetItemId` binding, `Outputs` toolbar wrapping for `Print / Save PDF`, `DEF-01` (`Review Board` sidebar scroll-to-top), and parser/state hardening (parenthesized page-lists, negation-first exclusions, manual Project Type preservation, budget/exclusion/timeline conflicts, empty-input & blank-note alerts, stale XSS clearing, and `Clear Session` unchecking `Save draft locally`).
- **Docs & Evidence:** [QA Test Report](docs/QA_TEST_REPORT.md) | [Round 2 PDF Outline](docs/ROUND_2_PDF_OUTLINE.md) | [Screenshots](docs/screenshots/)

---

## Changes from Round 1 Plan

- Adopted a 3-column Kanban UI and 1-click worked examples for immediate judge onboarding.
- Excluded external AI APIs (including Adaption Labs) to preserve 100% local, zero-API browser privacy.
- Standardized on Oxlint + strict TypeScript + Vitest (`87` passing tests).
- Unified branding under **Team ComX** across repo, docs, and deployment.
- Deferred deeper deadline/budget conflict heuristics and full revision history to Round 3.

---

## Three Major Improvements Planned for Round 3

1. **Transparent Score-Deduction Breakdown & N/A Audit Trail:** Show exact point deductions per category and persist a structured N/A justification log.
2. **Deeper Conflict & Intent Intelligence:** Build beyond the baseline conflicting-budget, exclusion-vs-inclusion, and relative-duration checks with generalized multi-currency budget normalization, calendar-date arithmetic, multi-step requirement revision histories, and the pending `H01–H06` held-out suite.
3. **Refined Provenance Lifecycle & Live Export Sync:** Add inline resolution history per item and live-synced Markdown/PDF export previews.
