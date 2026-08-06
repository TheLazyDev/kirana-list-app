# KiranaList Dependency Upgrade Spec

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bring every dependency in `package.json` to its latest stable release, with all breaking-change migrations applied, producing a codebase that type-checks clean, builds via EAS, and boots on device with existing flows intact.

**Architecture:** Three staged passes — (1) SDK-coupled native libraries, (2) Drizzle verification (no changes), (3) uncoupled leaf libraries — each followed by a verification checkpoint. One config change (app.json plugin). The Expo SDK 57 baseline (RN 0.86 / React 19.2.3) is already applied; this spec covers the remaining library version decisions resolved in wayfinder tickets 03, 05, 06, and 11.

**Tech Stack:** Expo SDK 57, React Native 0.86, React 19.2.3, Hermes v1, New Architecture only, Drizzle ORM 1.0.0-rc.4, expo-sqlite, react-native-unistyles v3, Zustand v5, react-native-mmkv, @shopify/flash-list v2, TypeScript.

## Global Constraints

- **Version policy:** everything to latest stable. No betas or RCs — with one documented exception: `drizzle-orm`/`drizzle-kit` remain on `1.0.0-rc.4` because no 1.0 stable exists and 0.x stable cannot support the v2 API the code uses (ticket 11).
- **Done bar (per stage):** `npx tsc --noEmit` clean + `pnpm build:android` (EAS preview) succeeds + app boots on device/emulator with existing feature flows intact.
- **No @react-navigation imports** — Expo Router SDK 56+ has its own primitives.
- **DB writes go through repositories** — never raw Drizzle in screens.
- **Styles:** use `StyleSheet.create((theme) => ...)` from `react-native-unistyles`. Import raw tokens from `src/theme/tokens.ts` for non-style contexts.
- **MMKV/Zustand:** only app-level settings in Zustand. Orders/vendors/items live in SQLite.
- **On-device data:** throwaway — wipe OK. No data-preservation concern.
- **Package manager:** pnpm.
- **Path alias:** `@/` resolves to `src/`.

---

## File Structure

| File | Responsibility | Change type |
|---|---|---|
| `package.json` | All dependency pins | Modify (version bumps) |
| `app.json` | Expo config + plugins | Modify (add vector-icons plugin) |
| `src/store/storage.ts` | MMKV storage adapter for Zustand | Modify (v3→v4 API: 3 lines) |
| `src/app/_layout.tsx` | Root layout (GestureHandlerRootView) | No change (v3 compatible) |
| `src/app/(tabs)/index.tsx` | Home screen (uses Ionicons) | Modify (import path) |
| `src/app/(tabs)/history.tsx` | History screen (uses Ionicons) | Modify (import path) |
| `src/app/(tabs)/stores.tsx` | Stores screen (uses Ionicons) | Modify (import path) |
| `src/app/(tabs)/settings.tsx` | Settings screen (uses Ionicons) | Modify (import path) |
| `src/app/(tabs)/_layout.tsx` | Tab bar layout (uses Ionicons) | Modify (import path) |
| `src/app/(modals)/order-detail.tsx` | Order detail modal (uses Ionicons) | Modify (import path) |
| `src/app/(modals)/add-item.tsx` | Add item modal (uses Ionicons) | Modify (import path) |
| `src/app/(modals)/add-vendor.tsx` | Add vendor modal (uses Ionicons) | Modify (import path) |
| `src/components/ui/FormFields.tsx` | Form field components (uses Ionicons) | Modify (import path) |
| `babel.config.js` | Babel presets + plugins | No change |
| `metro.config.js` | Metro config | No change |
| `tsconfig.json` | TypeScript config | No change (already TS 7 compatible) |
| `src/db/schema.ts` | Drizzle schema + relations | No change (v2 migration already done) |
| `src/db/client.ts` | Drizzle client instance | No change |
| `src/db/repositories/*.ts` | DB repositories | No change |

---

## Stage 1: SDK-Coupled Native Libraries

**Source:** Ticket 03 resolution. Target SDK 57 (no SDK 58 exists).

### Task 1: Bump trivial SDK-coupled libraries via `expo install --fix`

**Files:**
- Modify: `package.json` (version pins)

**Interfaces:**
- Consumes: Expo SDK 57 already applied (ticket 02)
- Produces: All `expo-*` + `react-native-reanimated` + `react-native-screens` + `react-native-safe-area-context` at latest SDK-57-compatible stable

