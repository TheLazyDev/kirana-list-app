import { eq } from 'drizzle-orm';
import { db } from '../client';
import { vendors } from '../schema';
import type { Vendor, VendorInsert } from '../schema';
import { generateId } from '@/utils';

// ─── Vendor Repository ────────────────────────────────────────────────────────
// All vendor database operations in one place.
// Components should never import `db` directly — always go through a repository.

export const vendorRepository = {

  /** Insert a new vendor. Returns the created record. */
  async create(
    input: Omit<VendorInsert, 'id' | 'createdAt'>
  ): Promise<Vendor> {
    const record: VendorInsert = {
      ...input,
      id: generateId(),
      createdAt: Date.now(),
    };
    await db.insert(vendors).values(record);
    return record as Vendor;
  },

  /** Update specific fields on an existing vendor. */
  async update(
    id: string,
    changes: Partial<Omit<VendorInsert, 'id' | 'createdAt'>>
  ): Promise<void> {
    await db
      .update(vendors)
      .set(changes)
      .where(eq(vendors.id, id));
  },

  /** Hard delete — cascades to orders and items via FK. */
  async delete(id: string): Promise<void> {
    await db
      .delete(vendors)
      .where(eq(vendors.id, id));
  },

  /** Fetch all vendors ordered by creation date ascending. */
  async findAll(): Promise<Vendor[]> {
    return db
      .select()
      .from(vendors)
      .orderBy(vendors.createdAt);
  },

  /** Fetch a single vendor by id. Returns undefined if not found. */
  async findById(id: string): Promise<Vendor | undefined> {
    const result = await db
      .select()
      .from(vendors)
      .where(eq(vendors.id, id))
      .limit(1);
    return result[0];
  },
};
