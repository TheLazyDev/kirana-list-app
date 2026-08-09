# Rename Order Label & Delete Drafts — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let users rename an order's label from both the Home screen (drafts) and the Order Detail screen, and let users delete drafts directly from the Home screen — without navigating to Order Detail.

**Architecture:** Extract the existing `NewListModal` into a shared `LabelModal` component that supports both `create` and `rename` modes. Add a × close icon to `DraftSwitcher` chips for multi-draft delete, a "Delete draft" button for the single-draft case, and long-press gestures on the switcher pills and single-label row to open the rename modal. Add a "Rename label" button to the Order Detail footer that opens the same shared `LabelModal`. All data-layer methods (`orderRepository.updateLabel`, `orderRepository.delete`) already exist — this is UI-only.

**Tech Stack:** React Native (Expo SDK 57), react-native-unistyles v3, `@shopify/flash-list`, `expo-haptics`, `Ionicons` from `@react-native-vector-icons/ionicons`.

## Global Constraints

- No `@react-navigation/*` imports — Expo Router only.
- Styles must use `StyleSheet.create((theme) => ...)` from `react-native-unistyles`. Do NOT use React Native's `StyleSheet.create` directly.
- DB writes go through repositories — `orderRepository.updateLabel()` and `orderRepository.delete()` already exist; do NOT add raw `db.*` calls in screens.
- No schema changes, no migrations, no repository changes.
- User-facing copy uses "label" (e.g. "Rename label"), never "list name" or "order name" — per `CONTEXT.md`.
- A label, once set, can be changed but NOT cleared — the rename modal rejects empty input (same as create).
- Delete confirm dialog: native `Alert`, title names the label (or "Delete this list?" if unlabeled), body states item count, `[Cancel, Delete]` buttons.
- Type-check gate: `npx tsc --noEmit` must pass clean before done.
- No test suite — verification is `npx tsc --noEmit` + manual boot on device/emulator.

## File Structure

| File | Action | Responsibility |
|---|---|---|
| `src/components/ui/LabelModal.tsx` | **Create** | Shared modal for create + rename label. Replaces `NewListModal` in index.tsx. |
| `src/app/(tabs)/index.tsx` | **Modify** | Wire `LabelModal`, add × to `DraftSwitcher`, add long-press rename, add single-draft delete button. Remove inline `NewListModal`. |
| `src/app/(modals)/order-detail.tsx` | **Modify** | Add "Rename label" button in footer + wire `LabelModal`. |

---

### Task 1: Create shared `LabelModal` component

**Files:**
- Create: `src/components/ui/LabelModal.tsx`

**Interfaces:**
- Produces: `LabelModal` component with props:
  ```ts
  {
    visible: boolean;
    mode: 'create' | 'rename';
    initialLabel?: string;        // pre-filled when mode='rename'
    onConfirm: (label: string) => void;
    onCancel: () => void;
  }
  ```

