---
id: 01
label: wayfinder:research
title: Research the latest stable Expo SDK and its RN/React baseline
type: research
status: closed
blocked_by: []
---

## Question

What is the latest stable Expo SDK release (as of now), and what React Native / React / React Native Web baselines does it pin? What is the recommended upgrade path from Expo SDK 56 (`expo ~56.0.5`)? Does the upgrade require a specific `npx expo install --check` flow, a manual `app.json` edit, or the `expo-cli` upgrade command? Are there any documented breaking changes in the SDK itself that affect this project's config (plugins, `experiments.typedRoutes`, splash-screen, notifications)?

## Resolution

**Latest stable: Expo SDK 57.0.0** (released June 30, 2026). Pins RN 0.86, React 19.2.3, RN Web 0.21.0 — the project is *already* on the RN 0.86 / React 19.2.3 baseline, so the upgrade is essentially bumping the `expo` and `expo-*` packages only.

**Upgrade path:** `npx expo install expo@^57.0.0 --fix` (auto-fixes all SDK-coupled deps). Delete `android/` for CNG regen.

**Critical:** Node.js 22.13+ required (up from 20.19). Must verify/upgrade Node before bumping.

**No breaking config changes:** `app.json` plugins, `experiments.typedRoutes`, splash-screen, notifications, Android SDK requirements (compileSdk/targetSdk 36, minSdk 24), babel preset, metro config — all unchanged.

**App-code breaking changes to check during bump:** router history API (`navigation.getState().history` → `useNavigationHistory`), modal `presentationStyle` default (`formSheet`→`pageSheet` on iOS), search params must be serializable.

Findings: [.wayfinder/research/01-latest-expo-sdk.md](../research/01-latest-expo-sdk.md)
