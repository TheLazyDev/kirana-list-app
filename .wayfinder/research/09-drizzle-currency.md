# Wayfinder Research 09 — Drizzle ORM/Kit Currency (as of 2026-08-06)

> Prior research baseline: 2026-07-25. This re-confirms and updates those findings.

---

## 1. Latest stable + latest prerelease (with date evidence)

### drizzle-orm

| Channel | Version | Date | Evidence |
|---|---|---|---|
| **Latest stable** (`latest` dist-tag) | **0.45.2** | 2026-03-27 | npm registry dist-tags `"latest":"0.45.2"`; npmjs.com shows "0.45.2 • Published 4 months ago" (relative to Aug 6 2026 = ~Mar 27); GitHub release tag `0.45.2` published `2026-03-27T17:06:36Z` |
| **Latest prerelease** (`rc` dist-tag) | **1.0.0-rc.4** | 2026-06-27 | GitHub release `v1.0.0-rc.4` published `2026-06-27T16:10:26Z`, marked `Pre-release: yes`; npm registry lists `1.0.0-rc.4` as newest rc; newreleases.io "latest release: 1.0.0-rc.4-de6c356" |

No version newer than `1.0.0-rc.4` exists on npm or GitHub releases as of the search date. The GitHub releases page top entry is `v1.0.0-rc.4`.

### drizzle-kit

| Channel | Version | Date | Evidence |
|---|---|---|---|
| **Latest stable** (`latest` dist-tag) | **0.31.10** | 2026-03-17 | npm registry dist-tags `"latest":"0.31.10"`; npmx version history "v0.31.10 Mar 17, 2026"; npmjs.com shows "0.31.10 • Published 4 months ago" |
| **Latest prerelease** (`rc` dist-tag) | **1.0.0-rc.4** | 2026-06-27 | GitHub release `v1.0.0-rc.4` (same tag as drizzle-orm, monorepo); Xeol "Latest version published 23 days ago" = Jun 27 2026; npmx lists `v1.0.0-rc.4 Jun 27, 2026` |

drizzle-kit and drizzle-orm are versioned in lockstep in the `drizzle-team/drizzle-orm` monorepo — both ship `1.0.0-rc.4` on the same day.

---

## 2. Has 1.0 stable shipped? (yes/no + version + date)

**NO.** Drizzle ORM/Kit 1.0.0 stable has **not** shipped as of 2026-08-06.

- The `latest` npm dist-tag for both packages still points to the 0.x line (`drizzle-orm@0.45.2`, `drizzle-kit@0.31.10`).
- The newest tagged release on GitHub is `v1.0.0-rc.4` (2026-06-27), explicitly marked `Pre-release: yes`.
- GitHub issue #5660 "[QUESTION] when will we have v1.0.0?" is **still open** (last updated 2026-05-20), with no core-team ETA. Community notes mention missing down-migrations as a blocker.
- A commit on 2026-07-23 (`f9fc5bf` "Add drizzle-kit announcement manifest") added an in-CLI nudge that redirects 0.x installs toward the `rc` tag — this signals the team is still steering users to rc, not announcing 1.0 stable.

**Conclusion:** The project is already on the newest available release (`1.0.0-rc.4`). There is nothing newer to upgrade to. This is unchanged from the Jul 25 findings.

---

## 3. v2 breaking changes re-confirmed (vs. project's rc.4 + v1 relations code)

### 3a. `relations()` -> `defineRelations()` (RQBv1 -> RQBv2)

**Re-confirmed.** RQBv1 (`relations()` per-table + `._query`) is fully removed in the 1.0 line:
- rc.1 (Apr 30): removed RQBv1 `._query` from **postgres**.
- rc.3 (May 18): removed RQBv1 from **mysql**.
- rc.4 (Jun 27): **removed RQBv1 from `sqlite`**, removed RQBv1 `TSchema`/`TFullSchema` generics from sqlite entities.

Since the project uses expo-sqlite (SQLite dialect), rc.4 is the release that finalized the RQBv1 removal for this project's dialect. The migration target is `defineRelations()`:

