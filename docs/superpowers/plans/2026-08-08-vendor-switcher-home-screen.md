# Vendor Switcher — Home Screen Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the vendor eyebrow on the Home screen tappable so users can switch between stores without leaving the tab or changing the persistent default.

**Architecture:** Add `activeVendorId` local state to `HomeScreen`, replace the derived `vendor` constant with a state-driven lookup, add a `VendorPickerSheet` bottom-sheet component inside `index.tsx`, and make the header eyebrow conditionally tappable when `allVendors.length > 1`.

**Tech Stack:** React Native (Expo SDK 57), react-native-unistyles v3, existing `BottomSheet` component (`@/components/ui/BottomSheet`), `FlashList` from `@shopify/flash-list`.

## Global Constraints

- No `@react-navigation/*` imports — Expo Router only.
- Styles must use `StyleSheet.create((theme) => ...)` from `react-native-unistyles`. Do NOT use React Native's `StyleSheet.create` directly.
- All DB reads go through live queries; no raw `db.*` calls added in screens.
- No schema changes, no repository changes, no new files.
- Single file changed: `src/app/(tabs)/index.tsx`.
- Type-check gate: `npx tsc --noEmit` must pass clean before done.

---

### Task 1: Add `activeVendorId` state and replace the derived vendor constant

**Files:**
- Modify: `src/app/(tabs)/index.tsx` (HomeScreen function body, ~lines 239–258)

**Interfaces:**
- Produces: `activeVendorId: string | null` state, `vendor` resolved from that state.

- [ ] **Step 1: Open the file and locate the HomeScreen function body**

  In `src/app/(tabs)/index.tsx`, find the block starting at roughly line 239:

  ```ts
  const [activeDraftId, setActiveDraftId] = useState<string | null>(null);
  const [showNewListModal, setShowNewListModal] = useState(false);
  const [showCopySheet, setShowCopySheet] = useState(false);
  const [pastOrders, setPastOrders] = useState<OrderWithItems[]>([]);
  const [activeFilter, setActiveFilter] = useState<Category | 'All'>('All');
  const [search, setSearch] = useState('');

  // Live vendor query
  const { data: allVendors = [] } = useLiveQuery(
    db.select().from(vendors).orderBy(vendors.createdAt)
  );
  const vendor = allVendors.find((v) => v.id === settings.defaultVendorId) ?? allVendors[0];
  ```

- [ ] **Step 2: Replace that block with the new stateful version**

  ```ts
  const [activeDraftId, setActiveDraftId] = useState<string | null>(null);
  const [activeVendorId, setActiveVendorId] = useState<string | null>(null);
  const [showNewListModal, setShowNewListModal] = useState(false);
  const [showVendorPicker, setShowVendorPicker] = useState(false);
  const [showCopySheet, setShowCopySheet] = useState(false);
  const [pastOrders, setPastOrders] = useState<OrderWithItems[]>([]);
  const [activeFilter, setActiveFilter] = useState<Category | 'All'>('All');
  const [search, setSearch] = useState('');

  // Live vendor query
  const { data: allVendors = [] } = useLiveQuery(
    db.select().from(vendors).orderBy(vendors.createdAt)
  );

  // Initialise / guard activeVendorId whenever the vendor list changes
  useEffect(() => {
    const preferred = settings.defaultVendorId ?? allVendors[0]?.id ?? null;
    const stillExists = allVendors.some((v) => v.id === activeVendorId);
    if (!stillExists) setActiveVendorId(preferred);
  }, [allVendors]);

  const vendor = allVendors.find((v) => v.id === activeVendorId) ?? allVendors[0];
  ```

  `useEffect` is already imported from React. No additional imports needed.

- [ ] **Step 3: Verify the app still type-checks**

  ```bash
  cd /Users/avanest/Projects/kirana-list-app && npx tsc --noEmit 2>&1 | head -40
  ```

  Expected: zero errors (or the same pre-existing errors as before — none should be new).

- [ ] **Step 4: Commit**

  ```bash
  cd /Users/avanest/Projects/kirana-list-app
  git add src/app/\(tabs\)/index.tsx
  git commit -m "feat(home): add activeVendorId state, replace derived vendor constant"
  ```

---

