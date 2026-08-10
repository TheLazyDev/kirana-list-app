# Kirana List

A mobile app for kirana store owners (or their suppliers) to compose, track, and send monthly purchase orders to vendors via WhatsApp.

## Language

### Core entities

**Vendor**:
A supplier the user regularly orders goods from. Each vendor has its own sequence of orders and a preferred WhatsApp message format.
_Avoid_: Supplier, shop, seller

**Order**:
A named list of items to be supplied by a vendor, associated with a specific month and year. An order moves through a fixed status lifecycle: `draft → sent → partial → delivered`.
_Avoid_: Purchase order, list, request

**Draft**:
An order in the `draft` status — still being edited, not yet sent to the vendor.
_Avoid_: Pending order, open order

**Order label**:
An optional name given to an order when a vendor has more than one order in the same month (e.g. "Weekly run", "Top-up"). Unlabelled orders display as "Default list". User-facing copy uses "label" (e.g. "Rename label") — never "list name" or "order name" — to keep UI and domain vocabulary aligned.
_Avoid_: Order name, order title, list name

**Item**:
A single line in an order, carrying a name, quantity, unit, and category. Items belong to exactly one order.
_Avoid_: Product, SKU, line item

### Reference data

**Unit**:
A unit of measurement applied to an item's quantity (e.g. `kg`, `litre`, `mg`, `strip`). Units are user-extensible — the app seeds a set of default units, and any unit the user types when saving an item is persisted and reused later. Units carry no metadata; a unit is just a name. Unit names are normalized to lowercase and matched case-insensitively to prevent duplicates. Items reference a unit via a foreign key to the `units` table.
_Avoid_: Measure, denomination, scale

**Category**:
A grouping label applied to an item (e.g. `Cleaning`, `Kitchen`, `Spices`). Categories are user-extensible — the app seeds a set of default categories, and the user can create custom ones. Each category carries display metadata: a color, a background color, and an icon. Categories drive the visual styling of item badges and the grouping headings in the "grouped" WhatsApp message format. Items reference a category via a foreign key to the `categories` table.
_Avoid_: Group, section, type, tag

### Item states

**Excluded**:
An item that has been struck through and omitted from outgoing WhatsApp messages. Excluded items are still copied forward to the next order, but their `excluded` flag resets to `false` so they reappear fresh.
_Avoid_: Hidden item, removed item, skipped item

**Checked**:
A delivery-verified tick on an item, set during the receiving process. Checked items are still included in WhatsApp messages — checking is not the same as excluding.
_Avoid_: Received, confirmed, ticked

### Actions

**Copy from previous order**:
The action of seeding a draft's items from any past order for the same vendor. Items whose names already exist in the draft are silently skipped. After copying, each item carries a reference quantity from the source order.
_Avoid_: Copy from last month, import items

**Send**:
The action of formatting the current order into a WhatsApp message and handing it off to WhatsApp. Sending transitions the order status from `draft` to `sent`.
_Avoid_: Share, export, dispatch

**Mark as sent**:
A manual status transition from `draft` to `sent` for orders that were sent outside the app (e.g. copied to clipboard, or handed off via another messaging app). Performs only the transition — no message formatting or handoff. Distinct from **Send**, which formats and hands off via WhatsApp and then prompts to confirm the same transition. User-facing copy reads "I already sent it".
_Avoid_: Send, share, dispatch

### Reference data management

**Force reassign**:
The action required when deleting a unit or category that is still in use by items. The user picks a replacement unit or category, and all items referencing the deleted entry are bulk-updated to the replacement. This applies to all items across all orders, including historical ones — the app maintains a single current state of truth, not an immutable audit log.
_Avoid_: Merge, migrate, reclassify

### Quantities and deltas

**Reference quantity**:
The quantity an item carried in the source order it was copied from. Stored as `lastQuantity` on the item. Powers the ↑↓ delta arrows in the draft UI — a delta compares the current quantity against the reference quantity, not necessarily last month's quantity.
_Avoid_: Last month's quantity, previous quantity

### Message formats

**Grouped**:
A WhatsApp message format where items are grouped under their category headings.

**Simple**:
A WhatsApp message format where items are listed without grouping.

**Numbered**:
A WhatsApp message format where items are presented as a numbered list.
