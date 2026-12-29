# BriefReady — Zero-Assumption Project Readiness Workspace

> *"Don't just generate a project brief. Know whether your project is ready to begin."*

**Team ComX — HackTheFuture Round 2**

- **Live Demo (zero sign-in required):** https://briefready-comx.vercel.app/
- **Public Repository:** https://github.com/shreyaspatankar-07/BriefReady

---

## Overview

Clients rarely send complete, unambiguous project briefs. Agencies and freelancers often discover missing deadlines, vague scope ("modern", "ASAP"), or contradictory requirements *after* kickoff.

**BriefReady** is a 100% local, deterministic pre-kickoff Kanban review workspace. Paste any client message and BriefReady audits it in the browser—without a backend, external AI APIs, analytics, or login—to organize items into a **Missing / Unclear / Confirmed** 3-column Kanban board (with an isolated **Explicit Exclusions** box) and compute a transparent **Readiness Score** before work begins.

---

## Commands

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

- **4-Phase Deterministic Local Pipeline (`src/engine/`):** Pure TypeScript ingestion, extraction, contradiction/lifecycle audit, weighted readiness scoring, and output generation.
- **3-Column Kanban Review Board + Isolated Explicit Exclusions:** Organizes items into **Missing**, **Unclear** (with lifted priority blocker cards), and **Confirmed**, plus a separate **Explicit Exclusions** box (never folded into confirmed deliverables).
- **Default `<mark>` UTF-16 Quote Highlighting + Legend:** Renders all valid `EvidenceQuote` spans (`originalText.slice(startIndex, endIndex) === quote`) by default in `Highlight` mode with a color-swatch legend (`Confirmed`, `Unclear`, `Conflict`, `Exclusion`) and click-to-jump quote chips.
- **Weighted 9-Category Readiness Score + Critical Blocker Override:** Scores 9 decision categories summing to 100, enforces critical blocker overrides (`BLOCKED`), and provides an **Explain Score** modal with **N/A** guardrails (`project_objective` and `deliverable_type` cannot be marked N/A; optional categories require a written reason).
- **Conflict & Revision Detection:** Flags page-count mismatches, inclusion/exclusion contradictions, and deadline conflicts with dual validated quotes, plus requirement revision (`superseded`) detection.
- **4 Project-Type Rubrics + General Fallback:** Supports `website`, `ecommerce`, `mobile`, `branding`, and `general` with manual project-type switching.
- **Inline Editing, User Notes & Sign-Off Invalidation:** Edit extracted items, mark blockers resolved, or add `user_added` notes (`evidence: []`—no fabricated quotes) with live score recalculation; material edits automatically reset **Human Sign-off** with a visible notice.
- **Structured Outputs & Copy Fallback:** Generates an **Editable Brief**, **Confirmed Deliverables & Agreed Facts / Unresolved Decisions** checklists, and **Prioritised Client Questions** with one-click copy and a manual-copy fallback modal.
- **3 One-Click Examples in Collapsible Sidebar:** Includes `Example 1: Vague`, `Example 2: Portfolio` (loaded on startup), and `Example 3: Contradictions` in a collapsible dark-slate sidebar (`w-64` / `w-16` on desktop, slide-over drawer on mobile).
- **Opt-In Local Persistence & Clear Session:** `localStorage` draft saving (`briefready_draft_v1`, `briefready_persist_opt_in_v1`) is **OFF by default** with a plain-language unencrypted-storage warning; `Clear Session` wipes in-memory state and removes any saved draft.

---

## Tech Stack & Privacy

- **Stack:** React 19, Vite 8, TypeScript (`"strict": true`), Tailwind CSS v4 (`@tailwindcss/vite`), Vitest, Oxlint, deployed as a static site on Vercel.
- **Security & CSP (`vercel.json`):** Enforces `default-src 'self'`, `script-src 'self'`, `connect-src 'self'`, `object-src 'none'`, `frame-ancestors 'none'`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, and `Referrer-Policy: no-referrer`.
- **Privacy Boundaries:** Zero backend, zero external AI APIs, zero analytics/telemetry, and zero accounts. All analysis runs locally in the browser after load (no offline reload claim is made without a service worker).
- **Input Boundaries:** Deterministic rules target English-language briefs; inputs over `10,000` characters trigger a non-blocking length warning while preserving UTF-16 offsets for Unicode and emoji.

---

## Verified Automated Tests & E2E Summary

- **Vitest (`npm run test:run`):** **3 test files passed, 71 tests passed**
  - `src/engine/__tests__/evidence.test.ts`: **21 passed**
  - `src/engine/__tests__/benchmark.test.ts`: **43 passed** (`C01–C18`)
  - `src/engine/__tests__/integration.test.ts`: **7 passed**
- **Full Prototype Playwright E2E (`http://localhost:5173/`, `2026-12-29T16:36:03.598Z`, `docs/QA_TEST_REPORT.md`):** **11 / 11 flows passed**, `0` console errors, `0` page errors, `0` external network requests, `375x812` mobile `noHorizontalOverflow: true`.
- *Pending:* Held-out peer-authored evaluation cases (`H01–H06`) and primary user survey are pending / not yet completed.

---

## Changes from the Round 1 Plan

- **One-Click Preset Examples & Kanban Board Layout:** Added 3 worked examples (defaulting to Example 2) and a 3-column Kanban board for instant judge and user onboarding without typing.
- **Zero-API Local Privacy:** Excluded all external AI APIs (including Adaption Labs) to honor strict zero-API, zero-upload local privacy.
- **Tooling & Team Alignment:** Added **Oxlint** alongside strict TypeScript and Vitest, and aligned all UI, repo, and documentation identifiers to **Team ComX**.
- **Scoped Deeper Intelligence to Round 3:** Deferred deeper comparable budget conflict resolution and full requirement revision lifecycle tracking to Round 3.

---

## Three Major Improvements Planned for Round 3

1. **Transparent Score-Deduction Breakdown & N/A Audit Trail:** Surface per-category deduction explanations, a justified N/A audit trail, and verified state-transition consistency across all UI and export views.
2. **Deeper Conflict & Intent Intelligence:** Expand deterministic detection for conflicting deadlines, comparable budget conflicts, explicit requirement revision tracking, targeted conflict-resolution questions, and an expanded regression suite (`H01–H06`).
3. **Refined Provenance Lifecycle & Synchronized Exports:** Track item provenance (`active` / `superseded` / `conflicting`), inline resolution history, applicability controls, and synchronized live updates across all brief, checklist, and question exports.
