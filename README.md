# Nexas Work

🏆 **Premiat la Olimpiada Națională de Creație și Inovație Digitală** (awarded at the Romanian National Olympiad of Digital Creation and Innovation).

AI exam-prep and language-acquisition platform. Built for InfoEducatie 2026 by Alex (solo, 18, RO).

**Live:** [nexaswork.com](https://nexaswork.com)

## What it does

- **Exam prep** across 10 exam families / 26 exam codes: Cambridge (KET, PET, FCE, CAE, CPE), IELTS Academic + General Training, TOEFL iBT, DELE (A1-C2), DELF/DALF (A1-C2), Goethe-Zertifikat (A1-C2). All four skills plus Use of English: AI-generated exercises, instant serving from a judge-vetted item bank, AI writing/speaking grading against each exam's official rubric, mocks, diagnostics, mistake drilling, committed study plans.
- **Teaching Mode** (Learn): leveled news feed on any topic, tap-to-gloss reading, a Personal Language Graph with spaced repetition, live AI speaking conversations with recasts, grammar theory notebooks (EN/FR/DE).
- **Classrooms**: multi-tenant teacher/student classes with assignments, auto-graded gradebook, printable tests.
- UI in EN/RO/ES/FR; teaches EN/ES/FR/DE. Installable PWA, mobile-native.

## Stack

Next.js 15 (App Router) + React 19 + TypeScript + Tailwind. Supabase (auth, Postgres with RLS, Storage). All AI calls route through OpenRouter; generated text uses `google/gemini-3.5-flash-lite:nitro` by default. Speech uses locale-aware OpenRouter models with Azure as the final configured fallback. Deployed on Vercel.

## Commands

```bash
npm run dev        # dev server
npm run build      # production build (includes type-check)
npm run lint       # ESLint
npx tsc --noEmit   # standalone type-check
npm test           # deterministic Vitest suite
npm run test:e2e   # Chromium, Firefox, and mobile WebKit
npm run i18n:check # catalog key parity (en/ro/es/fr)
npm run jury:check # complete local jury verification chain
```

Playwright also checks WCAG AA, keyboard navigation, touch targets, zoom, responsive overflow, browser errors, and production security headers.

## Setup

1. `npm install`
2. Create `.env.local` with Supabase, OpenRouter, and Azure Speech keys (see `src/lib/env.ts` for what is required; secrets are never committed).
3. Apply `supabase/migrations/` in order against your Supabase project.
4. `npm run dev`

## Docs

Start at [docs/README.md](docs/README.md) for the docs index. Architecture and ADRs: [docs/architecture.md](docs/architecture.md). Project working rules live in [.claude/CLAUDE.md](.claude/CLAUDE.md).

## Branches

`master` is production (auto-deploys to nexaswork.com). Work happens on `codex/*` or `feat/*` branches with isolated Vercel preview deployments.
