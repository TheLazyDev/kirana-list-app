---
id: 09
label: wayfinder:research
title: Confirm drizzle-orm/drizzle-kit latest stable (Aug 2026) and v2 breaking changes
type: research
status: closed
blocked_by: []
---

## Question

As of 2026-08-06 (ticket 04's research was 2026-07-25), confirm:

1. Has `drizzle-orm`/`drizzle-kit` 1.0 *stable* shipped since rc.4 (Jun 27, 2026)? What is the latest stable and latest prerelease now?
2. Re-confirm the v2 breaking changes vs the project's rc.4 + v1 `relations` code: `relations()` → `defineRelations()`, migration folder structure (`pnpm db:generate`), `drizzle.config.ts` shape, expo-sqlite driver integration, repository query syntax — anything new since 04's findings?

Use Context7 (`npx ctx7@latest`) for Drizzle docs and web/npm for version history. Write findings to `.wayfinder/research/09-drizzle-currency.md`.

## Resolution

**No 1.0 stable has shipped** (as of 2026-08-06). Latest stable is `drizzle-orm@0.45.2` / `drizzle-kit@0.31.10` (Mar 2026); latest prerelease is `1.0.0-rc.4` (Jun 27 2026) — the project is already on rc.4, the newest available release. GitHub issue #5660 (v1.0 ETA) is still open with no date; a Jul 23 in-CLI nudge steers 0.x users to the `rc` tag. Nothing to upgrade to.

**v2 breaking changes — all Jul 25 findings re-confirmed, plus one new item:**
- `relations()` → `defineRelations()`: confirmed; rc.4 finalized RQBv1 removal for **sqlite** (this project's dialect). `fields`/`references`→`from`/`to`, `relationName`→`alias`, `where`/`orderBy` now objects. Relations passed to `drizzle()` as `{ relations }`.
- Migration folder structure (v3): no `journal.json`, per-migration folders, `drizzle-kit drop` removed, new `name`/`applied_at` migration-table columns. `pnpm db:generate` regenerates.
- `drizzle.config.ts`: already v1-compatible; new top-level `await` support added.
- expo-sqlite driver: sync driver (`drizzle-orm/expo-sqlite`) unchanged. **NEW since Jul 25**: an optional async driver at `drizzle-orm/expo-sqlite/async` (PR #5533) using expo-sqlite async APIs — optional, project can stay sync.
- Query syntax: RQBv2 array mode (sqlite switched in rc.4); `db.query.*` with object-shaped `with`/`where`/`orderBy`.

**Recommendation for ticket 11:** ACCEPT RC (stay on rc.4). Pinning to 0.x stable would regress (lose finalized sqlite RQBv2); waiting for 1.0 stable has no ETA. The remaining work is code migration, not version bumps. This is a documented exception to the map's "no betas" policy — the exception is the decision ticket 11 puts to the human.

Findings: [.wayfinder/research/09-drizzle-currency.md](../research/09-drizzle-currency.md)
