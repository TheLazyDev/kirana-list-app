# KiranaList

A React Native app for composing, tracking, and sending monthly grocery lists to your local general store (kirana dukaan) over WhatsApp. Built for Android on the latest 2026 stack — Expo SDK 57, React Native 0.86, React 19, New Architecture only.

Every existing list app (Listonic, Bring, OurGroceries) is designed for **you to shop at a store**. KiranaList is designed for **dispatching a list to a vendor** who fulfils your order — a fundamentally different workflow common across India and similar markets.

---

## Stack

| Concern | Library | Version | Why |
|---|---|---|---|
| Framework | Expo SDK | ~57.0.9 | New Architecture only; Hermes v1; faster builds |
| Runtime | React Native | 0.86.0 | Ships with SDK 57 |
| Runtime | React | 19.2.3 | Ships with SDK 57 |
| Routing | Expo Router | ~57.0.9 | File-based, typed routes. Forked its own navigation primitives in SDK 56 — **no `@react-navigation/*` dependency** |
| Database | expo-sqlite | ~57.0.1 | On-device SQLite, the single source of truth for all order/vendor data |
| ORM | drizzle-orm | 1.0.0-rc.4 | Type-safe schema, relational queries (`defineRelations` v2 API) |
| Migrations | drizzle-kit | 1.0.0-rc.4 | Generates SQL migrations, runs via `MigrationGate` on boot |
| Settings state | Zustand | ^5.0.3 | Hooks-first store for app settings only |
| Settings persistence | react-native-mmkv | ^4.3.2 | 30× faster than AsyncStorage, synchronous |
| Styling | react-native-unistyles | 3.3.0 | Theme-aware `StyleSheet.create((theme) => …)`, dark-only |
| Lists | @shopify/flash-list | 2.3.2 | Performant, New Architecture native |
| Animations | react-native-reanimated | 4.5.3 | New Architecture only; uses `scheduleOnRN` |
| Worklets | react-native-worklets | 0.11.3 | Required peer dep for Reanimated v4 |
| Icons | @react-native-vector-icons/ionicons | ^13.1.2 | Replaces the deprecated `@expo/vector-icons` |
| Haptics | expo-haptics | ~57.0.1 | Tactile feedback on actions |
| Notifications | expo-notifications | ~57.0.8 | Monthly reminder scheduling |
| Clipboard | expo-clipboard | ~57.0.1 | "Copy message" handoff fallback |

> **Data split:** orders, vendors, and items live in SQLite via Drizzle. Only app-level settings (reminder, default vendor, onboarding flag) live in Zustand + MMKV. See `CLAUDE.md` and `AGENTS.md` for the full architecture contract.

---

## Project Structure

```
src/
├── app/                        # Expo Router file-based routes
│   ├── _layout.tsx             # Root stack — fonts, providers, splash, MigrationGate
│   ├── (tabs)/
│   │   ├── _layout.tsx         # Bottom tab bar
│   │   ├── index.tsx           # Home — current month's draft
│   │   ├── history.tsx         # All past orders
│   │   ├── stores.tsx          # Vendor management
│   │   └── settings.tsx        # Reminders, defaults, reference-data management
│   └── (modals)/
│       ├── add-item.tsx        # Add/edit grocery item (formSheet)
│       ├── add-vendor.tsx      # Add vendor (formSheet)
│       └── order-detail.tsx    # Full order view (card push)
├── components/
│   └── ui/
│       ├── Button.tsx
│       ├── Badges.tsx          # CategoryPill, StatusBadge, EmptyState
│       ├── BottomSheet.tsx     # Reanimated-powered sheet
│       ├── CopyFromOrderSheet.tsx  # "Copy from previous order" picker
│       ├── FormFields.tsx      # Field, UnitPicker, CategoryPicker
│       └── LabelModal.tsx      # Rename order label
├── db/
│   ├── schema.ts               # vendors, orders, items + defineRelations + inferred types
│   ├── client.ts               # Single `db` instance (enableChangeListener for useLiveQuery)
│   ├── index.ts                # Re-exports schema types
│   ├── migrations/
│   │   └── migrations.js       # Imported by MigrationGate on boot
│   └── repositories/
│       ├── order.repository.ts # All order + item mutations (copy, status, label, delete…)
│       └── vendor.repository.ts
├── store/
│   ├── index.ts                # Zustand settings store (persisted to MMKV)
│   └── storage.ts              # MMKV adapter for Zustand persist
├── theme/
│   ├── unistyles.ts            # Unistyles registration, `initialTheme: 'dark'`
│   ├── tokens.ts               # Raw design tokens + CATEGORY_META + UNITS + MONTHS
│   └── index.ts                # Re-exports
├── types/
│   └── index.ts                # AppSettings (the only non-schema type) + schema re-exports
└── utils/
    ├── index.ts                # generateId, date helpers, WhatsApp formatters, sendWhatsApp
    └── notifications.ts        # Reminder scheduling
```