### Task 2: Add `VendorPickerSheet` component

**Files:**
- Modify: `src/app/(tabs)/index.tsx` — add a new local component above `HomeScreen`

**Interfaces:**
- Consumes: `BottomSheet` from `@/components/ui/BottomSheet`, `FlashList`, `Vendor` type from `@/db`, `Ionicons`, `StyleSheet`/`useUnistyles` from `react-native-unistyles`.
- Produces: `VendorPickerSheet` component.

- [ ] **Step 1: Inspect `BottomSheet` component signature**

  Read `src/components/ui/BottomSheet.tsx` to confirm props. Expected: `{ visible, onClose, snapTo?, children }`.

- [ ] **Step 2: Add the `VendorPickerSheet` component**

  Place it in `index.tsx` just above the `HomeScreen` export (after `DraftSwitcher`, before `HomeScreen`). Add this block:

  ```tsx
  // ─── Vendor Picker Sheet ──────────────────────────────────────────────────────
  // Opens from the tappable vendor eyebrow when multiple stores exist.

  function VendorPickerSheet({
    visible,
    vendors: vendorList,
    activeVendorId,
    onSelect,
    onClose,
  }: {
    visible: boolean;
    vendors: import('@/db').Vendor[];
    activeVendorId: string | null;
    onSelect: (id: string) => void;
    onClose: () => void;
  }) {
    const { theme } = useUnistyles();
    return (
      <BottomSheet visible={visible} onClose={onClose} snapTo="50%">
        <Text style={stylesheet.sheetTitle}>Switch store</Text>
        <FlashList
          data={vendorList}
          keyExtractor={(v) => v.id}
          estimatedItemSize={56}
          renderItem={({ item }) => {
            const active = item.id === activeVendorId;
            return (
              <TouchableOpacity
                onPress={() => { onSelect(item.id); onClose(); }}
                style={stylesheet.vendorPickerRow}
              >
                <Text style={[stylesheet.vendorPickerName, active && { color: theme.colors.primary }]}>
                  {item.name}
                </Text>
                {active && (
                  <Ionicons name="checkmark" size={18} color={theme.colors.primary} />
                )}
              </TouchableOpacity>
            );
          }}
        />
      </BottomSheet>
    );
  }
  ```

  Note: `stylesheet` is shared across all components in this file — the styles will be added in Task 3.

- [ ] **Step 3: Verify the app type-checks**

  ```bash
  cd /Users/avanest/Projects/kirana-list-app && npx tsc --noEmit 2>&1 | head -40
  ```

  Expected: zero new errors.

- [ ] **Step 4: Commit**

  ```bash
  cd /Users/avanest/Projects/kirana-list-app
  git add src/app/\(tabs\)/index.tsx
  git commit -m "feat(home): add VendorPickerSheet local component"
  ```

---

### Task 3: Add styles for `VendorPickerSheet` and the tappable vendor chip

**Files:**
- Modify: `src/app/(tabs)/index.tsx` — the `StyleSheet.create` call at the bottom of the file

**Interfaces:**
- Produces: `stylesheet.sheetTitle`, `stylesheet.vendorPickerRow`, `stylesheet.vendorPickerName`, `stylesheet.vendorChip` styles.

- [ ] **Step 1: Find the stylesheet definition**

  Scroll to the bottom of `index.tsx` and find the `const stylesheet = StyleSheet.create((theme) => ({` block.

- [ ] **Step 2: Add the new style rules**

  Inside the `StyleSheet.create` callback, append these entries before the closing `}));`:

  ```ts
  // ── Vendor Picker Sheet styles ──────────────────────────────────────────
  sheetTitle: {
    fontSize: theme.fontSize.lg,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.text,
    paddingHorizontal: theme.spacing[4],
    paddingBottom: theme.spacing[3],
  },
  vendorPickerRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    paddingHorizontal: theme.spacing[4],
    paddingVertical: theme.spacing[4],
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  vendorPickerName: {
    fontSize: theme.fontSize.md,
    color: theme.colors.text,
    fontWeight: theme.fontWeight.medium,
  },
  // ── Header vendor chip (tappable when multiple vendors) ─────────────────
  vendorChip: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 4,
  },
  ```

  > **How to find existing token names:** look at nearby style entries in the same file (e.g. `headerEyebrow`, `headerTitle`) to see which `theme.*` tokens are already used. Match that pattern.

