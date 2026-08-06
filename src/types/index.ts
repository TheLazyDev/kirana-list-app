// ─── App Settings ─────────────────────────────────────────────────────────────
// The only type NOT derived from Drizzle schema.
// Lives in MMKV via Zustand, not in SQLite.

export interface AppSettings {
  reminderEnabled: boolean;
  reminderDay: number;    // 1–28 (will be made dynamic based on current month)
  reminderHour: number;   // 7–21
  defaultVendorId?: string;
  onboardingDone: boolean;
}

// ─── Re-export DB types ───────────────────────────────────────────────────────
// All other types (Vendor, Order, Item, etc.) are inferred directly from
// the Drizzle schema in src/db/schema.ts. Import from @/db, not here.

export type {
  Vendor,
  VendorInsert,
  Order,
  OrderInsert,
  Item,
  ItemInsert,
  OrderWithItems,
  OrderStatus,
  MessageFormat,
  Category,
} from '@/db';
