import { and, desc, eq } from 'drizzle-orm';
import { db } from '../client';
import { orders, items } from '../schema';
import type {
  Order, OrderInsert, OrderWithItems,
  ItemInsert, OrderStatus,
} from '../schema';
import { generateId } from '@/utils';

// ─── Order Repository ─────────────────────────────────────────────────────────

export const orderRepository = {

  // ── Orders ─────────────────────────────────────────────────────────────────

  /** Get all orders sorted newest first. Does not include items. */
  async findAll(): Promise<Order[]> {
    return db
      .select()
      .from(orders)
      .orderBy(desc(orders.createdAt));
  },

  /** Get a single order with all its items joined. */
  async findByIdWithItems(id: string): Promise<OrderWithItems | undefined> {
    return db.query.orders.findFirst({
      where: { id },
      with: { items: true },
    });
  },

  /**
   * Find all draft orders for a vendor in a given month.
   * Returns multiple — one per household / label.
   */
  async findDraftsForMonth(
    vendorId: string,
    month: number,
    year: number
  ): Promise<OrderWithItems[]> {
    return db.query.orders.findMany({
      where: { vendorId, month, year, status: 'draft' },
      with: { items: true },
      orderBy: { createdAt: 'desc' },
    });
  },

  /**
   * Explicitly create a new draft order for a vendor+month with an optional label.
   * Callers decide when to create — there is no "find or create" anymore.
   */
  async createDraft(
    vendorId: string,
    vendorName: string,
    month: number,
    year: number,
    label?: string
  ): Promise<OrderWithItems> {
    const now = Date.now();
    const record: OrderInsert = {
      id: generateId(),
      vendorId,
      vendorName,
      month,
      year,
      label: label?.trim() || null,
      status: 'draft',
      createdAt: now,
      updatedAt: now,
    };
    await db.insert(orders).values(record);
    return { ...record, items: [] } as OrderWithItems;
  },

  /** Rename an order's label. */
  async updateLabel(id: string, label: string | null): Promise<void> {
    await db
      .update(orders)
      .set({ label: label?.trim() || null, updatedAt: Date.now() })
      .where(eq(orders.id, id));
  },

  /** All orders for a vendor, newest first. */
  async findByVendor(vendorId: string): Promise<Order[]> {
    return db
      .select()
      .from(orders)
      .where(eq(orders.vendorId, vendorId))
      .orderBy(desc(orders.createdAt));
  },

  /** Update order status and optional timestamps. */
  async updateStatus(
    id: string,
    status: OrderStatus,
    extra?: { sentAt?: number; deliveredAt?: number }
  ): Promise<void> {
    await db
      .update(orders)
      .set({ status, updatedAt: Date.now(), ...extra })
      .where(eq(orders.id, id));
  },

  /** Update the notes field on an order. */
  async updateNotes(id: string, notes: string): Promise<void> {
    await db
      .update(orders)
      .set({ notes, updatedAt: Date.now() })
      .where(eq(orders.id, id));
  },

  /** Hard delete an order — cascades to items via FK. */
  async delete(id: string): Promise<void> {
    await db.delete(orders).where(eq(orders.id, id));
  },

  /**
   * Copy items from a source order into a target draft.
   * Only copies items whose names don't already exist in the target.
   * Sets lastQuantity (reference quantity) on each copied item so the UI can
   * show ↑↓ delta arrows comparing current quantity against the source order.
   *
   * @param sourceOrderId  - the order to copy items from
   * @param targetOrderId  - the draft to copy items into
   */
  async copyItemsFromOrder(
    sourceOrderId: string,
    targetOrderId: string
  ): Promise<OrderWithItems | null> {
    const [source, target] = await Promise.all([
      orderRepository.findByIdWithItems(sourceOrderId),
      orderRepository.findByIdWithItems(targetOrderId),
    ]);

    if (!source || !target || source.items.length === 0) return null;

    const existingNames = new Set(
      target.items.map((i) => i.name.toLowerCase())
    );

    const newItems: ItemInsert[] = source.items
      .filter((i) => !existingNames.has(i.name.toLowerCase()))
      .map((i) => ({
        id: generateId(),
        orderId: targetOrderId,
        name: i.name,
        quantity: i.quantity,
        unit: i.unit,
        category: i.category,
        note: i.note,
        checked: false,
        excluded: false,   // always reset — item reappears fresh next month
        lastQuantity: i.quantity,
      }));

    if (newItems.length > 0) {
      await db.insert(items).values(newItems);
      await db
        .update(orders)
        .set({ updatedAt: Date.now() })
        .where(eq(orders.id, targetOrderId));
    }

    return (await orderRepository.findByIdWithItems(targetOrderId)) ?? null;
  },

  /**
   * All past orders for a vendor, excluding the active draft.
   * Used to populate the "Copy from previous order" picker.
   * Returns newest-first so the most recent choices appear at the top.
   *
   * @param vendorId       - the vendor whose orders to fetch
   * @param excludeOrderId - the active draft to omit (prevents copying into itself)
   */
  async findPastOrders(
    vendorId: string,
    excludeOrderId: string
  ): Promise<OrderWithItems[]> {
    const all = await db.query.orders.findMany({
      where: { vendorId },
      with: { items: true },
      orderBy: { createdAt: 'desc' },
    });
    return all.filter((o) => o.id !== excludeOrderId);
  },

  // ── Items ──────────────────────────────────────────────────────────────────

  /** Add a single item to an order. */
  async addItem(
    orderId: string,
    input: Omit<ItemInsert, 'id' | 'orderId' | 'checked'>
  ): Promise<void> {
    await db.insert(items).values({
      ...input,
      id: generateId(),
      orderId,
      checked: false,
    });
    await db
      .update(orders)
      .set({ updatedAt: Date.now() })
      .where(eq(orders.id, orderId));
  },

  /** Update fields on an existing item. */
  async updateItem(
    orderId: string,
    itemId: string,
    changes: Partial<Omit<ItemInsert, 'id' | 'orderId'>>
  ): Promise<void> {
    await db.update(items).set(changes).where(eq(items.id, itemId));
    await db
      .update(orders)
      .set({ updatedAt: Date.now() })
      .where(eq(orders.id, orderId));
  },

  /** Toggle the checked state of an item. */
  async toggleItem(orderId: string, itemId: string, currentChecked: boolean): Promise<void> {
    await db
      .update(items)
      .set({ checked: !currentChecked })
      .where(eq(items.id, itemId));
    await db
      .update(orders)
      .set({ updatedAt: Date.now() })
      .where(eq(orders.id, orderId));
  },

  /**
   * Reset the checked state of all items in an order to false.
   * Called when a draft transitions to sent so any accidental draft-mode
   * checked state doesn't pollute delivery-verification history.
   */
  async resetItemsChecked(orderId: string): Promise<void> {
    await db
      .update(items)
      .set({ checked: false })
      .where(eq(items.orderId, orderId));
  },

  /**
   * Toggle the excluded state of an item.
   * Excluded items are struck through in the UI and omitted from the WhatsApp
   * message, but remain on the list and are copied to next month with
   * excluded reset to false — so they reappear fresh next month.
   */
  async toggleItemExcluded(orderId: string, itemId: string, currentExcluded: boolean): Promise<void> {
    await db
      .update(items)
      .set({ excluded: !currentExcluded })
      .where(eq(items.id, itemId));
    await db
      .update(orders)
      .set({ updatedAt: Date.now() })
      .where(eq(orders.id, orderId));
  },

  /** Remove a single item from an order. */
  async deleteItem(orderId: string, itemId: string): Promise<void> {
    await db.delete(items).where(eq(items.id, itemId));
    await db
      .update(orders)
      .set({ updatedAt: Date.now() })
      .where(eq(orders.id, orderId));
  },
};