- [ ] **Step 1: Create `src/components/ui/LabelModal.tsx`**

  This is a generalization of the existing `NewListModal` (currently inline in `src/app/(tabs)/index.tsx` lines 31–80). The modal supports two modes:
  - `create` — title "New list", description about giving the list a label, confirm button "Create"
  - `rename` — title "Rename label", description about changing the label, confirm button "Save", input pre-filled with `initialLabel`

  Both modes reject empty input with the same `Alert.alert('Label required', ...)` guard.

  ```tsx
  import React, { useEffect, useState } from 'react';
  import { View, Text, TouchableOpacity, Alert, TextInput, Modal } from 'react-native';
  import { StyleSheet, useUnistyles } from 'react-native-unistyles';

  import { Button } from '@/components/ui/Button';

  export function LabelModal({
    visible,
    mode,
    initialLabel,
    onConfirm,
    onCancel,
  }: {
    visible: boolean;
    mode: 'create' | 'rename';
    initialLabel?: string;
    onConfirm: (label: string) => void;
    onCancel: () => void;
  }) {
    const { theme } = useUnistyles();
    const [label, setLabel] = useState(initialLabel ?? '');

    // Sync input when modal opens or initialLabel changes
    useEffect(() => {
      if (visible) setLabel(initialLabel ?? '');
    }, [visible, initialLabel]);

    const isRename = mode === 'rename';

    const handleConfirm = () => {
      if (!label.trim()) {
        Alert.alert(
          'Label required',
          'Enter a name for this list, e.g. "Main House" or "Parents".'
        );
        return;
      }
      onConfirm(label.trim());
      setLabel('');
    };

    const handleCancel = () => {
      setLabel('');
      onCancel();
    };

    return (
      <Modal visible={visible} transparent animationType="fade" onRequestClose={handleCancel}>
        <View style={stylesheet.modalOverlay}>
          <View style={stylesheet.modalCard}>
            <Text style={stylesheet.modalTitle}>
              {isRename ? 'Rename label' : 'New list'}
            </Text>
            <Text style={stylesheet.modalDesc}>
              {isRename
                ? 'Change the label for this list. You can update it at any time.'
                : 'Give this list a label so you can tell it apart from other lists for the same store this month.'}
            </Text>
            <TextInput
              style={stylesheet.modalInput}
              placeholder='e.g. "Main House" or "Parents"'
              placeholderTextColor={theme.colors.textFaint}
              value={label}
              onChangeText={setLabel}
              autoFocus
              autoCapitalize="words"
              onSubmitEditing={handleConfirm}
            />
            <View style={stylesheet.modalActions}>
              <Button label="Cancel" onPress={handleCancel} variant="ghost" style={{ flex: 1 }} />
              <Button
                label={isRename ? 'Save' : 'Create'}
                onPress={handleConfirm}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>
    );
  }

  const stylesheet = StyleSheet.create((theme) => ({
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.75)',
      justifyContent: 'center',
      paddingHorizontal: theme.spacing.xl,
    },
    modalCard: {
      backgroundColor: theme.colors.surface,
      borderRadius: theme.radius.xl,
      padding: theme.spacing.xl,
      gap: theme.spacing.sm,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    modalTitle: {
      fontSize: theme.fontSize.xl,
      fontWeight: theme.fontWeight.bold,
      color: theme.colors.textPrimary,
    },
    modalDesc: {
      fontSize: theme.fontSize.sm,
      color: theme.colors.textSecondary,
      lineHeight: 20,
    },
    modalInput: {
      height: 48,
      borderRadius: theme.radius.md,
      borderWidth: 1.5,
      borderColor: theme.colors.border,
      paddingHorizontal: theme.spacing.md,
      fontSize: theme.fontSize.base,
      color: theme.colors.textPrimary,
    },
    modalActions: {
      flexDirection: 'row',
      gap: theme.spacing.sm,
      marginTop: theme.spacing.xs,
    },
  }));
  ```

  Note: the styles are copied verbatim from the existing `NewListModal` styles in `index.tsx` (lines 841–878). They will be removed from `index.tsx` in Task 2.

- [ ] **Step 2: Verify it type-checks**

  Run: `npx tsc --noEmit`
  Expected: PASS (the component is not yet imported anywhere, but it must compile on its own).

- [ ] **Step 3: Commit**

  ```bash
  git add src/components/ui/LabelModal.tsx
  git commit -m "feat: add shared LabelModal component ✨"
  ```

---

### Task 2: Replace `NewListModal` with `LabelModal` in Home screen

**Files:**
- Modify: `src/app/(tabs)/index.tsx`

**Interfaces:**
- Consumes: `LabelModal` from `@/components/ui/LabelModal` (Task 1)
- Produces: Home screen uses `LabelModal` in `create` mode, with rename wiring added in Task 3.

- [ ] **Step 1: Add the import**

  At the top of `src/app/(tabs)/index.tsx`, alongside the other `@/components/ui` imports (around line 23–26), add:

  ```ts
  import { LabelModal } from '@/components/ui/LabelModal';
  ```