- [ ] **Step 3: Verify type-check**

  ```bash
  cd /Users/avanest/Projects/kirana-list-app && npx tsc --noEmit 2>&1 | head -40
  ```

  Expected: zero new errors.

- [ ] **Step 4: Commit**

  ```bash
  cd /Users/avanest/Projects/kirana-list-app
  git add src/app/\(tabs\)/index.tsx
  git commit -m "feat(home): add vendor picker and chip styles"
  ```

---

### Task 4: Make the header eyebrow tappable and wire `VendorPickerSheet` into the render tree

**Files:**
- Modify: `src/app/(tabs)/index.tsx` — the render section of `HomeScreen`

**Interfaces:**
- Consumes: `activeVendorId`, `showVendorPicker`, `setActiveVendorId`, `setShowVendorPicker`, `setActiveDraftId`, `allVendors`, `vendor`, `VendorPickerSheet`.

- [ ] **Step 1: Replace the static vendor eyebrow with the tappable chip**

  Find this block in the `HomeScreen` render (around line 381–387):

  ```tsx
  {/* Header */}
  <View style={stylesheet.header}>
    <View>
      <Text style={stylesheet.headerEyebrow}>{vendor?.name}</Text>
      <Text style={stylesheet.headerTitle}>{monthLabel(month, year)}</Text>
    </View>
    {activeDraft && <StatusBadge status={activeDraft.status} />}
  </View>
  ```

  Replace with:

  ```tsx
  {/* Header */}
  <View style={stylesheet.header}>
    <View>
      {allVendors.length > 1 ? (
        <TouchableOpacity
          onPress={() => setShowVendorPicker(true)}
          style={stylesheet.vendorChip}
          hitSlop={{ top: 8, bottom: 8, left: 0, right: 8 }}
        >
          <Text style={stylesheet.headerEyebrow}>{vendor?.name}</Text>
          <Ionicons name="chevron-down" size={12} color={theme.colors.textMuted} />
        </TouchableOpacity>
      ) : (
        <Text style={stylesheet.headerEyebrow}>{vendor?.name}</Text>
      )}
      <Text style={stylesheet.headerTitle}>{monthLabel(month, year)}</Text>
    </View>
    {activeDraft && <StatusBadge status={activeDraft.status} />}
  </View>
  ```

- [ ] **Step 2: Wire `VendorPickerSheet` into the render tree**

  Find where `NewListModal` and `CopyFromOrderSheet` are rendered (near the bottom of the `HomeScreen` return, after the `FlashList`). Add `VendorPickerSheet` alongside them:

  ```tsx
  <VendorPickerSheet
    visible={showVendorPicker}
    vendors={allVendors}
    activeVendorId={activeVendorId}
    onSelect={(id) => {
      setActiveVendorId(id);
      setActiveDraftId(null);
    }}
    onClose={() => setShowVendorPicker(false)}
  />
  ```

- [ ] **Step 3: Final type-check**

  ```bash
  cd /Users/avanest/Projects/kirana-list-app && npx tsc --noEmit 2>&1
  ```

  Expected: no errors.

- [ ] **Step 4: Manual smoke-test checklist**

  Boot the app (`pnpm start` or run on device/simulator). With **one vendor**:
  - [ ] Vendor eyebrow is plain text, not tappable.

  Add a second vendor in the Stores tab. Return to Home:
  - [ ] Vendor eyebrow shows a chevron-down icon.
  - [ ] Tapping opens "Switch store" bottom sheet.
  - [ ] Tapping a different vendor closes the sheet and updates the eyebrow name.
  - [ ] The items list now shows drafts for the newly selected vendor.
  - [ ] Tapping the active vendor (checkmark) closes the sheet with no change.

  Delete the second vendor. Return to Home:
  - [ ] Reverts to plain-text eyebrow, no crash.

- [ ] **Step 5: Final commit**

  ```bash
  cd /Users/avanest/Projects/kirana-list-app
  git add src/app/\(tabs\)/index.tsx
  git commit -m "feat(home): tappable vendor eyebrow with VendorPickerSheet switcher"
  ```
