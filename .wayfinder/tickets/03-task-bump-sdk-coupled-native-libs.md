---
id: 03
label: wayfinder:grilling
title: Decide target versions + gap handling for SDK-coupled native libraries
type: grilling
status: resolved
blocked_by: [08]
---

## Question

Under "everything latest stable, no betas," decide the target versions for the SDK-coupled native libraries and how to handle any gap: `react-native-reanimated`, `react-native-gesture-handler`, `react-native-screens`, `react-native-safe-area-context`, `react-native-worklets`, and the `expo-*` packages (`expo-dev-client`, `expo-font`, `expo-haptics`, `expo-linking`, `expo-notifications`, `expo-router`, `expo-splash-screen`, `expo-sqlite`, `expo-status-bar`, `@expo/vector-icons`).

Ticket 08 confirms whether the target is still SDK 57 or a newer SDK, and each coupled lib's latest stable + SDK support. If every lib's latest stable supports the target SDK, this resolves trivially (spec: use those versions via `npx expo install --check`). If any lib's latest stable lags the target SDK, decide per lib: wait for stable / pin to last supporting stable / substitute. **No betas.** The resolution becomes the SDK-coupled-libs section of the spec.

## Resolution

**Resolved 2026-08-06.** Three decisions, all confirmed by the human. Target SDK remains 57 (no SDK 58 exists). Installed vs latest-stable versions verified live via `npm view` on 2026-08-06.

### 1. `react-native-gesture-handler` — adopt v3.1.0 (latest stable, major bump from v2.32.0)

SDK 57 pins v2.32.x, but v3.1.0 is latest stable and supports RN 0.86. The project uses only `GestureHandlerRootView` (in `src/app/_layout.tsx`) — none of the v3 breaking changes apply (no `Gesture.*` builder API, no `GestureDetector`, no `RectButton`/`BorderlessButton`, no gesture callbacks). `GestureHandlerRootView` is unchanged in v3 (not in the renamed/deprecated/legacy tables). Migration cost: zero code changes, version bump only. Verification (tsc + EAS build + device boot) will confirm.

### 2. `react-native-worklets` — adopt 0.11.3 (latest stable, minor bump from 0.10.0)

SDK 57 pins 0.10.x, but 0.11.3 is latest stable. **Peer compatibility verified:** `react-native-reanimated@4.5.3` declares `peerDependencies: { "react-native-worklets": "0.10.x - 0.11.x" }` — 0.11.3 is explicitly accepted. 0.11.0 release notes show no breaking API changes (key addition: experimental opt-in bytecode worklets for the Hermes V1 memory issue; plus fixes for HMR, bundle-mode detection with Expo tree-shaking, TypeScript resolution). The Expo tree-shaking fix is directly relevant to this project.

### 3. `@expo/vector-icons` — migrate now to `@react-native-vector-icons/ionicons`

`@expo/vector-icons@15.1.1` is latest stable but **deprecated** since SDK 56 (official codemod to scoped `@react-native-vector-icons/*` packages). The project uses only `Ionicons` across 9 files. Migration is mechanical: change `import { Ionicons } from '@expo/vector-icons'` to `import { Ionicons } from '@react-native-vector-icons/ionicons'` — the component API is the same. Install `@react-native-vector-icons/ionicons`, remove `@expo/vector-icons`. Doing it now closes the deprecation debt while the surface is small (1 icon family) and the project is already touching SDK-coupled libs.

### Trivial bumps (no decision needed — latest stable, no breaking changes)

These are patch/minor bumps within the SDK 57 line, resolved via `npx expo install --fix`:

| Library | Installed → Latest stable |
|---|---|
| `react-native-reanimated` | 4.5.0 → 4.5.3 (patch) |
| `react-native-screens` | 4.26.2 → 4.26.2 (already current) |
| `react-native-safe-area-context` | 5.7.0 → 5.8.1 (minor) |
| `expo` | 57.0.8 → 57.0.11 (patch) |
| `expo-dev-client` | 57.0.9 → 57.0.10 (patch) |
| `expo-font` | 57.0.1 → 57.0.1 (current) |
| `expo-haptics` | 57.0.1 → 57.0.1 (current) |
| `expo-linking` | 57.0.4 → 57.0.5 (patch) |
| `expo-notifications` | 57.0.7 → 57.0.9 (patch) |
| `expo-router` | 57.0.8 → 57.0.11 (patch) |
| `expo-splash-screen` | 57.0.5 → 57.0.5 (current) |
| `expo-sqlite` | 57.0.1 → 57.0.1 (current) |
| `expo-status-bar` | 57.0.1 → 57.0.1 (current) |

No breaking app-code changes found for reanimated/screens/safe-area-context/expo-* (per ticket 08 research + verified against installed code).

### Spec section (SDK-coupled native libs) — for handoff

> **Stage 1b: SDK-coupled native libraries.**
> - Run `npx expo install --fix` to bump all `expo-*` + `react-native-screens` + `react-native-safe-area-context` + `react-native-reanimated` to their latest SDK-57-compatible stable versions (all patch/minor, no breaking changes).
> - **`react-native-gesture-handler`**: bump to `3.1.0` (major v2→v3). No code changes — project uses only `GestureHandlerRootView`, which is unchanged in v3. Verify via tsc + EAS build + device boot.
> - **`react-native-worklets`**: bump to `0.11.3` (minor 0.10→0.11). No code changes. Peer-compatible with reanimated 4.5.3 (verified: peer range `0.10.x - 0.11.x`). Includes Expo tree-shaking + bundle-mode fixes.
> - **`@expo/vector-icons` → `@react-native-vector-icons/ionicons`**: migrate 9 import sites (`import { Ionicons } from '@expo/vector-icons'` → `import { Ionicons } from '@react-native-vector-icons/ionicons'`). Install `@react-native-vector-icons/ionicons`, remove `@expo/vector-icons`. Component API is identical.
> - Verification: `tsc --noEmit` clean + EAS preview build succeeds + app boots with existing flows intact.
