# KiranaList

A React Native app for managing monthly grocery lists sent to your local general store (kirana dukaan). Built for Android using the latest 2026 standards.

---

## Stack

| Concern | Library | Version | Why |
|---|---|---|---|
| Framework | Expo SDK | ~56.0.5 | New Architecture only; Hermes v1 default; faster builds |
| Runtime | React Native | 0.86.0 | Ships with SDK 56 |
| Runtime | React | 19.2.3 | Ships with SDK 56 |
| Routing | Expo Router | ~56.2.7 | File-based, typed routes. **No longer depends on @react-navigation/***: forked its own navigation primitives in SDK 56 |
| State | Zustand | ^5.0.3 | No boilerplate, hooks-first |
| Persistence | react-native-mmkv | ^3.1.0 | 30× faster than AsyncStorage, synchronous |
| Lists | @shopify/flash-list | 2.0.2 | Performant, New Architecture native |
| Animations | react-native-reanimated | 4.4.1 | New Architecture only; uses `scheduleOnRN` not `runOnJS` |
| Worklets | react-native-worklets | 0.9.2 | Required peer dep for Reanimated v4 |
| Icons | @expo/vector-icons | ^15.0.2 | Deprecated in SDK 56 in favour of `@react-native-vector-icons/*` — works fine for now |
| Haptics | expo-haptics | ~56.0.3 | Tactile feedback on actions |

## Project Structure

```
src/
├── app/                        # Expo Router file-based routes
│   ├── _layout.tsx             # Root Stack (fonts, providers, splash)
│   ├── (tabs)/
│   │   ├── _layout.tsx         # Bottom tab bar
│   │   ├── index.tsx           # Home — current month's draft
│   │   ├── history.tsx         # All past orders
│   │   ├── stores.tsx          # Vendor management
│   │   └── settings.tsx        # Reminders, defaults, premium
│   └── (modals)/
│       ├── add-item.tsx        # Add/edit grocery item (formSheet)
│       ├── add-vendor.tsx      # Add vendor (formSheet)
│       └── order-detail.tsx    # Full order view (card push)
├── components/
│   └── ui/
│       ├── Button.tsx
│       ├── Badges.tsx          # CategoryPill, StatusBadge, EmptyState
│       ├── BottomSheet.tsx     # Reanimated-powered sheet
│       └── FormFields.tsx      # Field, UnitPicker, CategoryPicker
├── store/
│   ├── index.ts                # Zustand store (vendors + orders + settings)
│   └── storage.ts              # MMKV adapter
├── theme/
│   └── index.ts                # Colors, typography, spacing, category meta
├── types/
│   └── index.ts                # All TypeScript interfaces
└── utils/
    └── index.ts                # WhatsApp formatter, date helpers, stats
```

## Setup

```bash
# Install dependencies
npm install

# Run on Android
npm run android

# Build APK for testing
eas build --platform android --profile preview
```

> Requires Node 20+, Expo CLI, and Android Studio (or a physical device with USB debugging).

---

## Key Features

### Free
- Add unlimited stores with WhatsApp numbers
- Monthly draft list with category tagging
- **"Copy from last month"** — carry forward items with quantity delta view
- Check off items as they're verified on delivery
- Category filter + search on the item list
- 3 WhatsApp message formats (grouped, simple, numbered)
- Full order history with status tracking (Draft → Sent → Partial → Delivered)
- Monthly reminder setup (day + time)

### Premium (planned)
| Feature | Why users would pay |
|---|---|
| Smart quantity suggestions | AI/history-based "you usually order 3kg in December" |
| Price per item + monthly spend total | Budget tracking — high-value for households |
| Multiple list templates | Festive list, Wedding list, Hostel list |
| PDF/Excel export | Shareable outside WhatsApp |
| Delivery confirmation tracking | Mark individual items as missing |
| WhatsApp reply parsing | Paste store's reply, auto-mark what's coming |
| Multiple stores with separate lists | Power users with 2–3 vendors |
| Cloud backup + restore | Phone change safety |
| Spending trends (monthly chart) | Analytics across 12 months |

---

## What makes this different from Listonic / Bring / OurGroceries

Every existing app is designed for **you to shop at a store**. KiranaList is designed for **dispatching a list to a vendor** who fulfils your order — a fundamentally different workflow common across India and similar markets. The key gaps filled:

1. **Vendor contacts** — saved store with phone, WhatsApp format preference
2. **Monthly cadence** — draft per month, copy-forward with delta view
3. **Order history per vendor** — track what was sent, when, and whether delivered
4. **Zero data selling** — fully offline, no ads, no account required
