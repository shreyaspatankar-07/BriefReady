# BriefReady — Zero-Assumption Project Readiness Workspace

> *"Don't just generate a project brief. Know whether your project is ready to begin."*

**Team ComX — HackTheFuture Round 2**

- **Live Demo (zero sign-in required):** https://briefready-livid-iota.vercel.app
- **GitHub Repository:** https://github.com/shreyaspatankar-07/BriefReady

---

## Overview

Clients rarely send complete, unambiguous project briefs. Agencies and freelancers often discover missing deadlines, vague scope ("modern", "ASAP"), or contradictory requirements *after* kickoff.

**BriefReady** is a 100% local, deterministic pre-kickoff readiness workspace. Paste any client message and BriefReady audits it in the browser—without a backend, external AI APIs, analytics, or login—to separate what is **confirmed** from what is **unclear**, **missing**, **excluded**, or **conflicting**, and computes a transparent **Readiness Score** before work begins.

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
- **Four-Way Classification + Explicit Exclusions:** Separates items into `confirmed`, `unclear`, `missing`, and **Explicit Exclusions** (never folded into confirmed deliverables).
- **UTF-16 Quote Highlighting:** Every extracted claim carries a validated UTF-16 `EvidenceQuote` (`originalText.slice(startIndex, endIndex) === quote`) with interactive `Edit` / `Highlight` source view and click-to-jump quote chips.
- **Weighted 9-Category Readiness Score + Critical Blocker Override:** Scores 9 decision categories summing to 100, enforces critical blocker overrides (`BLOCKED`), and provides an **Explain Score** modal with **N/A** applicability guardrails (`project_objective` and `deliverable_type` cannot be marked N/A; optional categories require a written reason).
- **Conflict & Revision Detection:** Flags page-count mismatches, inclusion/exclusion contradictions, and deadline conflicts with dual validated quotes, plus requirement revision (`superseded`) detection.
- **4 Project-Type Rubrics + General Fallback:** Supports `website`, `ecommerce`, `mobile_app`, `branding`, and `general` with manual project-type switching.
- **Inline Editing, User Notes & Sign-Off Invalidation:** Edit extracted items, mark blockers resolved, or add `user_added` notes (with `evidence: []`—no fabricated quotes) with live score recalculation; material edits automatically reset **Human Sign-off** with a visible notice.
- **Structured Outputs & Copy Fallback:** Generates an **Editable Brief**, **Confirmed Deliverables & Agreed Facts / Unresolved Decisions** checklists, and **Prioritised Client Questions** with one-click copy and a manual-copy fallback modal.
- **One-Click Worked Examples:** Includes 3 preset examples (`Example 1: Vague`, `Example 2: Portfolio`, `Example 3: Contradictions`), loading Example 2 on startup for immediate exploration.
- **Opt-In Local Persistence & Clear Session:** `localStorage` draft saving (`briefready_draft_v1`, `briefready_persist_opt_in_v1`) is **OFF by default** with a plain-language unencrypted-storage warning; `Clear Session` wipes in-memory state and removes any saved draft.

---

## Tech Stack & Privacy

- **Stack:** React 19, Vite 8, TypeScript (`"strict": true`), Tailwind CSS v4 (`@tailwindcss/vite`), Vitest, Oxlint, deployed as a static site on Vercel.
- **Security & CSP (`vercel.json`):** Enforces `default-src 'self'`, `script-src 'self'`, `connect-src 'self'`, `object-src 'none'`, `frame-ancestors 'none'`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, and `Referrer-Policy: no-referrer`.
- **Privacy Boundaries:** Zero backend, zero external AI APIs, zero analytics/telemetry, and zero accounts. Once loaded, all analysis runs locally in the browser (no offline reload claim is made without a service worker).
- **Input Boundaries:** Deterministic rules target English-language briefs; inputs over `10,000` characters trigger a non-blocking length warning while preserving UTF-16 offsets for Unicode and emoji.

---

## Verified Test Summary (`npm run test:run`)

- **`src/engine/__tests__/evidence.test.ts`**: **21 tests passed** (UTF-16 offset validation, bounds, Unicode/emoji).
- **`src/engine/__tests__/benchmark.test.ts`**: **43 tests passed** (`C01–C18` benchmark cases, conflicts, exclusions, scoring).
- **`src/engine/__tests__/integration.test.ts`**: **7 tests passed** (Unicode/emoji offsets, `>10,000`-char warning, sign-off invalidation, `user_added` note preservation, N/A guardrails, `applyClearSession`, static security scan).
- **Total:** **3 test files passed, 71 tests passed**.
- *Pending:* Held-out peer-authored evaluation cases (`H01–H06`) and primary user survey are pending / not yet completed.

---

## Explanation of Changes from Round 1 Plan

- **One-Click Preset Examples:** Added 3 worked examples (defaulting to Example 2) so judges and users can explore the workspace immediately without typing.
- **Zero-API Local Privacy:** Kept all external AI APIs (including Adaption Labs) out of the runtime so client briefs never leave the browser.
- **Tooling & Team Alignment:** Added **Oxlint** alongside strict TypeScript and Vitest, and aligned all UI/doc identifiers to **Team ComX**.
- **Scoped Deeper Intelligence to Round 3:** Deferred deeper comparable budget conflicts and full requirement revision lifecycle tracking to Round 3.

---

## Three Major Improvements Planned for Round 3

1. **Transparent Score-Deduction Breakdown & N/A Audit Trail:** Surface per-category deduction explanations, a justified N/A audit trail, and verified state-transition consistency across all UI and export views.
2. **Deeper Conflict & Intent Intelligence:** Expand deterministic detection for conflicting deadlines, comparable budget conflicts, explicit requirement revision tracking, targeted conflict-resolution questions, and an expanded regression suite (`H01–H06`).
3. **Refined Provenance Lifecycle & Synchronized Exports:** Track item provenance (`active` / `superseded` / `conflicting`), inline resolution history, applicability controls, and synchronized live updates across all brief, checklist, and question exports.
