# AGENTS.md — BriefReady

**BriefReady — Zero-Assumption Project Readiness Workspace** (HackTheFuture Round 2, team ComX)

This file holds the non-negotiable rules for every human or AI agent that touches this
repository. If a request conflicts with anything below, stop and ask the maintainer
instead of relaxing a rule.

---

## 1. Stack (do not swap)

| Concern     | Choice                                                                 |
| ----------- | ---------------------------------------------------------------------- |
| UI          | React + Vite + TypeScript (`"strict": true`)                           |
| Styling     | Tailwind CSS v4 through `@tailwindcss/vite` (CSS-first configuration)  |
| Tests       | Vitest                                                                 |
| Lint        | Oxlint                                                                 |

- `vite.config.ts` must register both `@vitejs/plugin-react` and `@tailwindcss/vite`.
- Tailwind is configured only in CSS: `src/index.css` starts with `@import "tailwindcss";`.
- **No** `tailwind.config.js`, **no** PostCSS config, **no** Tailwind v3 syntax
  (`@tailwind base;`, `@tailwind components;`, `@tailwind utilities;`), **no**
  `autoprefixer` / `postcss` pipeline.
- The existing `lint` script (`oxlint`) in `package.json` stays as-is. Do not replace
  Oxlint with ESLint, Prettier, Biome, etc.

### Scripts

| Command             | Purpose                          |
| ------------------- | -------------------------------- |
| `npm run dev`       | Local dev server                 |
| `npm run build`     | `tsc -b && vite build`           |
| `npm run preview`   | Preview production build         |
| `npm run lint`      | Oxlint                           |
| `npm run typecheck` | `tsc --noEmit`                   |
| `npm test`          | Vitest (watch mode)              |
| `npm run test:run`  | Vitest (single run, CI)          |

## 2. Hard product boundaries

- **NO backend.** No server, no API routes, no serverless functions, no database, no
  queue, no file uploads to a server.
- **NO external AI APIs.** No LLM calls, no embeddings, no third-party inference
  endpoints, no "optional" fallback to a remote model.
- **NO analytics.** No telemetry, no tracking pixels, no session recording, no
  error-reporting SDKs, no third-party scripts or fonts loaded from a CDN.
- **NO accounts.** No sign-up, no login screen, no auth, no OAuth, no user profiles.
- The app is a static site. After the page loads it must work with the network cut:
  everything runs locally in the browser.

## 3. Analysis engine

- All analysis is **100% local, deterministic, pure-function TypeScript** running in
  the browser, under `src/engine/`.
- Engine code is pure: no React, no DOM, no `window`, no `localStorage`, no network,
  no I/O. Same input produces the same output, byte for byte.
- No `Math.random()`, `Date.now()`, or locale-dependent comparison inside the engine.
  If a timestamp or id seed is needed, the caller passes it in; ids are derived
  deterministically from content and position.
- Engine unit tests live in `src/engine/__tests__/` and are written with Vitest.
- Static rule tables and reference data live in `src/data/`; shared domain types live
  in `src/types/`. UI components live in `src/components/` and contain no analysis
  logic.

## 4. Rendering safety

- **Never** use `dangerouslySetInnerHTML`. Never use `innerHTML`, `outerHTML`,
  `insertAdjacentHTML`, `document.write`, `eval`, or `new Function`.
- Every piece of pasted client text is rendered strictly as **inert plain text**
  (React text children, `<textarea>`, or text content) — never parsed into HTML, and
  never treated as trusted markup.
- URLs coming from pasted text are never turned into clickable links automatically.

## 5. Evidence quotes

- Every `EvidenceQuote` points into the original pasted text with JavaScript
  **UTF-16 code unit indices**: `startIndex` (inclusive) and `endIndex` (exclusive),
  such that:

  ```ts
  originalText.slice(quote.startIndex, quote.endIndex) === quote.quote
  ```

- This invariant is mandatory for every quote the engine emits. The engine must
  validate each quote against the original text before returning it (and the
  validation helper must be unit-tested).
- **Never fabricate quotes** for user-added notes, for missing decisions, or for
  anything that is not literally present in the original text. If there is no
  verbatim span, there is no `EvidenceQuote`: report the item as `unclear` or
  `missing` and keep the user's own note clearly labelled as user-added.
- Offsets are JS string indices (UTF-16 code units) — not code points, not grapheme
  clusters, not line/column numbers. Never mutate or re-normalise the original text
  after offsets are computed; if text changes, offsets are recomputed from the new
  text.

## 6. Storage, drafts and privacy

- **In-memory state by default.** A session lives in React state only and disappears
  on reload.
- Optional `localStorage` draft persistence is controlled by an explicit toggle that
  is **OFF by default**.
- The toggle must sit next to a plain-language warning that **browser storage is not
  encrypted** and that anyone with access to this browser or device can read a saved
  draft. Only save when the user has opted in.
- Nothing is ever sent off the device. Do not log pasted client text to the console.
- **`Clear Session`** clears the active in-memory workspace **and** removes any saved
  draft from `localStorage`, so no client text remains behind.

## 7. Domain vocabulary

- The primary statuses are exactly: **`confirmed`**, **`unclear`**, **`missing`**
  (lowercase string values, used verbatim in types, storage and UI). Do not rename,
  merge, or introduce a fourth primary status.
- **Explicit exclusions** (what the brief says is out of scope / not included) are
  stored, analysed and displayed **separately** from confirmed deliverables and are
  never folded into the confirmed list.

## 8. Language boundary

- Deterministic rules are **English-language only**. Do not claim or imply support
  for other languages in rules, heuristics or copy.
- User text of any language, including emoji and non-BMP characters, must be preserved
  and displayed without corruption, and all offsets stay UTF-16 safe.

## 9. Verification (required before finishing any change)

```bash
npm run typecheck
npm run lint
npm run test:run
npm run build
```

All four must pass. Report the exact output (or the exact failure) — never claim a
change is verified without a passing run.