These are patch/minor bumps within the SDK 57 line. No breaking changes, no app-code changes.

Target versions (verified via `npm view` on 2026-08-06):

| Library | Current | Target |
|---|---|---|
| `react-native-reanimated` | 4.5.0 | 4.5.3 |
| `react-native-screens` | 4.26.2 | 4.26.2 (already current) |
| `react-native-safe-area-context` | 5.7.0 | 5.8.1 |
| `expo` | 57.0.8 | 57.0.11 |
| `expo-dev-client` | 57.0.9 | 57.0.10 |
| `expo-font` | 57.0.1 | 57.0.1 (current) |
| `expo-haptics` | 57.0.1 | 57.0.1 (current) |
| `expo-linking` | 57.0.4 | 57.0.5 |
| `expo-notifications` | 57.0.7 | 57.0.9 |
| `expo-router` | 57.0.8 | 57.0.11 |
| `expo-splash-screen` | 57.0.5 | 57.0.5 (current) |
| `expo-sqlite` | 57.0.1 | 57.0.1 (current) |
| `expo-status-bar` | 57.0.1 | 57.0.1 (current) |

- [ ] **Step 1: Run expo install --fix**

```bash
npx expo install --fix
```

This resolves all SDK-coupled packages to their correct SDK 57 versions. Review the output to confirm the versions match the table above.

- [ ] **Step 2: Verify type-check**

Run: `npx tsc --noEmit`
Expected: No new errors (existing Unistyles/FlashList errors from other stages may still be present — those are addressed in Stage 3).

- [ ] **Step 3: Commit**

```bash
git add package.json pnpm-lock.yaml
git commit -m "chore: bump expo-* and RN coupled libs to latest SDK 57 stable

reanimated 4.5.0->4.5.3, safe-area-context 5.7.0->5.8.1, expo 57.0.8->57.0.11,
expo-router 57.0.8->57.0.11, expo-notifications 57.0.7->57.0.9, others patch.

Generated with [Devin](https://devin.ai)

Co-Authored-By: Devin <158243242+devin-ai-integration[bot]@users.noreply.github.com>"
```

---

### Task 2: Bump react-native-gesture-handler to v3.1.0

**Files:**
- Modify: `package.json` (version pin)

**Interfaces:**
- Consumes: Nothing new
- Produces: `react-native-gesture-handler` at v3.1.0

The project uses only `GestureHandlerRootView` (in `src/app/_layout.tsx`), which is unchanged in v3 — not in the renamed/deprecated/legacy tables. No code changes. v3.1.0 is latest stable, supports RN 0.84+ (RN 0.86 exceeds this).

- [ ] **Step 1: Install v3.1.0**

```bash
pnpm add react-native-gesture-handler@3.1.0
```

- [ ] **Step 2: Verify no code changes needed**

Confirm `src/app/_layout.tsx` still imports `GestureHandlerRootView` — the import is unchanged:
```ts
import { GestureHandlerRootView } from 'react-native-gesture-handler';
```

- [ ] **Step 3: Verify type-check**

Run: `npx tsc --noEmit`
Expected: No new errors related to gesture-handler.

- [ ] **Step 4: Commit**

```bash
git add package.json pnpm-lock.yaml
git commit -m "chore: bump react-native-gesture-handler 2.32.0->3.1.0

Major v2->v3. Project uses only GestureHandlerRootView (unchanged in v3).
No code changes required.

Generated with [Devin](https://devin.ai)

Co-Authored-By: Devin <158243242+devin-ai-integration[bot]@users.noreply.github.com>"
```

---

### Task 3: Bump react-native-worklets to 0.11.3

**Files:**
- Modify: `package.json` (version pin)

**Interfaces:**
- Consumes: `react-native-reanimated@4.5.3` (from Task 1 — peer range `0.10.x - 0.11.x` accepts 0.11.3)
- Produces: `react-native-worklets` at 0.11.3

0.11.3 is latest stable. No breaking API changes (key addition: experimental opt-in bytecode worklets; plus fixes for HMR, bundle-mode detection with Expo tree-shaking, TypeScript resolution). The babel plugin path `'react-native-worklets/plugin'` is unchanged.

- [ ] **Step 1: Install 0.11.3**

```bash
pnpm add react-native-worklets@0.11.3
```

- [ ] **Step 2: Verify babel config unchanged**

Confirm `babel.config.js` still has `'react-native-worklets/plugin'` — the plugin path is the same in 0.11 as in 0.10. No change needed.

