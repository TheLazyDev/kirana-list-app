---
id: 11
label: wayfinder:grilling
title: Drizzle: resolve version policy (rc vs stable) and v2 relations migration scope
type: grilling
status: resolved
blocked_by: [09]
---

## Question

The project pins `drizzle-orm`/`drizzle-kit` at `1.0.0-rc.4` — a prerelease, which violates this map's "stable only, no betas" policy. Two decisions to resolve live with the human:

**1. Version policy.** Per ticket 09's fresh findings, decide one of:
- (a) Pin to the latest *stable* (0.45.2 or whatever 09 confirms) — policy-compliant, but rolls back from rc.4's features.
- (b) Accept rc.4 (or a newer rc) as a documented exception to "no betas" — stays cutting-edge, policy deviation recorded.
- (c) Wait for a 1.0 stable to ship before touching drizzle — defers the v2 migration.

**2. v2 migration scope.** Regardless of version, the code uses the deprecated v1 `relations()` API. Decide scope:
- (a) Minimal: only `relations()` → `defineRelations()` in `schema.ts` (lines 63-80) + pass `relations` to the drizzle call in `client.ts` (line 12) + regenerate migrations (`pnpm db:generate`, new v1 folder structure). Nothing else.
- (b) Broader: also adopt any other v2 idioms 09 surfaces (RQBv2 array-mode query syntax at `db.query.*` call sites, object-shaped `where`/`orderBy`) while in the data layer.
- (c) Minimal + opt into the new async expo-sqlite driver (`drizzle-orm/expo-sqlite/async`, PR #5533) — non-blocking UI-thread / react-native-web support. NEW since Jul 25; optional, sync driver still works.

On-device data is throwaway (wipe OK) — no data-preservation concern. The resolution records both decisions and becomes the Drizzle section of the spec.

## Resolution

**Resolved 2026-08-06.** Three decisions, all confirmed by the human.

### 1. Version policy — ACCEPT rc.4 as a documented "no-betas" exception

Stay on `drizzle-orm`/`drizzle-kit` `1.0.0-rc.4`. This is the newest release that exists (no 1.0 stable has shipped; issue #5660 open with no ETA). Pinning to the latest stable 0.45.2/0.31.10 is rejected — it is a *regression*: 0.x lacks the finalized sqlite RQBv2 + v3 migration folders the code already depends on, so the `defineRelations()` code would not compile against 0.45.2. Waiting for 1.0 stable is moot — the migration is already done, so there is nothing to wait *for*. The map's "no betas" policy is recorded as violated-with-cause: the stable line does not support the v2 API the project uses, and the rc is the only forward path. **Follow-up:** re-check Drizzle currency when 1.0 stable ships; rc.4 → 1.0.0 is expected to be a small delta, and the policy exception should be closed out at that point.

### 2. v2 migration scope — ALREADY COMPLETE; async driver DEFERRED

The ticket was written against an older code state. Investigation on 2026-08-06 found the v2 migration is **already done in the code**:

- `src/db/schema.ts` uses `defineRelations()` with `from`/`to` syntax (not the deprecated v1 `relations()`).
- `src/db/client.ts` passes `{ relations }` to `drizzle()`.
- Migrations regenerated into v3 folder structure (`src/db/migrations/20260718172334_slippery_jetstream/` with `migration.sql` + `snapshot.json`).
- Repository call sites (`order.repository.ts`, `vendor.repository.ts`) use RQBv2 object syntax (`where: { id }`, `orderBy: { createdAt: 'desc' }`, `with: { items: true }`).
- `npx tsc --noEmit` shows **zero Drizzle-related errors** (errors present are all Unistyles/FlashList/Reanimated — other stages' concerns).

Options (a) "minimal" and (b) "broader RQBv2 idioms" are both already satisfied — no remaining code work to scope.

Option (c) "adopt the async expo-sqlite driver" is **not adoptable today.** Ticket 09's research claimed PR #5533 shipped `drizzle-orm/expo-sqlite/async` as a feature of rc.4 — this is **incorrect.** PR #5533 is an **open, unmerged community PR** (opened 2026-03-26 by `maxencehenneron`, not core team; review comments flag it as "not actual async" with unfinished parts). The installed `drizzle-orm@1.0.0-rc.4` has no `expo-sqlite/async/` subdirectory — only the sync driver. The async driver does not exist in any released version. **Deferred** until the PR merges and ships in a release. See the correction note on ticket 09.

### 3. Spec deliverable shape

The Drizzle section of the spec records the migration as **verified complete** with the evidence above, so the executor does not re-investigate or re-scope it. The spec's instruction for the Drizzle stage is: **no code changes — verify the existing migration holds (tsc clean + app boots) and move on.** The spec also carries:
- A follow-up item to re-check Drizzle currency when 1.0 stable ships (close out the rc.4 policy exception).
- A correction note that ticket 09's "async driver shipped" claim was wrong (PR #5533 is unmerged).

### Spec section (Drizzle) — for handoff

> **Stage 2: Drizzle — no changes required.**
> - Version: `drizzle-orm`/`drizzle-kit` remain at `1.0.0-rc.4` (documented "no-betas" exception; no 1.0 stable exists, and 0.x stable cannot support the v2 API in use).
> - v2 `relations` migration: **already complete** — `defineRelations()` in `schema.ts`, `{ relations }` in `client.ts`, v3 migration folder, RQBv2 query syntax in repositories. Verified via `tsc --noEmit` (zero Drizzle errors) on 2026-08-06.
> - Async expo-sqlite driver: **not adopted** (PR #5533 unmerged; not available in any release).
> - Executor action: confirm `tsc --noEmit` clean + app boots with existing flows. No Drizzle code or dependency changes.
> - Follow-up (out of this spec's execution): re-check Drizzle currency when 1.0 stable ships.
