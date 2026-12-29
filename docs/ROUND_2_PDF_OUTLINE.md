# BriefReady — HackTheFuture Round 2 Updated Project PDF Outline

---

## 1. Cover Details

- **Project Title:** BriefReady — Zero-Assumption Project Readiness Workspace
- **Tagline:** *"Don't just generate a project brief. Know whether your project is ready to begin."*
- **Team Name:** **Team ComX**
- **Author / Lead:** Shreyas Chandrakant Patankar
- **Competition:** HackTheFuture Round 2 — The Build
- **Live Working Project Link (zero sign-in required):** https://briefready-comx.vercel.app/
- **Source-Code Repository Link:** https://github.com/shreyaspatankar-07/BriefReady
- **Submission Date:** December 30, 2026

---

## 2. Executive Update

In Round 1, Team ComX proposed **BriefReady** as a pre-kickoff readiness workspace to stop agencies and freelancers from starting projects on vague, incomplete, or contradictory client briefs.

In Round 2, we delivered the working browser product: a **100% local, deterministic TypeScript Kanban review workspace** deployed on Vercel with **zero login wall**, **zero backend**, and **zero external AI APIs**. Users can paste any client brief—or explore 3 built-in worked examples—and immediately inspect a **Missing / Unclear / Confirmed** 3-column Kanban board, an isolated **Explicit Exclusions** box, default `<mark>` UTF-16 quote highlights, a weighted 9-category Readiness Score, and copy-ready outputs.

---

## 3. Screenshot Placement Guide (`docs/screenshots/`)

1. **`docs/screenshots/01-example2-desktop.png`**  
   *Caption:* Initial landing state (`Example 2: Portfolio`, `45%` score, `4 / 9` resolved, `2 Blockers`, `BLOCKED` gate) showing the dark-slate collapsible sidebar, 4-card KPI strip, default `<mark>` quote highlights with legend, and 3-column Kanban board.
2. **`docs/screenshots/02-example3-conflicts.png`**  
   *Caption:* `Example 3: Contradictions` showing the dual-quote `3 vs 5` page-count mismatch Conflict Banner and `"login system"` isolated under **Explicit Exclusions** (never under Confirmed Deliverables).
3. **`docs/screenshots/03-explain-score.png`**  
   *Caption:* `Explain Score` modal open showing the 9-category weight table, resolution basis, N/A applicability guardrails, and sticky `Close` button.
4. **`docs/screenshots/04-mobile-375.png`**  
   *Caption:* `375x812` mobile responsive viewport with slide-over navigation and zero horizontal overflow (`scrollWidth: 375 <= innerWidth: 375`).

---

## 4. Completed Features

### Core Baseline
- 4-phase deterministic local pipeline (`ingest` → `extract` → `audit` → `score` + `generate`)
- 3-column Kanban board (**Missing**, **Unclear**, **Confirmed**) + isolated **Explicit Exclusions** box
- Editable Brief, **Confirmed Deliverables & Agreed Facts / Unresolved Decisions** checklists, and Prioritised Client Questions
- One-click Copy Brief / Checklist / Questions with manual-copy fallback modal

### Round 2 Differentiators
- Default `<mark>` UTF-16 quote highlighting in `Highlight` mode (`Confirmed`, `Unclear`, `Conflict`, `Exclusion`) with color-swatch legend and click-to-jump quote chips
- Weighted 9-category Readiness Score + Critical Blocker Override (`BLOCKED`) + `Explain Score` modal with N/A guardrails (`project_objective` and `deliverable_type` cannot be marked N/A; optional categories require a written reason)
- Conflict & revision detection (page-count mismatch, inclusion/exclusion contradiction, deadline conflict, `superseded` revision)
- 4 project-type rubrics (`website`, `ecommerce`, `mobile`, `branding`) + `general` fallback with manual switching
- Inline item editing, `user_added` notes (`evidence: []`), live score recalculation, and automatic **Human Sign-off** invalidation on material edits
- 3 one-click worked examples (`Example 1: Vague`, `Example 2: Portfolio`, `Example 3: Contradictions`) in a collapsible dark-slate sidebar

### Privacy, Security & Accessibility
- Zero backend, zero external AI APIs, zero analytics/telemetry, zero login
- Strict CSP & security headers in `vercel.json` (`default-src 'self'`, `script-src 'self'`, `connect-src 'self'`, `object-src 'none'`, `frame-ancestors 'none'`)
- Opt-in `localStorage` draft persistence (**OFF by default**) with plain-language unencrypted-storage warning and `Clear Session`
- Inert plain-text rendering (zero `dangerouslySetInnerHTML`, `innerHTML`, `eval`, or auto-linked URLs)
- Keyboard navigation (`Tab`, `Escape` modal close, focus rings) and non-color-only status labels