```ts
import { defineRelations } from "drizzle-orm";
import * as schema from "./schema";

export const relations = defineRelations(schema, (r) => ({
  users: {
    posts: r.many.posts(),
    profile: r.one.profiles(),
  },
  posts: {
    author: r.one.users({ from: r.posts.authorId, to: r.users.id }),
  },
}));
```

Key API deltas from v1 `relations()`:
- One central `defineRelations(schema, callback)` instead of per-table `relations()` objects passed to `drizzle()`.
- `fields`/`references` -> **`from`/`to`** (both accept single value or array).
- `relationName` -> **`alias`**.
- `where` and `orderBy` are now **objects** (not bare column refs).
- `many` can now be defined without a matching `one`.
- `defineRelationsPart()` helper for splitting relations across files, merged via `{ ...relations, ...part }` into `drizzle()`.
- Relations are passed to `drizzle()` as `{ relations }` (single object), not spread alongside schema.

Sources: https://orm.drizzle.team/docs/relations-v1-v2 , https://orm.drizzle.team/docs/v0-v1-changes , https://orm.drizzle.team/docs/relations-v2 , https://orm.drizzle.team/docs/rqb-v2

### 3b. Migration folder structure (v3) — `pnpm db:generate`

**Re-confirmed.** The v1 migration folder structure ("v3") is a breaking change from 0.x:
- **No more `journal.json`** (eliminates git-conflict pain).
- Each migration is its own folder: `<14-digit-UTC-timestamp>_<name>/` containing `migration.sql` + `snapshot.json` (DDL snapshots, not DB snapshots).
- `drizzle-kit drop` command **removed** — delete a folder to drop a migration.
- Migration table (`__drizzle_migrations`) gains two new columns: `name` (full folder name) and `applied_at` (timestamp). Auto-upgraded via `drizzle-kit up`.
- Migrations matched by **full folder name** (timestamp + suffix), not by creation-date ordering. Migrator now applies **all missing** migrations regardless of timestamp order.
- `drizzle-kit` migrated from database snapshots to **DDL snapshots**; added commutativity checks for non-commutative cross-branch migrations.

**Action for the project:** Run `pnpm db:generate` to regenerate migrations into the new v1 folder structure after migrating schema/relations to `defineRelations()`. The prior finding that `drizzle.config.ts` is already v1-compatible stands (see 3c).

Sources: https://orm.drizzle.team/docs/v0-v1-changes , https://orm.drizzle.team/docs/upgrade-v1 , https://orm.drizzle.team/docs/sqlite/v0-v1-changes , https://github.com/drizzle-team/drizzle-orm/discussions/2832

### 3c. `drizzle.config.ts` shape

**Re-confirmed — largely unchanged from late 0.x, already v1-compatible.** The config still uses `defineConfig` from `drizzle-kit`:

```ts
import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "sqlite",
  driver: "expo",        // required for Expo SQLite
  schema: "./db/schema.ts",
  out: "./drizzle",
});
```

New in v1: **top-level `await`** is now supported in `drizzle.config.ts` and schema files on Node.js. The `migrations: { table, schema }` option for customizing the migrations log table remains. No structural change required if the project's config already specifies `dialect`/`driver`/`schema`/`out`.

Source: https://orm.drizzle.team/docs/drizzle-config-file , https://orm.drizzle.team/docs/v0-v1-changes

### 3d. expo-sqlite driver integration

**Re-confirmed — core integration unchanged; one NEW addition since Jul 25.**

