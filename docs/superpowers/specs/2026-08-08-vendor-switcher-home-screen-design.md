# Vendor Switcher on Home Screen

**Date:** 2026-08-08  
**Status:** Approved  

## Problem

The Home screen hard-codes the active vendor to `settings.defaultVendorId ?? allVendors[0]`. The vendor name is displayed as static text. There is no way to switch vendors on the Home screen — users with multiple stores must navigate to the Stores tab and change the default vendor before they can build an order for a different store.

## Goal

Let users pick which vendor's order they are working on directly from the Home screen, without leaving the tab or changing the persistent default setting.

## Decisions

- **Persistence:** Session-only. Switching vendors on Home does not update `defaultVendorId` in settings. The Stores tab remains the sole owner of the persistent default.
- **Pattern:** Tappable vendor eyebrow chip in the header (Option A). Not a pill switcher row, not a FAB/icon button.
- **Single-vendor users:** No change — the eyebrow renders as plain `Text` when `allVendors.length === 1`.

## Architecture

### State

Add to `HomeScreen`:

```ts
const [activeVendorId, setActiveVendorId] = useState<string | null>(
  settings.defaultVendorId ?? allVendors[0]?.id ?? null
);
```

Replace the current derived constant:

```ts
// BEFORE
const vendor = allVendors.find((v) => v.id === settings.defaultVendorId) ?? allVendors[0];

// AFTER
const vendor = allVendors.find((v) => v.id === activeVendorId) ?? allVendors[0];
```

Guard against stale vendor ID (vendor deleted while app is open):

```ts
useEffect(() => {
  if (!allVendors.find((v) => v.id === activeVendorId)) {
    setActiveVendorId(settings.defaultVendorId ?? allVendors[0]?.id ?? null);
  }
}, [allVendors]);
```

Reset draft selection when vendor changes:

```ts
// In the handler that calls setActiveVendorId:
setActiveVendorId(id);
setActiveDraftId(null);   // let draft query re-resolve to first draft of new vendor
```

### New component: `VendorPickerSheet`

A local component in `index.tsx`, following the same pattern as `NewListModal` and `DraftSwitcher`.

```
Props:
  visible: boolean
  vendors: Vendor[]
  activeVendorId: string | null
  onSelect: (id: string) => void
  onClose: () => void
```

Renders a `BottomSheet` (from `@/components/ui/BottomSheet`) with:
- Title: "Switch store"
- A `FlashList` of vendor rows
  - Each row: store name (left) + checkmark icon (right) when active
  - Tapping a row calls `onSelect(vendor.id)` then `onClose()`

### Header UI change

```tsx
// BEFORE — static text eyebrow
<Text style={stylesheet.headerEyebrow}>{vendor?.name}</Text>

// AFTER — tappable only when multiple vendors
{allVendors.length > 1 ? (
  <TouchableOpacity
    onPress={() => setShowVendorPicker(true)}
    style={stylesheet.vendorChip}
  >
    <Text style={stylesheet.headerEyebrow}>{vendor?.name}</Text>
    <Ionicons name="chevron-down" size={12} color={theme.colors.textMuted} />
  </TouchableOpacity>
) : (
  <Text style={stylesheet.headerEyebrow}>{vendor?.name}</Text>
)}
```

Add `showVendorPicker: boolean` state and wire `VendorPickerSheet` into the render tree alongside `NewListModal` and `CopyFromOrderSheet`.

Add `vendorChip` style: `flexDirection: 'row'`, `alignItems: 'center'`, `gap: 4`.

### Files changed

| File | Change |
|---|---|
| `src/app/(tabs)/index.tsx` | Add `activeVendorId` state, `VendorPickerSheet` component, tappable header eyebrow, stale-vendor guard |

No schema changes. No repository changes. No new files.

## Error handling

- If `allVendors` becomes empty (last vendor deleted), the existing "Add your first store" empty-state branch covers it — no change needed.
- If the active vendor is deleted, the `useEffect` guard resets to the new default/first vendor automatically.

## Out of scope

- Persisting the active vendor across restarts
- Showing cross-vendor drafts on a single screen
- Changing the default vendor from the Home screen