- [ ] **Step 3: Verify type-check**

Run: `npx tsc --noEmit`
Expected: No new errors related to worklets.

- [ ] **Step 4: Commit**

```bash
git add package.json pnpm-lock.yaml
git commit -m "chore: bump react-native-worklets 0.10.0->0.11.3

Minor 0.10->0.11. Peer-compatible with reanimated 4.5.3 (peer range 0.10.x-0.11.x).
No breaking changes. Includes Expo tree-shaking + bundle-mode fixes.
Babel plugin path unchanged.

Generated with [Devin](https://devin.ai)

Co-Authored-By: Devin <158243242+devin-ai-integration[bot]@users.noreply.github.com>"
```

---

### Task 4: Migrate @expo/vector-icons to @react-native-vector-icons/ionicons

**Files:**
- Modify: `package.json` (remove `@expo/vector-icons`, add `@react-native-vector-icons/ionicons`)
- Modify: `app.json` (add plugin entry)
- Modify: `src/app/(tabs)/index.tsx` (import path)
- Modify: `src/app/(tabs)/history.tsx` (import path)
- Modify: `src/app/(tabs)/stores.tsx` (import path)
- Modify: `src/app/(tabs)/settings.tsx` (import path)
- Modify: `src/app/(tabs)/_layout.tsx` (import path)
- Modify: `src/app/(modals)/order-detail.tsx` (import path)
- Modify: `src/app/(modals)/add-item.tsx` (import path)
- Modify: `src/app/(modals)/add-vendor.tsx` (import path)
- Modify: `src/components/ui/FormFields.tsx` (import path)

**Interfaces:**
- Consumes: Nothing new
- Produces: `@react-native-vector-icons/ionicons` installed, `@expo/vector-icons` removed

`@expo/vector-icons@15.1.1` is deprecated since SDK 56. The project uses only `Ionicons` across 9 files. The scoped package's `Ionicons` component API is identical — only the import path changes. The scoped package ships an Expo config plugin that registers the icon font with the native build; it must be added to `app.json` plugins.

- [ ] **Step 1: Install the scoped package**

```bash
pnpm add @react-native-vector-icons/ionicons
```

- [ ] **Step 2: Remove the deprecated package**

```bash
pnpm remove @expo/vector-icons
```

- [ ] **Step 3: Add the Expo config plugin to app.json**

In `app.json`, add `"@react-native-vector-icons/ionicons"` to the `plugins` array. The final plugins array should be:

```json
"plugins": [
  "expo-router",
  [
    "expo-notifications",
    {
      "icon": "./assets/icon.png",
      "color": "#34D399"
    }
  ],
  [
    "expo-splash-screen",
    {
      "backgroundColor": "#0D1F1A",
      "image": "./assets/splash-icon.png",
      "imageWidth": 200
    }
  ],
  "expo-font",
  "expo-sqlite",
  "expo-status-bar",
  "@react-native-vector-icons/ionicons"
]
```

- [ ] **Step 4: Update all 9 import sites**

In each of these files, change:
```ts
import { Ionicons } from '@expo/vector-icons';
```
to:
```ts
import { Ionicons } from '@react-native-vector-icons/ionicons';
```

Files to update (exact paths):
1. `src/app/(tabs)/index.tsx` — line 8
2. `src/app/(tabs)/history.tsx` — line 6
3. `src/app/(tabs)/stores.tsx` — line 5
4. `src/app/(tabs)/settings.tsx` — line 4
5. `src/app/(tabs)/_layout.tsx` — line 3
6. `src/app/(modals)/order-detail.tsx` — line 5
7. `src/app/(modals)/add-item.tsx` — line 5
8. `src/app/(modals)/add-vendor.tsx` — line 7
9. `src/components/ui/FormFields.tsx` — line 7

- [ ] **Step 5: Verify type-check**

Run: `npx tsc --noEmit`
Expected: No new errors related to vector-icons. (Existing Unistyles/FlashList errors may persist — addressed in Stage 3.)

- [ ] **Step 6: Commit**

```bash
git add package.json pnpm-lock.yaml app.json src/
git commit -m "refactor: migrate @expo/vector-icons to @react-native-vector-icons/ionicons

@expo/vector-icons is deprecated since SDK 56. Migrate to scoped package.
Update 9 import sites (Ionicons only). Add Expo config plugin to app.json
for native font linking. Component API is identical.

Generated with [Devin](https://devin.ai)

Co-Authored-By: Devin <158243242+devin-ai-integration[bot]@users.noreply.github.com>"
```