- [ ] **Step 2: Delete the inline `NewListModal` function**

  Remove the entire `NewListModal` function (lines 28–80 in `src/app/(tabs)/index.tsx`), including the section comment `// ─── New List Modal ───...` on line 28.

- [ ] **Step 3: Delete the `NewListModal` styles**

  In the `stylesheet` object (near line 840), remove these style keys that were only used by `NewListModal`: `modalOverlay`, `modalCard`, `modalTitle`, `modalDesc`, `modalInput`, `modalActions`. These now live in `LabelModal.tsx`.

- [ ] **Step 4: Replace the `<NewListModal>` usage with `<LabelModal>`**

  Find the usage near line 588:

  ```tsx
  <NewListModal
    visible={showNewListModal}
    onConfirm={handleCreateNewList}
    onCancel={() => setShowNewListModal(false)}
  />
  ```

  Replace with:

  ```tsx
  <LabelModal
    visible={showNewListModal}
    mode="create"
    onConfirm={handleCreateNewList}
    onCancel={() => setShowNewListModal(false)}
  />
  ```

- [ ] **Step 5: Verify it type-checks**

  Run: `npx tsc --noEmit`
  Expected: PASS — no references to `NewListModal` should remain.

- [ ] **Step 6: Commit**

  ```bash
  git add src/app/(tabs)/index.tsx
  git commit -m "refactor: replace NewListModal with LabelModal ♻️"
  ```

---

### Task 3: Add rename via long-press on Home screen

**Files:**
- Modify: `src/app/(tabs)/index.tsx`

**Interfaces:**
- Consumes: `LabelModal` (Task 1), `orderRepository.updateLabel` (exists)
- Produces: `onRename` callback on `DraftSwitcher`; rename modal state on `HomeScreen`.

- [ ] **Step 1: Add rename state to `HomeScreen`**

  Find the state declarations block (around line 272–276):

  ```ts
  const [activeDraftId, setActiveDraftId] = useState<string | null>(null);
  const [activeVendorId, setActiveVendorId] = useState<string | null>(null);
  const [showNewListModal, setShowNewListModal] = useState(false);
  const [showVendorPicker, setShowVendorPicker] = useState(false);
  const [showCopySheet, setShowCopySheet] = useState(false);
  const [showShareSheet, setShowShareSheet] = useState(false);
  ```

  Add two new state variables after `showShareSheet`:

  ```ts
  const [showRenameModal, setShowRenameModal] = useState(false);
  const [renameTargetId, setRenameTargetId] = useState<string | null>(null);
  ```

- [ ] **Step 2: Add the rename handler**

  After the `handleCreateNewList` handler (around line 341), add:

  ```ts
  const handleOpenRename = (draftId: string) => {
    setRenameTargetId(draftId);
    setShowRenameModal(true);
  };

  const handleRenameConfirm = async (label: string) => {
    if (!renameTargetId) return;
    await orderRepository.updateLabel(renameTargetId, label);
    setShowRenameModal(false);
    setRenameTargetId(null);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };
  ```

- [ ] **Step 3: Add `onRename` prop to `DraftSwitcher` and wire long-press**

  Update the `DraftSwitcher` function signature (lines 85–93) to accept `onRename`:

  ```ts
  function DraftSwitcher({
    drafts,
    activeDraftId,
    onSelect,
    onDelete,
    onRename,
  }: {
    drafts: OrderWithItems[];
    activeDraftId: string;
    onSelect: (id: string) => void;
    onDelete: (id: string) => void;
    onRename: (id: string) => void;
  }) {
  ```

  Then in the `renderItem` (lines 103–117), add `onLongPress` to the `TouchableOpacity` and a × close button. Replace the existing `renderItem` return block with:

  ```tsx
  return (
    <View style={stylesheet.switcherPillWrapper}>
      <TouchableOpacity
        onPress={() => onSelect(draft.id)}
        onLongPress={() => onRename(draft.id)}
        delayLongPress={400}
        activeOpacity={0.85}
        style={[stylesheet.switcherPill, active && stylesheet.switcherPillActive]}
      >
        <Text style={[stylesheet.switcherText, active && stylesheet.switcherTextActive]}>
          {draft.label ?? 'Default'}
        </Text>
        <Text style={[stylesheet.switcherCount, active && { color: theme.colors.primaryMuted }]}>
          {draft.items.length}
        </Text>
      </TouchableOpacity>
      <TouchableOpacity
        onPress={() => onDelete(draft.id)}
        style={stylesheet.switcherClose}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        <Ionicons name="close-circle" size={16} color={theme.colors.danger} />
      </TouchableOpacity>
    </View>
  );
  ```

  Note: `onDelete` is wired here but the handler is added in Task 4. The `onDelete` prop is declared in the signature now so we don't have to revisit `DraftSwitcher` twice.

