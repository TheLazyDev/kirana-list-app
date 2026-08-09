import { Linking } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import type { OrderWithItems, Vendor } from '@/db';
import { CATEGORY_META, MONTHS } from '@/theme';

// ─── ID Generation ────────────────────────────────────────────────────────────

export const generateId = (): string =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

// ─── Date Helpers ─────────────────────────────────────────────────────────────

export const getCurrentMonth = (): number => new Date().getMonth(); // 0–11
export const getCurrentYear = (): number => new Date().getFullYear();

export const monthLabel = (month: number, year: number): string =>
  `${MONTHS[month]} ${year}`;

/**
 * Returns the actual last day of a given month/year.
 * new Date(year, month + 1, 0).getDate() handles leap years correctly.
 */
export const getLastDayOfMonth = (month: number, year: number): number =>
  new Date(year, month + 1, 0).getDate();

// ─── Order Progress ───────────────────────────────────────────────────────────

export interface OrderProgress {
  total: number;
  checked: number;
  percent: number;
}

export const orderProgress = (order: OrderWithItems): OrderProgress => {
  const total = order.items.length;
  const checked = order.items.filter((i) => i.checked).length;
  return {
    total,
    checked,
    percent: total === 0 ? 0 : Math.round((checked / total) * 100),
  };
};

/**
 * Display label for an order — shows label if set, otherwise falls back
 * to just the month/year string.
 */
export const orderDisplayLabel = (order: OrderWithItems): string =>
  order.label ? `${monthLabel(order.month, order.year)} · ${order.label}` : monthLabel(order.month, order.year);

// ─── WhatsApp Message Formatters ──────────────────────────────────────────────

function groupByCategory(
  orderItems: OrderWithItems['items']
): Record<string, OrderWithItems['items']> {
  return orderItems.reduce<Record<string, OrderWithItems['items']>>(
    (acc, item) => {
      if (!acc[item.category]) acc[item.category] = [];
      acc[item.category].push(item);
      return acc;
    },
    {}
  );
}

export function formatOrderMessage(
  order: OrderWithItems,
  vendor: Vendor
): string {
  const dateLabel = monthLabel(order.month, order.year);
  // Include household label in header when present
  const orderTitle = order.label
    ? `${dateLabel} Order — ${order.label}`
    : `${dateLabel} Order`;

  // Only include non-excluded items in the message.
  // checked items (delivery verified) are still sent — exclusion is a separate concept.
  const activeItems = order.items.filter((i) => !i.excluded);

  let msg = `🛒 *${orderTitle}*\n`;
  msg += `To: ${vendor.name}\n\n`;

  switch (vendor.messageFormat) {
    case 'grouped': {
      const grouped = groupByCategory(activeItems);
      for (const [cat, catItems] of Object.entries(grouped)) {
        const meta = CATEGORY_META[cat as keyof typeof CATEGORY_META];
        msg += `*${meta?.label ?? cat}*\n`;
        for (const item of catItems) {
          msg += `• ${item.name} — ${formatQty(item.quantity)} ${item.unit}\n`;
          if (item.note) msg += `  _${item.note}_\n`;
        }
        msg += '\n';
      }
      break;
    }
    case 'numbered': {
      activeItems.forEach((item, i) => {
        msg += `${i + 1}. ${item.name} — ${formatQty(item.quantity)} ${item.unit}\n`;
        if (item.note) msg += `   _${item.note}_\n`;
      });
      break;
    }
    case 'simple':
    default: {
      for (const item of activeItems) {
        msg += `• ${item.name} — ${formatQty(item.quantity)} ${item.unit}\n`;
        if (item.note) msg += `  _${item.note}_\n`;
      }
      break;
    }
  }

  msg += `\n_Sent via KiranaList_`;
  return msg.trim();
}

export async function copyOrderMessage(message: string): Promise<void> {
  await Clipboard.setStringAsync(message);
}

/**
 * Opens WhatsApp directly using the whatsapp:// custom URL scheme.
 * Returns true if WhatsApp was opened, false if it is not installed.
 * Requires LSApplicationQueriesSchemes["whatsapp"] in Info.plist (iOS)
 * and a <queries> package entry for com.whatsapp in AndroidManifest (Android 11+).
 */
export async function sendWhatsApp(
  phone: string,
  message: string
): Promise<boolean> {
  const cleaned = phone.replace(/\D/g, '');
  const withCode = cleaned.startsWith('91') ? cleaned : `91${cleaned}`;
  const url = `whatsapp://send?text=${encodeURIComponent(message)}&phone=${withCode}`;
  const canOpen = await Linking.canOpenURL(url);
  if (canOpen) {
    await Linking.openURL(url);
    return true;
  }
  return false;
}

// ─── Number Display ───────────────────────────────────────────────────────────
/**
 * Format a quantity for display — strips unnecessary trailing zeros.
 * 1.0 → "1", 1.5 → "1.5", 0.25 → "0.25"
 */
export const formatQty = (qty: number): string => {
  if (Number.isInteger(qty)) return String(qty);
  // Remove trailing zeros after decimal
  return parseFloat(qty.toFixed(2)).toString();
};
