# Handoff: Fix Runtime Crashes After Dependency Upgrade

> **Read this first**, then read `.wayfinder/spec.md` for the original spec context.
> This doc covers ONLY the remaining work. Tasks 1–10 of the spec are complete and committed.

## What happened

The dependency upgrade spec (`.wayfinder/spec.md`) was executed: all 10 tasks completed, 9 commits on branch `deps-upgrade`. Type-check count stayed at 26 "pre-existing" errors throughout, which the spec said were OK to leave.

**However**, when `pnpm android` was run on the emulator, the app crashed at startup. The 26 "pre-existing type errors" are actually **runtime crashes** — the code uses APIs that don't exist in the upgraded library versions. The spec's done bar requires "app boots on device with existing flows intact," so these must be fixed.

## Current state

- **Branch:** `deps-upgrade` (git was initialized fresh; this is the only branch)
- **Commits:** 10 total (1 baseline + 9 dependency bump commits). See `git log --oneline`.
- **Uncommitted changes:** `app.json` (adds `ios.bundleIdentifier`), `package.json` (adds `expo-system-ui`), `pnpm-lock.yaml`. These were auto-added by `expo prebuild` when the native build ran. **Decide whether to keep or discard.**
- **Type-check:** 26 errors (`npx tsc --noEmit`). All are pre-existing code using wrong APIs.
- **Native build:** `android/` directory exists (prebuilt). Gradle build succeeds, APK installs on emulator-5554. The crash is at JS runtime, not build time.
- **Emulator:** `emulator-5554` is running.

## Policy deviation from spec (already done, don't revert)

The repo has `minimumReleaseAge: 10080` (7 days) in `pnpm-workspace.yaml`. Several spec target versions were published within the 7-day window and were blocked. The user approved using the latest policy-compliant versions instead. Affected packages:

| Package | Spec target | Installed | Reason |
|---|---|---|---|
| expo | 57.0.11 | 57.0.9 | published 2026-07-29 (compliant) |
| expo-router | 57.0.11 | 57.0.9 | published 2026-07-29 |
| expo-notifications | 57.0.9 | 57.0.8 | published 2026-07-29 |
| react-native-nitro-modules | 0.36.5 | 0.36.4 | 0.36.5 published 2026-07-31 (blocked) |
| react-native-safe-area-context | 5.8.1 | 5.8.0 | 5.8.1 published 2026-08-03 (blocked) |

Everything else matched the spec exactly. **Do not change the minimumReleaseAge policy.**

## The remaining work: fix 26 runtime/type errors

The user approved fixing ALL 26 errors so the app boots clean. The fixes were verified against current docs via context7 (see "Verified API findings" below). The fix was started but interrupted — only the plan exists, no fix code has been written yet.

### Verified API findings (from context7 docs — do NOT re-verify, just apply)

**1. react-native-unistyles v3.3.0** (docs: `/jpudysz/react-native-unistyles`)

The code uses `useStyles(stylesheet)` which does NOT exist in v3. The v3 API is:
- `useUnistyles()` returns `{ theme, rt }` — use this for theme/runtime access
- Styles are accessed directly on the stylesheet object returned by `StyleSheet.create()`
- Variants: call `stylesheet.useVariants({ key: value })` **before** accessing styles

Migration pattern:
```tsx
// BEFORE (v2, broken):
const { styles, theme } = useStyles(stylesheet);
const { styles } = useStyles(stylesheet, { variant, size });

// AFTER (v3):
const { theme } = useUnistyles();
// styles are accessed directly on `stylesheet` (the const from StyleSheet.create)
stylesheet.useVariants({ variant, size });  // only if variants are used
return <View style={stylesheet.container} />
```

**2. react-native-reanimated v4.5.3** (docs: `/software-mansion/react-native-reanimated`)

`scheduleOnRN` moved from `react-native-reanimated` to `react-native-worklets`:
```diff
- import { scheduleOnRN } from 'react-native-reanimated';
+ import { scheduleOnRN } from 'react-native-worklets';
```
Usage `scheduleOnRN(onClose)()` is otherwise unchanged.