---

## 5. Technology & Implementation Details

- **Stack:** React 19, Vite 8, TypeScript (`"strict": true`), Tailwind CSS v4 (`@tailwindcss/vite`), Vitest, Oxlint, deployed as a static site on Vercel.
- **4-Phase Local Pipeline (`src/engine/`):** Pure TypeScript functions with no React, DOM, `window`, `localStorage`, or network calls.
- **UTF-16 Evidence Invariant:** Every `EvidenceQuote` is validated against `originalText.slice(startIndex, endIndex) === quote` (`src/engine/evidence.ts`).
- **Storage, CSP & Inert Text:** `briefready_draft_v1` and `briefready_persist_opt_in_v1` are never written until opted in; `Clear Session` removes saved drafts and leaves them absent.
- **Verified Vitest Counts (`npm run test:run`):**
  - `src/engine/__tests__/evidence.test.ts`: **21 passed**
  - `src/engine/__tests__/benchmark.test.ts`: **43 passed** (`C01–C18`)
  - `src/engine/__tests__/integration.test.ts`: **7 passed**
  - **Total:** **3 test files passed, 71 tests passed** (`tsc --noEmit`: 0 errors; `oxlint`: 0 warnings, 0 errors).
- **Verified Full Prototype Playwright E2E (`http://localhost:5173/`, `2026-12-29T16:36:03.598Z`):** **11 / 11 flows passed**, `0` console errors, `0` page errors, `0` external network requests, `375x812` mobile `noHorizontalOverflow: true`.
- **Known Limitations:** Deterministic rules target English-language briefs; inputs over `10,000` characters trigger a non-blocking length warning; no offline reload claim is made without a service worker.

---

## 6. Explanation of Changes from Original Round 1 Plan

| Round 1 Plan | Round 2 Actual | Rationale |
| --- | --- | --- |
| Blank editor on startup | 3 one-click worked examples (Example 2 loaded by default) + 3-column Kanban board | Instant judge & user onboarding without typing |
| Potential optional AI / Adaption Labs integration | 100% deterministic local TypeScript, zero external AI APIs | Honors strict zero-API, zero-upload local privacy |
| TypeScript + Vitest | Added **Oxlint** alongside strict TS & Vitest | Enforces zero-warning React/TS hygiene |
| Mixed team references | Aligned all UI, repo, and docs to **Team ComX** | Consistent HackTheFuture Round 2 identity |
| Full budget/revision lifecycle in Round 2 | Core conflicts in Round 2; deeper comparable budget conflicts & revision lifecycle scoped to Round 3 | Keeps Round 2 deterministic, tested, and shippable |

---

## 7. Three Major Improvements Planned for Round 3

| Improvement | Round 2 State | Round 3 Deliverable | Measurable Acceptance Criterion |
| --- | --- | --- | --- |
| 1. Transparent Score-Deduction Breakdown & N/A Audit Trail | Category weights and N/A reasons shown in `Explain Score` | Per-category deduction explanations, justified N/A audit trail, and verified state-transition consistency | 100% of score changes and N/A toggles reflected identically in UI and exports |
| 2. Deeper Conflict & Intent Intelligence | Page-count, inclusion/exclusion, and deadline conflicts + basic `superseded` | Conflicting deadlines, comparable budget conflicts, explicit requirement revision tracking, targeted conflict-resolution questions, and `H01–H06` | `H01–H06` peer-authored cases pass in Vitest with 0 false positives |
| 3. Refined Provenance Lifecycle & Synchronized Exports | `active` / `superseded` items and copyable outputs | Full `active` / `superseded` / `conflicting` lifecycle, inline resolution history, applicability controls, and synchronized live exports | All brief, checklist, and question exports update live with zero stale state |

---

## 8. Integrity & Verification Checklist

- [ ] **Incognito Check:** Open `https://briefready-comx.vercel.app/`, `https://github.com/shreyaspatankar-07/BriefReady`, and the exported PDF link in an Incognito window to confirm zero sign-in walls.
- [ ] **Pending Evaluations:** Held-out peer-authored cases (`H01–H06`) and primary user survey are **pending / not yet completed** (do not cite uncollected survey stats).
- [x] **AI-Assistance Disclosure:** Built and verified with AI-assisted coding/QA tooling under human review by Shreyas Chandrakant Patankar (**Team ComX**).
