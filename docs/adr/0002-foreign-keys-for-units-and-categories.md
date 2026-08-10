# Foreign keys for units and categories on items

Units and categories were originally stored as plain string columns on `items` (`unit` as free text, `category` as a Drizzle enum). When we made both user-extensible (persisted in `units` and `categories` tables with management flows), we had to decide how `items` references them.

## Decision

Both `items.unit` and `items.category` become foreign keys: `items.unitId` → `units.id` and `items.categoryId` → `categories.id`. Full normalization — no string columns, no string-based matching.

## Alternatives considered

**Mixed (string for units, FK for categories):** Units carry no metadata and rename is a trivial string cascade, so FK gains little. Categories benefit from FK because rename becomes a single-row update and metadata (color/icon) lives naturally on the `categories` row. This was the pragmatic recommendation.

**Both as plain strings (no FK):** Consistent with the original schema. Rename/delete require cascading string updates across the items table. No migration backfill needed. But two fields on the same table using different reference patterns (if mixed) or both using string matching (if both strings) creates mental overhead and missed-update bugs.

## Why FK for both

We chose full normalization for consistency. Two reference fields on the same table should use the same pattern. The cost — a migration backfill on every existing item and join-based reads — is paid once. The benefit — no string cascades ever, rename is always a single-row update, no risk of orphaned string values — is permanent.

## Consequences

- Every read site that accesses `item.category` or `item.unit` today (`formatOrderMessage`, `Badges`, `order-detail`, `index`, `FormFields`) must resolve the name via a join or lookup.
- `useLiveQuery` queries with `with: { items: true }` need to also resolve category/unit names, either via nested joins or a lookup map at render time.
- Repository write methods (`addItem`, `updateItem`) take `categoryId`/`unitId` instead of string names.
- The migration backfills both columns: resolve the current string against seeded preset rows, write the id. Items with custom unit strings (from the old "Custom" flow) get a new `units` row created during migration.
- Rename is a single-row update on the `units`/`categories` table — no item rewrite needed.
- Delete with force-reassign updates `items.unitId`/`items.categoryId` to the replacement id — one bulk update, no string matching.
