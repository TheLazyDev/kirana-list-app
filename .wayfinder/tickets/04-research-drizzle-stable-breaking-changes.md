---
id: 04
label: wayfinder:research
title: Research drizzle-orm/drizzle-kit latest stable and breaking changes vs 1.0.0-rc.4
type: research
status: closed
blocked_by: []
---

## Question

What is the latest stable release of `drizzle-orm` and `drizzle-kit` (the project currently pins `1.0.0-rc.4` for both)? What breaking changes exist between `1.0.0-rc.4` and the latest stable that affect: (a) schema definition syntax in `src/db/`, (b) the `drizzle.config.ts` config shape, (c) the generated migrations in `src/db/migrations/migrations.js`, (d) the `expo-sqlite` driver integration? Is a migration regeneration required, or are existing migrations forward-compatible?

## Resolution

**No stable 1.0.0 exists yet.** Latest stable is `0.45.2` (May 2026); latest prerelease is `1.0.0-rc.4` (June 27, 2026) — the project is *already* on rc.4, the cutting edge. **No version bump needed for drizzle.**

**But the project's code uses the deprecated v1 relations API on top of the rc.4 runtime.** Required code changes:
1. `src/db/schema.ts` (lines 63-80): migrate from `relations()` calls to a single `defineRelations()` call (v2 API).
2. `src/db/client.ts` (line 12): pass `relations` to the drizzle instance: `drizzle(sqlite, { schema, relations })`.
3. `src/db/migrations/`: regenerate via `pnpm db:generate` — v1 uses a new folder-based structure (no `journal.json`, SQL+snapshot per migration folder).

**No changes needed:** `drizzle.config.ts` (already v1-compatible), column definitions, expo-sqlite driver integration (import path/constructor unchanged), repository query syntax.

**No new peer deps or Node requirements.**

This reshapes ticket 05: drizzle is no longer a *version bump*, it's a *code migration* (relations API v1→v2 + migration regen).

Findings: [.wayfinder/research/04-drizzle-stable-breaking-changes.md](../research/04-drizzle-stable-breaking-changes.md)
