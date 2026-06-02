# Repository Guidelines

> Agent-facing contributor guide for **utotele**. Read this before making changes; it defines structure, commands, conventions, and security boundaries so automated agents (Codex) and humans can contribute safely.

## Project Structure & Module Organization
- `src/app/` — Next.js App Router pages and API routes (`api/auth`, `api/telegram`, `api/translate`).
- `src/lib/` — shared logic with colocated specs in `__tests__/`:
  - `youtube.ts` (transcript + metadata), `gemini.ts` (model client), `telegram.ts` (MTProto login/send), `translate-helpers.ts` (prompt building / chunking), `auth.ts` (NextAuth), `prisma.ts` (DB client).
- `src/components/` — React providers/components.
- `prisma/` — `schema.prisma` and versioned `migrations/`, backed by local SQLite `dev.db`. The generated client lands in `src/generated/prisma/` and is regenerated locally — do not commit it.

## Build, Test, and Development Commands
- `npm install` — sync dependencies first.
- `npm run dev` — Next dev server on port 3000 (Turbopack hot reload).
- `npm run build` — production bundle; surfaces type and blocking lint errors.
- `npm run lint` — Next/TypeScript ESLint rules (add `-- --fix` before submitting).
- `npm run test` — Vitest across `src/**/*.test.ts`.
- `npx prisma migrate dev` — apply pending migrations and regenerate the client.

## Coding Style & Naming Conventions
- TypeScript, 2-space indentation, single quotes — match existing files.
- Components in PascalCase (`HomePage`); modules/utilities in kebab-case (`translate-helpers.ts`).
- Keep shared logic in `src/lib` pure and side-effect free; isolate I/O in thin adapters.

## Testing Guidelines
- Place specs adjacent to code as `*.test.ts` (e.g. `src/lib/__tests__/youtube.test.ts`).
- Use Vitest globals (`describe`, `it`, `expect`); **mock external APIs** — never hit live Telegram or Gemini endpoints in tests.
- Run `npm run test` before every PR; add `-- --coverage` when touching translation logic.

## Commit & Pull Request Guidelines
- Conventional Commits (`feat(translate): add summary mode`); subject ≤ 72 chars.
- PRs need a short summary, testing notes (commands run), and screenshots/logs for UI changes.
- Reference related issues with `Closes #123`.

## Security & Environment (read before touching auth/telegram/translate)
- Copy `.env.example` → `.env` and populate OAuth, Gemini, and Telegram secrets. **Never commit `.env`, `prisma/dev.db`, or the generated Prisma client.**
- **Sensitive data:** Telegram session strings (`TelegramSession.sessionString`) and OAuth tokens (`Account`) are account-takeover-grade secrets, and phone numbers are PII. Never log raw secrets; never return them in API responses.
- **Untrusted input:** YouTube transcripts are untrusted and flow into LLM prompts — validate/scope before use and treat as potential prompt-injection vectors.
- Validate all request bodies with Zod and enforce the session guard on every authenticated route.