- [ ] **Step 4: Wire `onRename` and `onDelete` (placeholder) at the call site**

  Find the `<DraftSwitcher>` usage (lines 453–458):

  ```tsx
  {drafts.length > 1 && activeDraft && (
    <DraftSwitcher
      drafts={drafts}
      activeDraftId={activeDraft.id}
      onSelect={setActiveDraftId}
    />
  )}
  ```

  Replace with:

  ```tsx
  {drafts.length > 1 && activeDraft && (
    <DraftSwitcher
      drafts={drafts}
      activeDraftId={activeDraft.id}
      onSelect={setActiveDraftId}
      onDelete={handleDeleteDraft}
      onRename={handleOpenRename}
    />
  )}
  ```

  `handleDeleteDraft` is added in Task 4. For now, add a temporary placeholder in the handlers area so it type-checks:

  ```ts
  // Placeholder — implemented in Task 4
  const handleDeleteDraft = (draftId: string) => { void draftId; };
  ```

- [ ] **Step 5: Add long-press rename to the single-label row**

  Find the single-label row (lines 461–467):

  ```tsx
  {activeDraft?.label && drafts.length === 1 && (
    <View style={stylesheet.labelRow}>
      <Ionicons name="home-outline" size={13} color={theme.colors.textMuted} />
      <Text style={stylesheet.labelText}>{activeDraft.label}</Text>
    </View>
  )}
  ```

  Replace the outer `<View>` with `<TouchableOpacity>` that opens rename on long-press:

  ```tsx
  {activeDraft && drafts.length === 1 && (
    <TouchableOpacity
      onLongPress={() => handleOpenRename(activeDraft.id)}
      delayLongPress={400}
      activeOpacity={0.85}
      style={stylesheet.labelRow}
    >
      <Ionicons name="home-outline" size={13} color={theme.colors.textMuted} />
      <Text style={stylesheet.labelText}>{activeDraft.label ?? 'Default'}</Text>
    </TouchableOpacity>
  )}
  ```

  Note the condition changed from `activeDraft?.label &&` to `activeDraft &&` — this makes the row visible even for unlabeled single drafts (shows "Default"), giving them a rename entry point too. This is intentional: the user may want to add a label to a previously-unlabeled draft.

- [ ] **Step 6: Add the rename `<LabelModal>` at the bottom of the JSX**

  After the existing `<LabelModal mode="create" ...>` (added in Task 2), add a second instance for rename:

  ```tsx
  <LabelModal
    visible={showRenameModal}
    mode="rename"
    initialLabel={drafts.find((d) => d.id === renameTargetId)?.label ?? ''}
    onConfirm={handleRenameConfirm}
    onCancel={() => {
      setShowRenameModal(false);
      setRenameTargetId(null);
    }}
  />
  ```

- [ ] **Step 7: Add the `switcherPillWrapper` and `switcherClose` styles**

  In the `stylesheet` object, after the `switcherCount` style (around line 700), add:

  ```ts
  switcherPillWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: theme.spacing.xs,
  },
  switcherClose: {
    marginLeft: -4,
    padding: 2,
  },
  ```

- [ ] **Step 8: Verify it type-checks**

  Run: `npx tsc --noEmit`
  Expected: PASS.

- [ ] **Step 9: Commit**

  ```bash
  git add src/app/(tabs)/index.tsx
  git commit -m "feat: add rename label via long-press on home ✏️"
  ```

