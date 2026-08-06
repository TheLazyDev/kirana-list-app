---
id: 02
label: wayfinder:task
title: Bump Expo SDK + React Native / React to the new baseline
type: task
status: closed
blocked_by: [01]
claimed_by: devin
claimed_at: 2026-07-25
resolved_at: 2026-07-25
---

## Question

Apply the Expo SDK 56 → 57 upgrade. Per ticket 01's findings, the project is already on RN 0.86.0 / React 19.2.3 (the SDK 57 baseline), so this is essentially bumping the `expo` and `expo-*` packages.

Steps:
1. **Verify Node.js ≥ 22.13** (`node --version`). SDK 57 requires it. If below, upgrade Node first and note the version in the resolution.
2. **Run `npx expo install expo@^57.0.0 --fix`** to bump `expo` and auto-fix all SDK-coupled deps to the SDK 57 matrix.
3. **Delete `android/`** (CNG regen) — it was generated for SDK 56.
4. **Check app code** for the three SDK 57 app-code breaking changes: (a) `navigation.getState().history` usage → migrate to `useNavigationHistory`; (b) modal `presentationStyle` reliance on old `formSheet` default; (c) complex objects in search params.
5. **Boot the app** (`pnpm start`) — Metro starts, no immediate crash. Full verification is ticket 07.

## Resolution

**Expo SDK 56 → 57 upgrade complete.** Node v22.23.1 (≥ 22.13 prerequisite met, no .nvmrc to update).

**Bumps applied via `npx expo install expo@^57.0.0 --fix`:**
- `expo` 56.0.16 → ~57.0.8
- `expo-dev-client` 56.0.24 → ^57.0.9
- `expo-font` 56.0.7 → ~57.0.1
- `expo-haptics` 56.0.3 → ~57.0.1
- `expo-linking` 56.0.15 → ~57.0.4
- `expo-notifications` 56.0.21 → ~57.0.7
- `expo-router` 56.2.15 → ~57.0.8
- `expo-splash-screen` 56.0.13 → ~57.0.5
- `expo-sqlite` 56.0.5 → ~57.0.1
- `expo-status-bar` 56.0.4 → ~57.0.1
- `react-native-reanimated` 4.4.1 → 4.5.0
- `react-native-screens` 4.25.2 → 4.26.2
- `react-native-worklets` 0.9.2 → 0.10.0

RN 0.86.0 / React 19.2.3 unchanged (already at SDK 57 baseline, as research predicted). `npx expo install --check` confirms all SDK-coupled deps aligned. `android/` deleted for CNG regen.

**App-code breaking-change checks (all clean):**
- Router history API: no `navigation.getState().history` / `useNavigationHistory` usage.
- Modal `presentationStyle`: `formSheet` is set *explicitly* in `_layout.tsx` (lines 47, 56) — not relying on the old default, so the iOS default change doesn't affect it.
- Search params: no `searchParams` / `setParams` / complex-object param usage.

**Issue found & fixed:** `babel.config.js` references `["inline-import", { "extensions": [".sql"] }]` (for drizzle `.sql` migration files) but `babel-plugin-inline-import` was never declared in `package.json` — it wasn't even in the pnpm store. The new SDK's eager transformer construction surfaced this. Added `babel-plugin-inline-import@3.0.0` (published 2018, stable 8 years) as a devDependency.

**Boot verification:** Metro Bundler starts cleanly on port 8083 (transformer construction succeeds, no missing-module errors). `npx expo export --platform android` bundles end-to-end successfully — 4.9MB `index-*.hbc`, no errors. Verification artifacts (`dist/`, `.expo/`) cleaned up.

Full verification (typecheck + EAS build + device run) is ticket 07.