**3. @shopify/flash-list v2.3.2** (docs: `/websites/shopify_github_io_flash-list`)

`estimatedItemSize`, `estimatedListSize`, `estimatedFirstItemOffset` are **deprecated/removed in v2** — just delete the prop. FlashList v2 handles sizing automatically (requires New Architecture, which is enabled).

### Fix list (exact files and changes)

#### Fix 1: `src/theme/index.ts` (root cause of 14 errors)

Line 9 re-exports non-existent APIs:
```ts
export { StyleSheet, useStyles, createStyleSheet } from 'react-native-unistyles';
```
Change to:
```ts
export { StyleSheet, useUnistyles } from 'react-native-unistyles';
```
Remove `useStyles` and `createStyleSheet` (neither exists in v3). Add `useUnistyles`.

#### Fix 2: Migrate `useStyles` → `useUnistyles` + direct stylesheet access (12 files)

Every file that imports `useStyles` from `react-native-unistyles` needs migration. The pattern is mechanical:

1. Change import: `useStyles` → `useUnistyles`
2. Replace `const { styles, theme } = useStyles(stylesheet)` with `const { theme } = useUnistyles()`
3. Replace all `styles.foo` references with `stylesheet.foo` (the stylesheet const is already in scope)
4. If the call passed variants as 2nd arg, add `stylesheet.useVariants({...})` before first style access

**Files with plain `useStyles(stylesheet)` (no variants):**
- `src/app/(tabs)/_layout.tsx` — 2 call sites (lines 9, 22)
- `src/app/(tabs)/history.tsx` — 2 call sites (lines 15, 67)
- `src/app/(tabs)/settings.tsx` — 3 call sites (lines 11, 25, 43)
- `src/app/(tabs)/stores.tsx` — 3 call sites (lines 30, 71, 140)
- `src/app/(tabs)/index.tsx` — 5 call sites (lines 38, 94, 130, 148, 245). Note: line 9 import is `import { StyleSheet, } from 'react-native-unistyles'` (useStyles not imported but used — will need import added)
- `src/app/(modals)/add-item.tsx` — 1 call site (line 20)
- `src/app/(modals)/order-detail.tsx` — 1 call site (line 19)
- `src/components/ui/FormFields.tsx` — 3 call sites (lines 19, 85, 216)
- `src/components/ui/BottomSheet.tsx` — 1 call site (line 26)

**Files with `useStyles(stylesheet, { variants })` (need `useVariants`):**
- `src/components/ui/Badges.tsx` — 3 call sites:
  - Line 9: `useStyles(pillStylesheet, { category })` → `pillStylesheet.useVariants({ category })`
  - Line 49: `useStyles(statusStylesheet, { status })` → `statusStylesheet.useVariants({ status })`
  - Line 115: `useStyles(emptyStylesheet)` → no variants, just direct access
- `src/components/ui/Button.tsx` — 1 call site:
  - Line 32: `useStyles(stylesheet, { variant, size })` → `stylesheet.useVariants({ variant, size })`
  - Also: line 127 has a second `import { useStyles } from 'react-native-unistyles'` at the bottom of the file — remove it and add `useUnistyles` to the top import.

#### Fix 3: Remove deprecated FlashList `estimatedItemSize` (5 sites, 3 files)

- `src/app/(tabs)/history.tsx` line 87: remove `estimatedItemSize={100}`
- `src/app/(tabs)/stores.tsx` line 182: remove `estimatedItemSize={100}`
- `src/app/(tabs)/index.tsx` lines 100, 502, 544: remove `estimatedItemSize={...}`

#### Fix 4: Fix `scheduleOnRN` import in `src/components/ui/BottomSheet.tsx`

Line 8: move `scheduleOnRN` out of the `react-native-reanimated` import into a `react-native-worklets` import:
```diff
- import Animated, {
-   useSharedValue, useAnimatedStyle,
-   withSpring, withTiming, scheduleOnRN,
- } from 'react-native-reanimated';
+ import Animated, {
+   useSharedValue, useAnimatedStyle,
+   withSpring, withTiming,
+ } from 'react-native-reanimated';
+ import { scheduleOnRN } from 'react-native-worklets';
```