---

### Task 4: Add draft delete with confirm dialog on Home screen

**Files:**
- Modify: `src/app/(tabs)/index.tsx`

**Interfaces:**
- Consumes: `orderRepository.delete` (exists), `DraftSwitcher` `onDelete` prop (Task 3)
- Produces: `handleDeleteDraft` handler used by both the switcher × and the single-draft delete button.

- [ ] **Step 1: Replace the placeholder `handleDeleteDraft` with the real implementation**

  Find the placeholder from Task 3 Step 4:

  ```ts
  // Placeholder — implemented in Task 4
  const handleDeleteDraft = (draftId: string) => { void draftId; };
  ```

  Replace with:

  ```ts
  const handleDeleteDraft = (draftId: string) => {
    const draft = drafts.find((d) => d.id === draftId);
    if (!draft) return;
    const title = draft.label
      ? `Delete "${draft.label}"?`
      : 'Delete this list?';
    const body = `This list has ${draft.items.length} item${draft.items.length === 1 ? '' : 's'} and cannot be undone.`;
    Alert.alert(title, body, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await orderRepository.delete(draftId);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        },
      },
    ]);
  };
  ```

  Note: no explicit `setActiveDraftId(null)` — the existing `activeDraft` resolver (lines 314–322) falls back to `drafts[0]` or `null` automatically after the live query re-runs.

- [ ] **Step 2: Add the single-draft "Delete draft" button**

  Find the "Create new list for this month" button (lines 501–505):

  ```tsx
  {/* New list button — shown whenever a store is available */}
  <TouchableOpacity onPress={() => setShowNewListModal(true)} style={stylesheet.newListBtn}>
    <Ionicons name="add-circle-outline" size={18} color={theme.colors.primary} />
    <Text style={stylesheet.newListText}>Create new list for this month</Text>
  </TouchableOpacity>
  ```

  After that block, add the single-draft delete button (only visible when exactly one draft exists):

  ```tsx
  {/* Delete draft — shown only when exactly one draft exists (multi-draft delete uses × on chips) */}
  {drafts.length === 1 && activeDraft && (
    <TouchableOpacity
      onPress={() => handleDeleteDraft(activeDraft.id)}
      style={stylesheet.deleteDraftBtn}
    >
      <Ionicons name="trash-outline" size={16} color={theme.colors.danger} />
      <Text style={stylesheet.deleteDraftText}>Delete this draft</Text>
    </TouchableOpacity>
  )}
  ```

- [ ] **Step 3: Add the `deleteDraftBtn` and `deleteDraftText` styles**

  In the `stylesheet` object, after `newListText` (around line 741), add:

  ```ts
  deleteDraftBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    paddingHorizontal: theme.spacing.base,
    paddingVertical: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
  },
  deleteDraftText: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.danger,
    fontWeight: theme.fontWeight.medium,
  },
  ```

- [ ] **Step 4: Verify it type-checks**

  Run: `npx tsc --noEmit`
  Expected: PASS.

- [ ] **Step 5: Commit**

  ```bash
  git add src/app/(tabs)/index.tsx
  git commit -m "feat: add delete draft with confirm on home 🗑️"
  ```

---

### Task 5: Add rename to Order Detail screen

**Files:**
- Modify: `src/app/(modals)/order-detail.tsx`

**Interfaces:**
- Consumes: `LabelModal` from `@/components/ui/LabelModal` (Task 1), `orderRepository.updateLabel` (exists)

- [ ] **Step 1: Add imports**

  At the top of `src/app/(modals)/order-detail.tsx`, add `LabelModal` to the imports. After line 17 (`import { BottomSheet } ...`), add:

  ```ts
  import { LabelModal } from '@/components/ui/LabelModal';
  ```

- [ ] **Step 2: Add rename state**

  Find the state declarations (line 23):

  ```ts
  const [showShareSheet, setShowShareSheet] = useState(false);
  ```

  Add after it:

  ```ts
  const [showRenameModal, setShowRenameModal] = useState(false);
  ```