---

### Stage 1 Checkpoint

- [ ] **Step 1: Full type-check**

Run: `npx tsc --noEmit`
Expected: No new errors beyond the known Unistyles `useStyles`/FlashList `estimatedItemSize` errors (those are pre-existing and addressed in Stage 3).

- [ ] **Step 2: EAS preview build**

Run: `pnpm build:android`
Expected: Build succeeds.

- [ ] **Step 3: Device boot**

Run: `pnpm android` (or install the EAS preview APK)
Expected: App boots, tab navigation works, icons render correctly, existing flows intact.

- [ ] **Step 4: Commit checkpoint (if any fixes were needed)**

Only if fixes were applied during the checkpoint. Otherwise skip.

---

## Stage 2: Drizzle Verification

**Source:** Ticket 11 resolution. No changes required — the v2 migration is already complete.

### Task 5: Verify Drizzle (no changes needed)

**Files:**
- No files modified.

**Interfaces:**
- Consumes: Nothing
- Produces: Verification that Drizzle is correct

The v2 migration was already done in the code:
- `src/db/schema.ts` uses `defineRelations()` with `from`/`to` syntax
- `src/db/client.ts` passes `{ relations }` to `drizzle()`
- Migrations in v3 folder structure (`src/db/migrations/20260718172334_slippery_jetstream/`)
- Repository call sites use RQBv2 object syntax (`where: { id }`, `orderBy: { createdAt: 'desc' }`, `with: { items: true }`)

Version: `drizzle-orm`/`drizzle-kit` remain at `1.0.0-rc.4` (documented "no-betas" exception — no 1.0 stable exists; 0.x stable cannot support the v2 API).

- [ ] **Step 1: Verify no Drizzle type errors**

Run: `npx tsc --noEmit 2>&1 | grep -i drizzle`
Expected: No output (zero Drizzle-related errors).

- [ ] **Step 2: Confirm versions unchanged**

Run: `grep drizzle package.json`
Expected: `"drizzle-orm": "1.0.0-rc.4"` and `"drizzle-kit": "1.0.0-rc.4"` — unchanged.

- [ ] **Step 3: No commit needed**

This is a verification-only task. No changes to commit.

---

## Stage 3: Uncoupled Leaf Libraries

**Source:** Ticket 05 resolution.

> **Note:** `zustand` is already at latest stable (5.0.14) — no action needed. It's a pure JS state library with no native deps and no version gap.

### Task 6: Bump react-native-nitro-modules to 0.36.5

**Files:**
- Modify: `package.json` (version pin)

**Interfaces:**
- Consumes: Nothing new
- Produces: `react-native-nitro-modules` at 0.36.5 (satisfies unistyles >= 0.35.2 and MMKV v4 peer `*`)

Patch bump (0.36.1 → 0.36.5). Adds RN 0.87+ forward-compatibility + bug fixes. No breaking changes. Must be done before MMKV v4 (which requires nitro as peer) and aligns with unistyles 3.3.0.

- [ ] **Step 1: Install 0.36.5**

```bash
pnpm add react-native-nitro-modules@0.36.5
```

- [ ] **Step 2: Verify type-check**

Run: `npx tsc --noEmit`
Expected: No new errors.

- [ ] **Step 3: Commit**

```bash
git add package.json pnpm-lock.yaml
git commit -m "chore: bump react-native-nitro-modules 0.36.1->0.36.5

Patch bump. Adds RN 0.87+ forward-compat + bug fixes.
Aligns nitro across unistyles 3.x and MMKV v4.

Generated with [Devin](https://devin.ai)

Co-Authored-By: Devin <158243242+devin-ai-integration[bot]@users.noreply.github.com>"
```

---

### Task 7: Migrate react-native-mmkv to v4.3.2

**Files:**
- Modify: `package.json` (version pin)
- Modify: `src/store/storage.ts` (3 lines: import, instantiation, method rename)

**Interfaces:**
- Consumes: `react-native-nitro-modules@0.36.5` (from Task 6 — peer `*` satisfied)
- Produces: `react-native-mmkv` at v4.3.2 with updated storage adapter

