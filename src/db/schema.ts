import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { defineRelations } from 'drizzle-orm';
import type { InferSelectModel, InferInsertModel } from 'drizzle-orm';

// ─── Vendors ──────────────────────────────────────────────────────────────────

export const vendors = sqliteTable('vendors', (t) => ({
  id:            t.text('id').primaryKey(),
  name:          t.text('name').notNull(),
  phone:         t.text('phone').notNull(),
  messageFormat: t.text('message_format', {
    enum: ['grouped', 'simple', 'numbered'],
  }).notNull().default('grouped'),
  createdAt:     t.integer('created_at').notNull(),
}));

// ─── Orders ───────────────────────────────────────────────────────────────────

export const orders = sqliteTable('orders', (t) => ({
  id:          t.text('id').primaryKey(),
  vendorId:    t.text('vendor_id').notNull().references(() => vendors.id, { onDelete: 'cascade' }),
  vendorName:  t.text('vendor_name').notNull(), // denormalized for fast history reads
  month:       t.integer('month').notNull(),    // 0–11
  year:        t.integer('year').notNull(),
  // Human-readable label for this order — used when multiple orders exist
  // for the same vendor+month (e.g. "Main House", "Parents").
  // Null means it's the only/default order for that vendor+month.
  label:       t.text('label'),
  status:      t.text('status', {
    enum: ['draft', 'sent', 'partial', 'delivered'],
  }).notNull().default('draft'),
  sentAt:      t.integer('sent_at'),            // unix ms
  deliveredAt: t.integer('delivered_at'),       // unix ms
  notes:       t.text('notes'),
  createdAt:   t.integer('created_at').notNull(),
  updatedAt:   t.integer('updated_at').notNull(),
}));

// ─── Items ────────────────────────────────────────────────────────────────────

export const items = sqliteTable('items', (t) => ({
  id:           t.text('id').primaryKey(),
  orderId:      t.text('order_id').notNull().references(() => orders.id, { onDelete: 'cascade' }),
  name:         t.text('name').notNull(),
  // real (float) so users can express 1.5 kg, 2.5 litre, 0.25 dozen etc.
  quantity:     t.real('quantity').notNull(),
  unit:         t.text('unit').notNull(),
  category:     t.text('category', {
    enum: ['Cleaning', 'Kitchen', 'Grains & Dal', 'Spices', 'Personal Care', 'Other'],
  }).notNull(),
  note:         t.text('note'),
  // checked — ticked on delivery verification (item received)
  checked:      t.integer('checked', { mode: 'boolean' }).notNull().default(false),
  // excluded — struck off for THIS send but kept on the list for next month.
  // excluded items are NOT sent in the WhatsApp message but ARE copied to next month
  // with excluded reset to false, so they reappear unfaded and unsent next month.
  excluded:     t.integer('excluded', { mode: 'boolean' }).notNull().default(false),
  lastQuantity: t.real('last_quantity'), // qty from previous month — drives ↑↓ delta
}));

// ─── Relations ────────────────────────────────────────────────────────────────

export const relations = defineRelations({ vendors, orders, items }, (r) => ({
  vendors: {
    orders: r.many.orders({
      from: r.vendors.id,
      to: r.orders.vendorId,
    }),
  },
  orders: {
    vendor: r.one.vendors({
      from: r.orders.vendorId,
      to: r.vendors.id,
    }),
    items: r.many.items({
      from: r.orders.id,
      to: r.items.orderId,
    }),
  },
  items: {
    order: r.one.orders({
      from: r.items.orderId,
      to: r.orders.id,
    }),
  },
}));

// ─── Inferred Types ───────────────────────────────────────────────────────────
// Use these everywhere in the app instead of manual interfaces
// They stay in sync with the schema automatically

export type Vendor       = InferSelectModel<typeof vendors>;
export type VendorInsert = InferInsertModel<typeof vendors>;

export type Order        = InferSelectModel<typeof orders>;
export type OrderInsert  = InferInsertModel<typeof orders>;

export type Item         = InferSelectModel<typeof items>;
export type ItemInsert   = InferInsertModel<typeof items>;

// ─── Composite types ──────────────────────────────────────────────────────────
// Order with its items joined — used in detail screens and message formatting

export type OrderWithItems = Order & { items: Item[] };

// ─── Convenience column type exports ─────────────────────────────────────────

export type OrderStatus    = Order['status'];
export type MessageFormat  = Vendor['messageFormat'];
export type Category       = Item['category'];