Unchanged (sync driver, the project's current path):
```ts
import { drizzle } from "drizzle-orm/expo-sqlite";
import { openDatabaseSync } from "expo-sqlite";
const expo = openDatabaseSync("db.db");
const db = drizzle(expo);
```
- `drizzle-orm/expo-sqlite` sync driver API is unchanged.
- `useMigrations` from `drizzle-orm/expo-sqlite/migrator` + `migrations` import from `./drizzle/migrations` unchanged.
- `useLiveQuery` hook unchanged.
- Install command in docs: `npm i drizzle-orm@rc expo-sqlite@next` / `npm i -D drizzle-kit@rc` (still `@rc`, not `@latest` — consistent with no 1.0 stable).

**CORRECTION (2026-08-06, ticket 11 grilling):** An earlier version of this section claimed an async expo-sqlite driver "was added at `drizzle-orm/expo-sqlite/async` (PR #5533)" as a shipped feature of rc.4. **This is incorrect.** PR #5533 is an **open, unmerged community PR** (opened 2026-03-26 by `maxencehenneron`, not core team; review comments flag it as "not actual async" with unfinished parts). The installed `drizzle-orm@1.0.0-rc.4` has **no `expo-sqlite/async/` subdirectory** — only the sync driver. The async driver does not exist in any released version. Ticket 11's resolution defers it until the PR merges and ships.

~~**NEW since Jul 25 findings:** An **async expo-sqlite driver** was added at `drizzle-orm/expo-sqlite/async` (PR #5533). It uses expo-sqlite's async APIs (`executeAsync`, `getAllAsync`, `getFirstAsync`) and returns promises:~~
```ts
import { drizzle } from "drizzle-orm/expo-sqlite/async";
const db = drizzle(sqliteDb);
const users = await db.select().from(usersTable); // async
```
~~The sync driver remains unchanged for backward compatibility. This is **optional** — the project can stay on the sync driver. Worth noting if the project wants non-blocking UI-thread / web (react-native-web) support.~~

Sources: https://orm.drizzle.team/docs/connect-expo-sqlite , https://orm.drizzle.team/docs/get-started/expo-new , https://github.com/drizzle-team/drizzle-orm/pull/5533 (OPEN, unmerged as of 2026-08-06)

### 3e. Repository query syntax (RQBv2)

**Re-confirmed.** With RQBv1 removed from sqlite in rc.4, the project must use RQBv2 query syntax:
- `db.query.<table>.findMany()` / `.findFirst()` with the `with`/`columns`/`where`/`orderBy` object shape.
- **SQLite RQBv2 switched to array mode** in rc.4 (disabled root-level JSON conversions) — results come back as arrays, not nested JSON blobs. This matches the postgres/mysql behavior ported in rc.3.
- Relations object is passed once to `drizzle(expo, { relations })`; `db.query` then exposes relational access.
- `where`/`orderBy` in relation defs and queries are **objects** (e.g. `where: { verified: true }`), not raw SQL fragments.

Sources: https://orm.drizzle.team/docs/rqb-v2 , rc.4 release notes (sqlite RQBv2 array mode)

### 3f. Anything NEW since the Jul 25 findings?

1. **Async expo-sqlite driver** (`drizzle-orm/expo-sqlite/async`, PR #5533) — **CORRECTION (ticket 11):** this is an *open unmerged community PR*, NOT a shipped feature. Not available in rc.4 or any release. See the correction in section 3d above.
2. **drizzle-kit in-CLI announcement manifest** (commit `f9fc5bf`, 2026-07-23) — ships a `v1.json` nudge that redirects 0.x installs to the `rc` tag. Confirms the team is still pushing rc, not stable. No code impact for a project already on rc.4.
3. **No new rc or stable release** since rc.4 (Jun 27). The version situation is **identical** to Jul 25 — the project is already current.

---

## 4. Recommendation for the version-policy decision

**Recommendation: ACCEPT RC — stay on `1.0.0-rc.4` and complete the v2 migration; do NOT pin to 0.x stable and do NOT wait for 1.0 stable.**

Rationale:
- **Nothing newer exists.** `1.0.0-rc.4` is the latest release of both drizzle-orm and drizzle-kit. The project is already on the newest available version — there is no upgrade to make.
- **Do not pin to 0.45.2/0.31.10 stable.** The 0.x stable line is behind rc.4 by ~3 months and lacks the finalized sqlite RQBv2 + DDL-snapshot migrations the project needs. Pinning stable would mean **regressing** and losing v1 features the project already depends on (rc.4 removed sqlite RQBv1, so 0.x code using `relations()` would need to be rewritten anyway if downgrading).
- **Do not wait for 1.0 stable.** Issue #5660 shows no ETA; down-migrations are still cited as missing. Waiting blocks the required `defineRelations()` migration indefinitely with no payoff — rc.4 is already API-frozen for the sqlite dialect (RQBv1 fully removed, array mode locked in).
- **Complete the migration now.** The remaining work is **code, not version**: (a) convert `relations()` -> `defineRelations()` across the schema, (b) run `pnpm db:generate` to regenerate migrations into the v3 folder structure, (c) update `db.query.*` call sites to RQBv2 object syntax + array-mode results, (d) optionally evaluate the new `expo-sqlite/async` driver if UI-thread blocking is a concern.
- **When 1.0 stable eventually ships**, the rc.4 -> 1.0.0 delta is expected to be small (rc is feature-complete per the team's steering). Re-run this currency check at that point.

---

## 5. Sources

- GitHub Releases — drizzle-team/drizzle-orm: https://github.com/drizzle-team/drizzle-orm/releases (top entry `v1.0.0-rc.4`, pre-release)
- v1.0.0-rc.4 release (2026-06-27, pre-release, sqlite RQBv1 removal): https://github.com/drizzle-team/drizzle-orm/releases/tag/v1.0.0-rc.4
- v1.0.0-rc.3 (2026-05-18, mysql RQBv1 removal): https://github.com/drizzle-team/drizzle-orm/releases/tag/v1.0.0-rc.3
- v1.0.0-rc.1 (2026-04-30, pg RQBv1 removal, JIT mappers, codecs): https://github.com/drizzle-team/drizzle-orm/releases/tag/v1.0.0-rc.1
- 0.45.2 release (2026-03-27): https://github.com/drizzle-team/drizzle-orm/releases/tag/0.45.2
- npm registry dist-tags (drizzle-orm `latest`=0.45.2, `rc`=1.0.0-rc.4): https://www.npmjs.com/package/drizzle-orm
- npm registry dist-tags (drizzle-kit `latest`=0.31.10, `rc`=1.0.0-rc.4): https://www.npmjs.com/package/drizzle-kit ; raw dist-tags JSON: https://registry.npmjs.org/drizzle-kit
- drizzle-kit version history (0.31.10 Mar 17 2026; 1.0.0-rc.4 Jun 27 2026): https://npmx.dev/package/drizzle-kit/versions
- Xeol drizzle-kit EOL analysis (latest 1.0.0-rc.4 Jun 27 2026, not deprecated): https://www.xeol.io/explorer/package/npm/drizzle-kit
- Issue #5660 "when will we have v1.0.0?" (open, no ETA): https://github.com/drizzle-team/drizzle-orm/issues/5660
- Commit f9fc5bf "Add drizzle-kit announcement manifest" (2026-07-23, nudge 0.x -> rc): https://github.com/drizzle-team/drizzle-orm/commit/f9fc5bf30bc14e84f2416349acbd6c04001a497e
- Drizzle v0->v1 changes (RQBv1 removed, defineRelations, v3 migration folder, migration table cols, top-level await): https://orm.drizzle.team/docs/v0-v1-changes
- Drizzle SQLite v0->v1 changes: https://orm.drizzle.team/docs/sqlite/v0-v1-changes
- Drizzle upgrade guide: https://orm.drizzle.team/docs/upgrade-v1
- RQBv1->v2 migration guide: https://orm.drizzle.team/docs/relations-v1-v2
- RQBv2 relations docs (defineRelations, from/to, alias, where object): https://orm.drizzle.team/docs/relations-v2
- RQBv2 query docs: https://orm.drizzle.team/docs/rqb-v2
- drizzle.config.ts docs (defineConfig, dialect/driver/schema/out, migrations option): https://orm.drizzle.team/docs/drizzle-config-file
- Expo SQLite driver docs (sync driver, useMigrations, live queries, config driver:'expo'): https://orm.drizzle.team/docs/connect-expo-sqlite , https://orm.drizzle.team/docs/get-started/expo-new
- PR #5533 async expo-sqlite driver (drizzle-orm/expo-sqlite/async): https://github.com/drizzle-team/drizzle-orm/pull/5533
- Migrations folder structure v3 discussion: https://github.com/drizzle-team/drizzle-orm/discussions/2832