- [ ] **Step 3: Add the rename handler**

  After the `handleMarkAsSent` handler (around line 102), add:

  ```ts
  const handleRenameConfirm = async (label: string) => {
    await orderRepository.updateLabel(order.id, label);
    setShowRenameModal(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };
  ```

- [ ] **Step 4: Add the "Rename label" button to the footer**

  Find the footer (lines 214–240). The footer currently has a status-actions row and a "Delete order" button. Add a "Rename label" button between the status row and the delete button.

  Find this section:

  ```tsx
  <View style={[stylesheet.footer, { paddingBottom: insets.bottom + 16 }]}>
    {order.status !== 'delivered' && (
      <View style={stylesheet.footerRow}>
        {/* ... status buttons ... */}
      </View>
    )}
    <Button label="Delete order" onPress={handleDelete} variant="danger" fullWidth size="sm" />
  </View>
  ```

  Insert the rename button before the delete button:

  ```tsx
    <Button
      label="Rename label"
      onPress={() => setShowRenameModal(true)}
      variant="secondary"
      fullWidth
      size="sm"
      icon={<Ionicons name="create-outline" size={15} color={theme.colors.textSecondary} />}
    />
    <Button label="Delete order" onPress={handleDelete} variant="danger" fullWidth size="sm" />
  ```

- [ ] **Step 5: Add the `<LabelModal>` to the JSX**

  After the `BottomSheet` closing tag (line 261, `</BottomSheet>`), add:

  ```tsx
  <LabelModal
    visible={showRenameModal}
    mode="rename"
    initialLabel={order.label ?? ''}
    onConfirm={handleRenameConfirm}
    onCancel={() => setShowRenameModal(false)}
  />
  ```

- [ ] **Step 6: Verify it type-checks**

  Run: `npx tsc --noEmit`
  Expected: PASS.

- [ ] **Step 7: Commit**

  ```bash
  git add src/app/(modals)/order-detail.tsx
  git commit -m "feat: add rename label to order detail ✏️"
  ```

---

### Task 6: Final verification

**Files:**
- None (verification only)

- [ ] **Step 1: Run full type-check**

  Run: `npx tsc --noEmit`
  Expected: PASS with zero errors.

- [ ] **Step 2: Boot the app and manually verify**

  Run: `pnpm start` (then press `a` for Android or `i` for iOS, or scan the QR in Expo Go).

  Verify the following flows:

  **Rename (Home, multi-draft):**
  1. Create 2+ drafts for the same vendor this month (tap "Create new list for this month" twice with different labels).
  2. Long-press a switcher chip → "Rename label" modal opens with the current label pre-filled.
  3. Change the label, tap "Save" → chip text updates.
  4. Try submitting empty → "Label required" alert appears.

  **Rename (Home, single-draft):**
  1. With one draft remaining, long-press the label row (shows "Default" if unlabeled) → rename modal opens.
  2. Add a label to a previously-unlabeled draft → row updates from "Default" to the new label.

  **Rename (Order Detail):**
  1. Open any order from History → tap "Rename label" in footer → modal opens pre-filled.
  2. Save → header title updates (`· {newlabel}`).

  **Delete (Home, multi-draft):**
  1. With 2+ drafts, tap the × on a chip → confirm dialog appears with label name and item count.
  2. Tap "Delete" → draft disappears, active selection falls to the next available draft.
  3. Tap "Cancel" → nothing changes.

  **Delete (Home, single-draft):**
  1. With exactly one draft, "Delete this draft" button appears below "Create new list for this month".
  2. Tap it → confirm dialog ("Delete this list?" since unlabeled, or `Delete "{label}"?`).
  3. Delete → home shows empty state ("No list yet").

- [ ] **Step 3: Final commit if any fixes were needed**

  If the manual verification surfaced any issues, fix them and commit:

  ```bash
  git add -A
  git commit -m "fix: address verification issues from manual testing 🐛"
  ```

  If no fixes were needed, no commit — the plan is complete.
