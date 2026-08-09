# AGENTS.md

Guidance for AI agents (Codex, Claude Code subagents, etc.) working in this repository.

## Before you start

Read `CLAUDE.md` first — it covers commands, architecture, and domain concepts.

## Where things live

| What you want | Where to look |
|---|---|
| Screen UI | `src/app/(tabs)/` and `src/app/(modals)/` |
| DB mutations | `src/db/repositories/` — always go through the repository, never raw Drizzle in screens |
| DB schema + inferred types | `src/db/schema.ts` |
| DB client (single instance) | `src/db/client.ts` |
| Zustand settings store | `src/store/index.ts` |
| Theme + design tokens | `src/theme/unistyles.ts` (Unistyles setup), `src/theme/tokens.ts` (raw values) |
| Shared UI primitives | `src/components/ui/` |
| WhatsApp formatter, date helpers | `src/utils/index.ts` |
| Type interfaces (non-schema) | `src/types/index.ts` |

## Rules

1. **Types**: use schema-inferred types (`Vendor`, `Order`, `Item`, `OrderWithItems` from `@/db/schema`) everywhere. Do not duplicate these as manual interfaces.
2. **No @react-navigation imports**: Expo Router SDK 56+ has its own primitives. Any import from `@react-navigation/*` is wrong.
3. **DB writes go through repositories**: extend `orderRepository` or `vendorRepository` rather than calling `db.insert/update/delete` directly from a screen.
4. **Migrations**: after any schema change, note that `pnpm db:generate` must be run and the output imported into `src/db/migrations/migrations.js`. Flag this in your response rather than attempting to regenerate automatically.
5. **Styles**: use `StyleSheet.create((theme) => ...)` from `react-native-unistyles`. Do not use React Native's `StyleSheet.create` directly in new components. Import raw token values from `src/theme/tokens.ts` for non-style contexts.
6. **MMKV / Zustand**: only app-level settings belong in Zustand. Orders, vendors, and items live in SQLite.


## Git commits rules

1. **Commit messages**: use imperative mood, max 50 chars
2. **Scope**: include the main changed file or folder in parentheses, e.g., `(src/db/schema.ts)`.
3. **Body**: if the change is non-trivial, add a blank line then a short body explaining *why* (not just *what*). Keep the body simple to the point for example `(fix: vendor list not loading - added missing vendorId filter)`.
4. Add emojis to the commit message for better readability, e.g., `(fix: vendor list not loading - added missing vendorId filter 🐛)`.
5. **Typescript**: run `npx tsc --noEmit` before committing to ensure no type errors. This is only applied when the commit is related to typescript code.



## Code writing rules

1. Always use the existing code patterns and conventions
2. Verify the code and apis usage before implementing using context7 and web search if context7 does not provide enough information or is unclear.
3. For web search, use the most relevant and up-to-date information. Get the current date and time to ensure the information is up-to-date.
4. Always follow latest coding standards and best practices.
5. Consider ponytail skills where it can help improve code quality and maintainability.

## Verification

After code changes: `npx tsc --noEmit`. There is no test suite.
