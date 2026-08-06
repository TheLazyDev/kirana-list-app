import { openDatabaseSync } from 'expo-sqlite';
import { drizzle } from 'drizzle-orm/expo-sqlite';
import { relations } from './schema';

// enableChangeListener is required for useLiveQuery to work —
// it makes expo-sqlite emit change events that Drizzle subscribes to
const sqlite = openDatabaseSync('kiranaList.db', {
  enableChangeListener: true,
});

// Single db instance for the whole app — import this everywhere
export const db = drizzle(sqlite, { relations });

export type Database = typeof db;
