# Drizzle ORM Stable Release Research

## Latest stable versions

**As of July 2026, there is NO stable 1.0.0 release of drizzle-orm or drizzle-kit.**

- **Latest stable release**: `drizzle-orm@0.45.2` and `drizzle-kit@0.45.2` (published May 2026)
- **Latest prerelease**: `drizzle-orm@1.0.0-rc.4` and `drizzle-kit@1.0.0-rc.4` (released June 27, 2026)
- **Current project status**: The project is already on the latest prerelease (`1.0.0-rc.4`)

**Key finding**: The KiranaList project is already on the cutting edge (rc.4). There is no stable 1.0.0 to upgrade to yet. The relevant comparison is from the 0.x stable series to the 1.0.0-rc.4 prerelease the project currently uses — i.e. the project is already past the breaking changes, but its *code* may still be using the old v1 API shape on top of the rc.4 runtime.

## Breaking changes

Since the project is already on `1.0.0-rc.4`, the breaking changes below represent what changed from 0.x to 1.0.0-rc.4. The runtime is already updated; the question is whether the *project's code* still uses deprecated APIs.

### a. Schema definition syntax (columns, relations, indexes)

**Relations API — CODE CHANGE REQUIRED**

The project's schema in `src/db/schema.ts` (lines 63-80) uses the **old v1 relations API**:

```typescript
// CURRENT (v1 API - DEPRECATED in rc.4)
export const vendorsRelations = relations(vendors, ({ many }) => ({
  orders: many(orders),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  vendor: one(vendors, {
    fields: [orders.vendorId],
    references: [vendors.id],
  }),
  items: many(items),
}));

export const itemsRelations = relations(items, ({ one }) => ({
  order: one(orders, {
    fields: [items.orderId],
    references: [orders.id],
  }),
}));
```

**Required migration to v2 API**:

```typescript
// NEW (v2 API - REQUIRED for 1.0.0)
import { defineRelations } from 'drizzle-orm';

export const relations = defineRelations({ vendors, orders, items }, (r) => ({
  vendors: {
    orders: r.many.orders(),
  },
  orders: {
    vendor: r.one.vendors({
      from: r.orders.vendorId,
      to: r.vendors.id,
    }),
    items: r.many.items(),
  },
  items: {
    order: r.one.orders({
      from: r.items.orderId,
      to: r.orders.id,
    }),
  },
}));
```

**Changes required**:
1. Import `defineRelations` from `'drizzle-orm'`
2. Consolidate all relations into a single `defineRelations()` call
3. Pass all table objects as first parameter: `{ vendors, orders, items }`
4. Use the `r` parameter callback with new syntax: `r.one.tableName()` and `r.many.tableName()`
5. Remove separate `vendorsRelations`, `ordersRelations`, `itemsRelations` exports
6. Update `client.ts` to pass relations to drizzle: `export const db = drizzle(sqlite, { schema, relations });`

**Column definitions**: No changes required. `sqliteTable`, `text`, `integer`, `real` imports from `drizzle-orm/sqlite-core` unchanged. Enum syntax, FK references, boolean mode all unchanged.

**Indexes**: No indexes defined — no impact.

### b. The `drizzle.config.ts` config shape

Current config is already v1-compatible (`dialect: 'sqlite'`, `driver: 'expo'`, `schema`, `out`). **No changes required.**

### c. The generated migrations format in `src/db/migrations/migrations.js`

Current structure (old format):
```
src/db/migrations/
├── migrations.js              # Bundles journal + SQL files
├── 0000_slippery_jetstream.sql
└── meta/
    ├── _journal.json         # Journal file (DEPRECATED in v1)
    └── 0000_snapshot.json
```

**Breaking change**: v1 uses a new migration folder structure (v3):
- No more `journal.json`
- SQL files and snapshots grouped into separate migration folders
- `drizzle-kit drop` command removed

New structure:
```
src/db/migrations/
├── 20250220153045_migration_name/
│   ├── migration.sql
│   └── snapshot.json
└── 20250220153046_another_migration/
    ├── migration.sql
    └── snapshot.json
```