---

## Setup

```bash
# Install dependencies (pnpm is the package manager for this repo)
pnpm install

# Start the Expo dev server
pnpm start

# Run on an Android emulator or USB device
pnpm android

# Build a preview APK via EAS
pnpm build:android

# Generate a Drizzle migration after a schema change
pnpm db:generate

# Inspect the local SQLite DB
pnpm db:studio
```

> Requires Node 20+, pnpm, and Android Studio (or a physical device with USB debugging). After any schema change, run `pnpm db:generate` and import the new migration into `src/db/migrations/migrations.js` — see `AGENTS.md` rule 4.

Type-check (there is no test runner):

```bash
npx tsc --noEmit
```

---

## Key Features

### Core (free, fully offline)
- Add unlimited vendors with WhatsApp numbers and a per-vendor message format
- Monthly draft list with category tagging and item notes
- **Copy from previous order** — seed a draft from any past order for the same vendor, with ↑↓ quantity delta arrows against the source order
- **Order labels** — name orders when a vendor has more than one in a month (e.g. "Main House", "Top-up"); unlabelled orders show as "Default list"
- **Excluded vs checked** — exclude an item to strike it through and omit it from the WhatsApp message (it still copies forward next month, reset); check an item to delivery-verify it (still sent)
- Three WhatsApp message formats per vendor: **grouped** (by category), **simple**, **numbered**
- Send via WhatsApp handoff, or **"I already sent it"** to mark an order sent without re-formatting
- Full order history with status lifecycle: `draft → sent → partial → delivered`
- Delete drafts; rename labels
- Monthly reminder (day + time) via local notifications
- Zero accounts, zero ads, zero data selling — everything stays on-device

<!-- ### Planned
| Feature | Why users would pay |
|---|---|
| User-extensible units & categories | Persist custom units; create categories with color + icon (design finalized in `docs/adr/0002-foreign-keys-for-units-and-categories.md`, plan ready, not yet implemented) |
| Smart quantity suggestions | AI/history-based "you usually order 3kg in December" |
| Price per item + monthly spend total | Budget tracking — high-value for households |
| Multiple list templates | Festive list, Wedding list, Hostel list |
| PDF/Excel export | Shareable outside WhatsApp |
| Delivery confirmation tracking | Mark individual items as missing |
| WhatsApp reply parsing | Paste store's reply, auto-mark what's coming |
| Cloud backup + restore | Phone change safety |
| Spending trends (monthly chart) | Analytics across 12 months | -->

---

## Domain Concepts

The canonical glossary lives in `CONTEXT.md`. The short version:

- **Vendor** — a supplier you order from, with a phone number and message format preference.
- **Order** — a named list of items for a vendor in a given month/year, moving through `draft → sent → partial → delivered`.
- **Item** — a line in an order: name, quantity, unit, category, note, plus `checked` and `excluded` flags and a `lastQuantity` reference for delta arrows.
- **Copy from previous order** — seeds a draft from any past order for the same vendor; items whose names already exist are skipped.
- **Send** — formats the order into a WhatsApp message and hands off; **Mark as sent** only flips the status (for orders sent outside the app).

---

## What Makes This Different

1. **Vendor contacts** — saved store with phone and WhatsApp format preference
2. **Monthly cadence** — draft per month, copy-forward with delta view
3. **Order history per vendor** — track what was sent, when, and whether delivered
4. **Zero data selling** — fully offline, no ads, no account required

---

## For AI Agents

Read `CLAUDE.md` (commands, architecture, domain) and `AGENTS.md` (repo rules) before making changes. Key invariants: schema-inferred types only, no `@react-navigation` imports, all DB writes go through repositories, Unistyles `StyleSheet.create((theme) => …)` for styles, and run `npx tsc --noEmit` before committing.