#### Fix 5: Fix orphaned `src/app/(modals)/add-vendor.tsx`

This file is a **dead route** — it's registered in `src/app/_layout.tsx` (line 54) but never navigated to from anywhere (verified: `grep -rn "add-vendor" src/` shows only the `_layout.tsx` registration). The Stores tab uses an inline `VendorSheet` component in `stores.tsx` instead.

The file uses three non-existent APIs:
- `Colors` from `@/theme` — doesn't exist (theme colors live inside the Unistyles theme object)
- `useStore` from `@/store` — doesn't exist (store exports `useSettingsStore` and `useSettings`)
- `addVendor` / `vendors` on the store — doesn't exist (vendors are managed via `vendorRepository`)
- Also uses RN's `StyleSheet.create` (not Unistyles) with the non-existent `Colors` object

**Recommended fix:** Rewrite the file to use the same pattern as `stores.tsx`'s `VendorSheet` — use `useUnistyles` for theme, `vendorRepository` for DB writes, `useSettingsStore` for default-vendor setting, and Unistyles `StyleSheet.create`. Alternatively, if the route is truly dead, consider removing it from `_layout.tsx` and deleting the file — but check with the user first since the spec lists it as a modal route.

#### Fix 6: `src/components/ui/Button.tsx` variants type error (TS2345)

The `StyleSheet.create((theme) => ({ ... variants: { ... } }))` call has a type mismatch. This should resolve once the `useStyles` migration is done (the stylesheet will be accessed directly). If it persists, the `variants` object shape may need to match the `UnistylesValues` type exactly — check the v3 variants docs.

## Verification after fixes

1. `npx tsc --noEmit` — should be 0 errors
2. `pnpm android` — app should boot on emulator-5554, tab navigation works, icons render, modals work
3. If the native build has stale deps from the prebuild, run `npx expo prebuild --clean && pnpm android`

## After verification

1. Run code review: invoke the `code-review` skill (review since commit `dcc6579` — the baseline)
2. Commit the fixes
3. The uncommitted `app.json`/`package.json`/`pnpm-lock.yaml` changes (from prebuild) should be evaluated — `expo-system-ui` was added to fix a prebuild warning, and `ios.bundleIdentifier` was added by prebuild. Either commit these or discard them.

## Suggested skills

Invoke these skills at the start of the next session:

1. **`executing-plans`** — This is a continuation of plan execution. The plan is this handoff doc + `.wayfinder/spec.md`.
2. **`code-review`** — Run after all fixes are applied and verified, to review changes since the baseline commit `dcc6579`.
3. **`verification-before-completion`** — Invoke before claiming the work is done. Requires running `npx tsc --noEmit` and confirming 0 errors, plus confirming the app boots.
4. **`test-driven-development`** — Not applicable (no test suite exists; verification is `tsc --noEmit` + device boot per `CLAUDE.md`).
5. **`find-docs`** / context7 — Already used to verify the APIs (findings captured above). Only re-invoke if a fix doesn't work as expected and you need to re-check the docs.

## Key files to read before starting

- `.wayfinder/spec.md` — the original spec (Tasks 1–10 are done; this doc covers the remaining fix work)
- `CLAUDE.md` — commands, architecture, domain concepts
- `AGENTS.md` — rules (types, no @react-navigation, DB via repositories, Unistyles styles, MMKV/Zustand split)
- `src/theme/unistyles.ts` — theme definition + `StyleSheet.configure()`
- `src/theme/tokens.ts` — design tokens (FontSize, Spacing, etc.)
- `src/theme/index.ts` — the broken re-export (Fix 1)
- `src/store/index.ts` — exports `useSettingsStore` and `useSettings` (NOT `useStore`)
- `src/db/repositories/vendor.repository.ts` — `vendorRepository.create/update/delete/findAll/findById`
