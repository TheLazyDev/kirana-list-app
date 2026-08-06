---
id: 08
label: wayfinder:research
title: Confirm Expo SDK currency (Aug 2026) and SDK-coupled lib latest-stable support
type: research
status: closed
blocked_by: []
---

## Question

As of 2026-08-06 (ticket 01's research was 2026-07-25), confirm:

1. Is Expo SDK 57 still the latest stable, or has SDK 58 shipped? If SDK 58, what RN/React/RN-Web baseline does it pin, what's the upgrade path from SDK 57, and what breaking changes affect this project's config (plugins, typedRoutes, splash, notifications, Android SDK levels) and app code (router history, modal presentation, search-param serialization)?
2. For each SDK-coupled native library (`react-native-reanimated`, `react-native-gesture-handler`, `react-native-screens`, `react-native-safe-area-context`, `react-native-worklets`, and all `expo-*` packages), what is the latest *stable* version, and does it support the target SDK? Surface any lib whose latest stable lags the target SDK.

Use Context7 (`npx ctx7@latest`) for Expo + coupled-lib docs, and web/npm to confirm latest stable versions. Write findings to `.wayfinder/research/08-expo-sdk-currency.md`.

## Resolution

**Expo SDK 57 is still the latest stable as of 2026-08-06. SDK 58 has NOT shipped** (confirmed via expo.dev/changelog, expo.dev/sdk timeline, npm dist-tags `latest: 57.0.10`, docs.expo.dev upgrade walkthrough modDate 2026-07-29). The only "SDK 58" reference found was a speculative third-party backlog issue. Prior research confirmed and current.

SDK 57 baseline re-confirmed: RN 0.86 / React 19.2.3 / RN Web 0.21.0 / Node 22.13.x / Android compile+target 36, min API 24 / iOS 16.4+, Xcode 26.4+. SDK 57 is a deliberately non-breaking RN 0.85→0.86 bump; only core breaking change is Node.js minimum raised to ^22.13.0. Config plugins, typedRoutes, splash, notifications, router history, modal presentationStyle, search-param serialization all **unchanged**. Known issue: 25-30% memory increase with reanimated + Hermes V1 (workaround: worklets bundle mode). `@expo/vector-icons` deprecated since SDK 56 in favor of scoped `@react-native-vector-icons/*` (codemod available).

**SDK-coupled lib latest-stable + SDK 57 support:**
- `react-native-reanimated` 4.5.3 ✅ (SDK 57 pins 4.5.x)
- `react-native-worklets` 0.10.1 stable ✅ (SDK 57 pins 0.10.x; 0.11.x line exists — verify reanimated pairing before adopting)
- `react-native-gesture-handler` 3.0.2 ✅ but **SDK 57 pins v2.32.x** — v3 is a deliberate major migration (see ticket 03)
- `react-native-screens` 4.26.2 ✅ (4.25.0+ New Arch only)
- `react-native-safe-area-context` 5.8.0 ✅
- All `expo-*` modules ✅ (use `npx expo install --fix` to resolve SDK-57 versions)
- `@expo/vector-icons` 15.1.1 ✅ (deprecated)

**No library's latest stable fails to support SDK 57/RN 0.86.** Lagging-libs surfaced: gesture-handler v3 (major available, SDK pins v2), worklets 0.11 (verify pairing), vector-icons (deprecated). These become decisions for ticket 03.

Findings: [.wayfinder/research/08-expo-sdk-currency.md](../research/08-expo-sdk-currency.md)