**Status: MIGRATION REGENERATION REQUIRED.** Run `pnpm db:generate` after the relations API migration to regenerate in the new format. `useMigrations` accepts an optional `journal` field for backward compat (PR #5428), but the folder structure must be regenerated.

### d. The `expo-sqlite` driver integration

Current integration in `src/db/client.ts`:
```typescript
import { openDatabaseSync } from 'expo-sqlite';
import { drizzle } from 'drizzle-orm/expo-sqlite';
import * as schema from './schema';

const sqlite = openDatabaseSync('kiranaList.db', { enableChangeListener: true });
export const db = drizzle(sqlite, { schema });
```

**Status: NO CHANGES REQUIRED** (except adding `relations` to the drizzle call per section a). Import path, constructor, `enableChangeListener` all unchanged. A new async driver exists at `'drizzle-orm/expo-sqlite/async'` but the sync driver remains default.

## Migration regeneration required?

**YES.**

Reasons:
1. Migration folder structure change (no `journal.json`, folder-based)
2. Foreign key handling: pre-v1.0 drizzle-kit didn't pass FK names from TS schema to SQL; first `push` after upgrade would produce a diff recreating tables unless FK names are removed from TS schema
3. Snapshot format change: v1 uses DDL snapshots

Recommended process:
1. Migrate relations API to `defineRelations()` (section a)
2. Run `pnpm db:generate` to regenerate migrations in new format
3. Test migration application using `useMigrations` hook
4. Verify database state matches expected schema

The migration table auto-upgrades on `drizzle-kit up` — adds `name` and `applied_at` columns, backfills existing rows with NULL for `applied_at`.

## Peer deps / Node requirements

- **drizzle-orm@1.0.0-rc.4**: 0 runtime deps, tree-shakeable, works on Node/Bun/Deno/browser. No Node version requirement.
- **drizzle-kit@1.0.0-rc.4**: requires `drizzle-orm` as peer dep. No additional Expo-specific peer deps.
- **expo-sqlite compat**: requires `expo-sqlite@next` or `expo-sqlite@15.0.0+`; project uses `~56.0.4` which is compatible.

**Conclusion**: No new peer dep or Node requirements that block the upgrade.

## Impact on this project's code

### Files requiring changes:
1. **`src/db/schema.ts`** (lines 63-80) — HIGH PRIORITY: migrate relations from v1 to v2 API (`defineRelations`)
2. **`src/db/client.ts`** (line 12) — add `relations` to drizzle instance: `drizzle(sqlite, { schema, relations })`
3. **`src/db/migrations/`** (entire directory) — REQUIRED: regenerate via `pnpm db:generate`; new folder structure replaces `meta/`

### Files NOT requiring changes:
1. `drizzle.config.ts` — already compatible
2. `src/db/index.ts` — re-exports, no changes
3. Repository files (`vendor.repository.ts`, `order.repository.ts`) — query syntax unchanged

### Testing requirements after migration:
1. `useMigrations` hook works with new migration format
2. Repository queries work with new relations API
3. FK constraints still work
4. `useLiveQuery` (if used) still receives change events

## Sources
1. [Drizzle ORM GitHub Releases](https://github.com/drizzle-team/drizzle-orm/releases)
2. [Drizzle ORM v0 → v1 updates (SQLite)](https://orm.drizzle.team/docs/sqlite/v0-v1-changes)
3. [Drizzle ORM Relational Queries v1 to v2](https://orm.drizzle.team/docs/sqlite/relations-v1-v2)
4. [Drizzle ORM Upgrading to v1](https://orm.drizzle.team/docs/sqlite/upgrade-v1)
5. [Drizzle ORM Expo SQLite docs](https://orm.drizzle.team/docs/sqlite/connect-expo-sqlite)
6. [Drizzle Kit Configuration](https://drizzle-team-drizzle-orm.mintlify.app/api/kit/configuration)
7. [PR #5428: make journal optional in useMigrations](https://github.com/drizzle-team/drizzle-orm/pull/5428)
8. [Issue #3195: expo-sqlite import path](https://github.com/drizzle-team/drizzle-orm/issues/3195)
9. [PR #5533: add optional async driver](https://github.com/drizzle-team/drizzle-orm/pull/5533)
10. [v1.0.0-rc.4 changelog](https://github.com/drizzle-team/drizzle-orm/releases/tag/v1.0.0-rc.4)

## Recommendation

Since the project is already on rc.4 (the latest prerelease), no version upgrade is needed for drizzle. The immediate priority is to migrate the relations API to v2 (`defineRelations`) and regenerate migrations in the new folder format. This is a *code* change, not a *version* change — the runtime is already current.