v3 is EOL (last release 3.3.3, Sep 2025). v4 is a Nitro rewrite with 4 breaking changes — only 2 apply to this project (the other 2 are `AppGroup`→`AppGroupIdentifier` in Info.plist, which this project doesn't use, and the nitro peer dep, already satisfied).

The project's entire MMKV usage is `src/store/storage.ts` (11 lines). No other file touches MMKV directly — it's wrapped behind the Zustand storage adapter.

- [ ] **Step 1: Install v4**

```bash
pnpm add react-native-mmkv@^4
```

- [ ] **Step 2: Update src/store/storage.ts**

Change the import (line 1):
```ts
// Before:
import { MMKV } from 'react-native-mmkv';
// After:
import { createMMKV } from 'react-native-mmkv';
```

Change the instantiation (line 4):
```ts
// Before:
export const storage = new MMKV({ id: 'kiranaList-v1' });
// After:
export const storage = createMMKV({ id: 'kiranaList-v1' });
```

Change the removeItem method (line 10):
```ts
// Before:
removeItem: (name) => storage.delete(name),
// After:
removeItem: (name) => storage.remove(name),
```

The final file should look like:
```ts
import { createMMKV } from 'react-native-mmkv';
import type { StateStorage } from 'zustand/middleware';

export const storage = createMMKV({ id: 'kiranaList-v1' });

/** Zustand-compatible synchronous storage adapter backed by MMKV */
export const mmkvStorage: StateStorage = {
  setItem: (name, value) => storage.set(name, value),
  getItem: (name) => storage.getString(name) ?? null,
  removeItem: (name) => storage.remove(name),
};
```

- [ ] **Step 3: Verify type-check**

Run: `npx tsc --noEmit`
Expected: No new errors related to MMKV.

- [ ] **Step 4: Commit**

```bash
git add package.json pnpm-lock.yaml src/store/storage.ts
git commit -m "refactor: migrate react-native-mmkv v3->v4 (Nitro rewrite)

v3 is EOL. v4 breaking changes applied to src/store/storage.ts:
- new MMKV() -> createMMKV()
- storage.delete() -> storage.remove()
Nitro peer dep already satisfied (0.36.5). AppGroup rename N/A (not used).

Generated with [Devin](https://devin.ai)

Co-Authored-By: Devin <158243242+devin-ai-integration[bot]@users.noreply.github.com>"
```

---

### Task 8: Bump @shopify/flash-list to 2.3.2

**Files:**
- Modify: `package.json` (version pin)

**Interfaces:**
- Consumes: Nothing new
- Produces: `@shopify/flash-list` at 2.3.2

Minor bump (2.0.2 → 2.3.2). Already on v2 major. No breaking changes. New features available: `inverted` prop, masonry improvements, sticky header zIndex config — none required by current code.

Note: The pre-existing `estimatedItemSize` type errors in screens using FlashList are a known type-definition issue, not a breaking change from the bump. These may or may not resolve with 2.3.2 — if they persist, they are pre-existing and not introduced by this spec.

- [ ] **Step 1: Install 2.3.2**

```bash
pnpm add @shopify/flash-list@2.3.2
```

- [ ] **Step 2: Verify type-check**

Run: `npx tsc --noEmit`
Expected: No new errors beyond the pre-existing `estimatedItemSize` type issue (if it persists, it's pre-existing, not introduced here).

- [ ] **Step 3: Commit**

```bash
git add package.json pnpm-lock.yaml
git commit -m "chore: bump @shopify/flash-list 2.0.2->2.3.2

Minor bump within v2. No breaking changes. No code changes.

Generated with [Devin](https://devin.ai)

Co-Authored-By: Devin <158243242+devin-ai-integration[bot]@users.noreply.github.com>"
```

---

### Task 9: Bump react-native-unistyles to 3.3.0

**Files:**
- Modify: `package.json` (version pin)

**Interfaces:**
- Consumes: `react-native-nitro-modules@0.36.5` (from Task 6 — satisfies `>= 0.35.2`)
- Produces: `react-native-unistyles` at 3.3.0

Minor bump (3.2.5 → 3.3.0). No v4 exists. The v2→v3 rewrite was already done. No breaking changes. The babel plugin `'react-native-unistyles/plugin'` is unchanged.

Note: The pre-existing `useStyles` type errors across screens are a known issue with the current Unistyles type definitions. These may or may not resolve with 3.3.0 — if they persist, they are pre-existing and not introduced by this spec. The `StyleSheet.create((theme) => ...)` API is unchanged.

- [ ] **Step 1: Install 3.3.0**

```bash
pnpm add react-native-unistyles@3.3.0
```

- [ ] **Step 2: Verify babel config unchanged**

Confirm `babel.config.js` still has `['react-native-unistyles/plugin', { root: 'src' }]` — unchanged. No change needed.

- [ ] **Step 3: Verify type-check**

Run: `npx tsc --noEmit`
Expected: No new errors beyond pre-existing `useStyles` type issues (if they persist, they're pre-existing).

- [ ] **Step 4: Commit**

```bash
git add package.json pnpm-lock.yaml
git commit -m "chore: bump react-native-unistyles 3.2.5->3.3.0

Minor bump within v3. No v4 exists. No breaking changes.
Babel plugin unchanged. Nitro peer satisfied (0.36.5 >= 0.35.2).

Generated with [Devin](https://devin.ai)

Co-Authored-By: Devin <158243242+devin-ai-integration[bot]@users.noreply.github.com>"
```

---

### Task 10: Bump TypeScript to 7.0.2

**Files:**
- Modify: `package.json` (devDependencies pin)

**Interfaces:**
- Consumes: Nothing new
- Produces: `typescript` at 7.0.2

Major bump (6.0.3 → 7.0.2). TypeScript 7.0 is the native Go rewrite — 8-12x faster, designed as a drop-in from 6.0. The project's tsconfig already matches TS 7's defaults (`strict: true`, `module: preserve`, `target: ESNext`, `moduleResolution: bundler`). No deprecated flags, no `ignoreDeprecations`. No programmatic API dependency (no typescript-eslint, no Vue/Angular/Svelte). Expo/Metro/Babel strip types via Babel; `tsc --noEmit` is only for type checking.

This is done last so the final verification uses the new compiler throughout.

- [ ] **Step 1: Install TypeScript 7**

```bash
pnpm add -D typescript@7.0.2
```

- [ ] **Step 2: Verify tsconfig needs no changes**

Confirm `tsconfig.json` still extends `expo/tsconfig.base` and has `strict: true` + paths. No changes needed — already matches TS 7 defaults.

- [ ] **Step 3: Run full type-check with TS 7**

Run: `npx tsc --noEmit`
Expected: Either clean, or only the pre-existing Unistyles `useStyles` / FlashList `estimatedItemSize` errors remain. No new errors introduced by the TS 7 compiler itself. If TS 7 surfaces new errors that were hidden by TS 6, investigate and fix — the Go port enforces the same semantics, so any new errors were real type issues that TS 6 missed.

- [ ] **Step 4: Commit**

```bash
git add package.json pnpm-lock.yaml
git commit -m "chore: bump TypeScript 6.0.3->7.0.2 (Go rewrite)

Major v6->v7. Native Go port, 8-12x faster. Drop-in from 6.0.
tsconfig already matches TS 7 defaults. No programmatic API dependency.

Generated with [Devin](https://devin.ai)

Co-Authored-By: Devin <158243242+devin-ai-integration[bot]@users.noreply.github.com>"
```

---

### Stage 3 Checkpoint (Final)

- [ ] **Step 1: Full type-check with TS 7**

Run: `npx tsc --noEmit`
Expected: Clean, or only pre-existing Unistyles/FlashList type errors (documented above). If those pre-existing errors have been resolved by the version bumps, even better.

- [ ] **Step 2: EAS preview build**

Run: `pnpm build:android`
Expected: Build succeeds.

- [ ] **Step 3: Device boot**

Run: `pnpm android` (or install the EAS preview APK)
Expected: App boots, all tab screens render, modals work, icons render, settings persist (MMKV v4 storage), existing flows intact.

- [ ] **Step 4: Final commit (if any fixes were needed during checkpoint)**

Only if fixes were applied. Otherwise the spec is complete.

---

## Follow-ups (out of spec execution scope)

These are documented for future work but are NOT part of this spec's execution:

1. **Drizzle 1.0 stable:** Re-check Drizzle currency when 1.0 stable ships. rc.4 → 1.0.0 is expected to be a small delta. Close out the "no-betas" policy exception at that point. (Ticket 11.)

2. **Async expo-sqlite driver:** PR #5533 is an open, unmerged community PR. If it merges and ships in a future drizzle-orm release, evaluate adopting `drizzle-orm/expo-sqlite/async` for non-blocking UI-thread queries. (Ticket 11 — deferred.)

3. **Pre-existing type errors:** The `useStyles` (Unistyles) and `estimatedItemSize` (FlashList) type errors visible in `tsc --noEmit` predate this spec. If they persist after all bumps, they should be investigated as a separate task — they may be type-definition gaps in the libraries or stale imports from a prior Unistyles API version.
