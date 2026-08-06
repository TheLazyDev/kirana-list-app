# Wayfinder Research 08 — Expo SDK Currency (as of 2026-08-06)

> Prior research (2026-07-25) found Expo SDK 57 was latest stable (released 2026-06-30),
> pinning RN 0.86 / React 19.2.3 / RN Web 0.21.0. This report confirms the situation as of 2026-08-06.

---

## 1. Latest stable Expo SDK (confirm 57 vs 58)

**Confirmed: Expo SDK 57 is still the latest stable as of 2026-08-06. SDK 58 has NOT shipped.**

Date evidence:

| Source | Evidence |
| --- | --- |
| `expo.dev/changelog` | Most recent SDK announcement is "Expo SDK 57" (published 2026-06-30). No "SDK 58" entry exists. The changelog index lists SDK 57, SDK 56, SDK 56 Beta, SDK 55, SDK 55 Beta in descending order. |
| `expo.dev/sdk` | SDK release timeline ends at "SDK 57 — June 30, 2026". |
| npm registry `expo` dist-tags | `"latest": "57.0.10"`, `"next": "57.0.10"`, `"canary": "57.0.0-canary-20260723-64edab9"`. No `sdk-58` tag; canary line is still on the 57.0.0-canary series. |
| `expo` npm page | "57.0.9 • Public • Published 3 days ago" (≈2026-08-03). |
| `packages/expo/CHANGELOG.md` (GitHub main) | Latest entries: `57.0.9 - 2026-07-29`, `57.0.8 - 2026-07-22`, `57.0.7 - 2026-07-17`. The only "Unpublished" section is a Node.js minimum bump (see §2). |
| `docs.expo.dev/workflow/upgrading-expo-sdk-walkthrough/` (modDate 2026-07-29) | Upgrade instructions target `expo@^57.0.0`; SDK changelog list tops out at SDK 57. |
| `docs.expo.dev/more/release-statuses/` (modDate 2026-08-06) | No mention of SDK 58. |
| Third-party | The only "SDK 58" reference found is a backlog planning issue (Aiddoo/Aido-platform#619, opened 2026-07-10) speculatively bundling future native majors "with Expo SDK 58" — i.e. a forward-looking TODO, not a release. |

**Conclusion:** SDK 57 (released 2026-06-30) remains latest stable. SDK 58 is not released and not announced. The prior research finding is confirmed and still current.

SDK 57 baseline (re-confirmed from `docs.expo.dev/versions` SDK table and `expo/expo` `sdk-versions.json`):

| Baseline | SDK 57 | SDK 56 (for comparison) |
| --- | --- | --- |
| React Native | 0.86 | 0.85 |
| React | 19.2.3 | 19.2.3 |
| React Native Web | 0.21.0 | 0.21.0 |
| React Native TV | 0.86-stable | 0.85-stable |
| Minimum Node.js | 22.13.x | 20.19.x |
| Android min | 7+ (API 24) | 7+ |
| Android compileSdk | 36 | 36 |
| Android targetSdk | 36 | 36 |
| Android buildTools | 36.0.0 | 36.0.0 |
| iOS min | 16.4+ | 16.4+ |
| Xcode | 26.4+ | 26.4+ |

---

## 2. If SDK 58: baseline + upgrade path + breaking changes

**N/A — SDK 58 has not shipped.** This section documents the SDK 57 → (current) state instead, since SDK 57 is the target.

### Upgrade path (SDK 56 → SDK 57)
Per the official SDK 57 release notes and upgrade walkthrough:

```bash
npx expo install expo@^57.0.0 --fix
npx expo-doctor@latest
# then a fresh native build / development build
```

SDK 57 is explicitly described by Expo as "the easiest Expo SDK upgrade you've ever made" — a small, focused, **non-breaking** release whose only purpose is to bring React Native 0.85 → 0.86. React stays at 19.2.3. React Native 0.86 is "intended to have no user-facing breaking changes from 0.85."

### Breaking changes affecting this project's config and app code

Because SDK 57 is a non-breaking RN-bump release, the breaking-change surface is minimal. Confirmed items:

**Config / tooling:**
- **Node.js minimum raised to `^22.13.0`** (from 20.19.x in SDK 56). This is the *only* breaking change listed for the core `expo` package in SDK 57. Affects CI/dev tooling, not app runtime.
- **`expo prebuild` now clears and regenerates the `android`/`ios` directories by default.** Pass `--no-clean` to apply changes to existing folders instead. (Behavioral change; affects prebuild workflows.)
- **Android compileSdk/targetSdk/minSdk: UNCHANGED** (compile 36 / target 36 / min API 24). No action needed.
- **iOS minimum / Xcode: UNCHANGED** (iOS 16.4+ / Xcode 26.4+).
- No changes reported to: config plugins model, `experiments.typedRoutes`, splash-screen config, or notifications config specifically for SDK 57. These carry forward from SDK 56 unchanged.

**App code:**
- **Router history API:** No breaking changes to `expo-router` history API in SDK 57. The router changes are additive only: `Stack.Toolbar.Badge` now supported in header left/right placements and on Android toolbar menu icons. A fix for a white flash behind screens on interactive swipe-back (iOS) and a fix for crashes when a preloaded route is removed from the navigator were also included.
- **Modal `presentationStyle` defaults:** No changes to modal presentation defaults reported in SDK 57.
- **Search-param serialization:** No changes reported.
- **`expo-image`:** New additive cache APIs (`writeToCacheAsync` / `readFromCacheAsync`) — non-breaking.
- **`expo-navigation-bar`:** Style/visibility methods now also apply to RN modal windows on Android — additive.

**Known issue (not a breaking change, but relevant):**
- **Increased memory usage with Hermes V1 + `react-native-reanimated`:** importing reanimated can raise app memory by 25–30% even when unused, due to a Hermes change that shipped in RN 0.85 (affects SDK 56 and 57). Workaround: Worklets **bundle mode** (now stable in worklets 0.10). See `software-mansion/react-native-reanimated#9650`.

**Note on `@expo/vector-icons`:** The SDK 56 release notes flagged `@expo/vector-icons` as **deprecated in favor of scoped `@react-native-vector-icons/*` packages** (with an official codemod). This carries into SDK 57. Not a SDK 57 breaking change, but a deprecation this project should be aware of if it still uses `@expo/vector-icons`.

---

## 3. SDK-coupled library latest-stable versions + target-SDK (57) support

"Target SDK" = SDK 57 = React Native 0.86 / React 19.2.3 / RN Web 0.21.0 / Android compile/target 36 / iOS 16.4+.

### Animation / gesture / screen native libraries (independent versioning)

| Library | Latest stable (as of 2026-08-06) | SDK 57 bundled version | Supports RN 0.86 / SDK 57? | Notes |
| --- | --- | --- | --- | --- |
| `react-native-reanimated` | **4.5.3** (4.5.0 released 2026-06-23; 4.5.3 is latest patch) | 4.5.x (commit `f076696` "Bump reanimated 4.5.1") | ✅ Yes — 4.5.0 explicitly fixed "Freezing animations after bump to RN 0.86.0-rc.3" | v4 line is New-Architecture only. Known Hermes V1 memory issue (see §2). |
| `react-native-worklets` | **0.10.1** stable (released 2026-07-01); **0.11.x** line also released (0.11.0/0.11.1/0.11.2/0.11.3 visible on GitHub releases) | 0.10.x | ✅ Yes (0.10 line pairs with reanimated 4.5.x) | Bundle Mode considered stable as of 0.10.0 (recommended). 0.11 line pairs with a newer reanimated; verify pairing before adopting. |
| `react-native-gesture-handler` | **3.0.2** (v3.0.0 major released; 3.0.2 dated 2026-06-18) | 2.32.x (SDK 57 bumped 2.31 → 2.32) | ✅ Yes — v3 supports RN 0.84+; v2.32.0+ supports RN 0.84+ | **See §4 — major v3 available but SDK 57 pins v2.** |
| `react-native-screens` | **4.26.2** (4.26.0 released 2026-07-10; supports RN 0.84+) | 4.x (SDK 57 compatible) | ✅ Yes — 4.26.0+ supports RN 0.84+; 4.25.0+ supports RN 0.82+ | **4.25.0+ dropped legacy/Old Architecture support** (New Arch only). v5.0.0-alpha.1 exists (experimental). |
| `react-native-safe-area-context` | **5.8.0** (published 2026-05-18) | 5.x | ✅ Yes (supports RN 0.86) | Maintained by AppAndFlow. No SDK-57-specific issues surfaced. |

### Expo-managed modules (version line tracks SDK where changes occurred)

> Note: Expo only republishes a module under a new SDK major when it has changes. Modules with no SDK-57-specific changes keep their last published version on npm `latest` but remain **SDK-57 compatible** per the Expo SDK v57 version reference (`docs.expo.dev/versions/v57.0.0`). The authoritative compatibility check is `npx expo install --fix` / `npx expo-doctor`, which resolves the correct version for the installed SDK.

| Library | npm `latest` observed | SDK 57 status | Supports SDK 57? |
| --- | --- | --- | --- |
| `expo` (core) | **57.0.10** | Latest stable = SDK 57 | ✅ |
| `expo-dev-client` | 55.0.17 (npm latest observed) | SDK 57 added a new iOS launcher setting (auto-launch recent project / show launcher) → a 57.x line exists; run `npx expo install --fix` to resolve | ✅ (use version resolved by `--fix`) |
| `expo-font` | 55.0.7 (npm latest observed) | Compatible; an upcoming web breaking change (removal of `Server.resetServerContext()`, per main-branch CHANGELOG "Unpublished") is **not yet in a stable release** | ✅ |
| `expo-haptics` | 55.0.14 (npm latest observed) | No SDK-57-specific changes; compatible | ✅ |
| `expo-linking` | 55.0.15 (npm latest observed) | No SDK-57-specific changes; compatible | ✅ |
| `expo-notifications` | **57.0.x** (confirmed published: `expo-notifications@57.0.1` in publish commit `b134c8d`) | Republished for SDK 57 | ✅ |
| `expo-router` | **57.0.x** (confirmed published: `expo-router@57.0.1`) | Republished for SDK 57 (additive Toolbar.Badge + fixes) | ✅ |
| `expo-splash-screen` | 57.x (package.json bumped in publish commit `b134c8d`) | Republished for SDK 57 | ✅ |
| `expo-sqlite` | 56.0.4 (npm latest observed) | No SDK-57-specific changes; compatible | ✅ |
| `expo-status-bar` | 55.0.6 (npm latest observed) | No SDK-57-specific changes; compatible | ✅ |
| `@expo/vector-icons` | **15.1.1** | **Deprecated** in SDK 56 in favor of scoped `@react-native-vector-icons/*` packages (codemod available). Still functional in SDK 57 but deprecated. | ✅ (deprecated) |

---

## 4. Lagging / surfaced libraries

1. **`react-native-gesture-handler` — major v3 available, SDK 57 pins v2.**
   Latest stable is **3.0.2** (released 2026-06-18), a new major. SDK 57 bundles the **2.32.x** line. v3 supports RN 0.84+ and therefore supports the SDK 57 baseline, but adopting v3 is a deliberate major-version migration (the `2 → 3` jump). A third-party backlog even groups "react-native-gesture-handler 2 → 3" with a future "Expo SDK 58" upgrade. **Action:** if this project needs gesture-handler v3 features, it requires an explicit major bump outside the SDK-pinned set; otherwise stay on the SDK-57-pinned 2.32.x.

2. **`react-native-screens` — 4.25.0+ dropped Old Architecture.**
   Latest stable **4.26.2** supports only New Architecture (legacy arch build will fail). This is fine for SDK 57 (New Arch only since SDK 55 / RN 0.83), but any project still on Old Architecture cannot use 4.25.0+. v5.0.0-alpha.1 is experimental and not stable. No lag vs SDK 57 otherwise.

3. **`react-native-worklets` — 0.11.x line exists alongside the SDK-57-pinned 0.10.x.**
   SDK 57 bundles 0.10.x (stable, Bundle Mode stable). The 0.11.x line is also released on GitHub but pairs with a newer reanimated; adopting 0.11 outside the SDK-pinned pairing should be verified against the reanimated compatibility matrix.

4. **`@expo/vector-icons` — deprecated.**
   Not "lagging" in support, but deprecated as of SDK 56 in favor of scoped `@react-native-vector-icons/*` packages. Still works on SDK 57 but should be migrated (codemod available) to avoid future removal.

5. **No library was found whose latest stable *fails to support* SDK 57 / RN 0.86.** All surfaced libraries either support the target SDK directly or have a newer major that also supports it (gesture-handler v3). The only "lag" is that SDK 57's pinned gesture-handler (v2) is one major behind the library’s latest stable (v3).

---

## 5. Sources

- Expo SDK 57 release notes — https://expo.dev/changelog/sdk-57 (published 2026-06-30)
- Expo SDK changelog index — https://expo.dev/changelog
- Expo SDK release timeline — https://expo.dev/sdk
- Expo SDK version reference (v57) — https://docs.expo.dev/versions/v57.0.0/ and https://docs.expo.dev/versions/latest/?redirected=
- Upgrade Expo SDK walkthrough (modDate 2026-07-29) — https://docs.expo.dev/workflow/upgrading-expo-sdk-walkthrough/
- Release statuses (modDate 2026-08-06) — https://docs.expo.dev/more/release-statuses/
- `expo` npm registry (dist-tags `latest: 57.0.10`) — https://registry.npmjs.org/expo and https://www.npmjs.com/package/expo
- `packages/expo/CHANGELOG.md` (57.0.9 - 2026-07-29; Node ^22.13.0 breaking change) — https://github.com/expo/expo/blob/main/packages/expo/CHANGELOG.md
- `expo/expo` main CHANGELOG (expo-font web breaking change, expo prebuild --clean) — https://github.com/expo/expo/blob/main/CHANGELOG.md
- `expo/expo` publish commit `b134c8d` (expo-router@57.0.1, expo-notifications@57.0.1, expo-splash-screen bump) — https://github.com/expo/expo/commit/b134c8d1eb906156ef7d5f6fee1a70ff0d9a8f22
- `expo/expo` `sdk-versions.json` (SDK 57 vs 56 platform matrix) — https://github.com/expo/expo/blob/main/docs/ui/components/SDKTables/sdk-versions.json
- `main...sdk-57` compare (reanimated 4.5.1 bump, router fixes) — https://github.com/expo/expo/compare/main...sdk-57
- Expo SDK 57 upgrade guide (Paddy B) — https://paddyb.com/tutorials/expo-sdk-57-upgrade-guide.html
- Sentry SDK 57 support issue (independent confirmation of 2026-06-30 release, RN 0.86, React 19.2) — https://github.com/getsentry/sentry-react-native/issues/6384
- `react-native-reanimated` 4.5.0 release (RN 0.86 freeze fix) — https://github.com/software-mansion/react-native-reanimated/releases/tag/4.5.0
- `react-native-reanimated` releases (4.5.3 latest) — https://github.com/software-mansion/react-native-reanimated/releases
- `react-native-worklets` 0.10.0 (Bundle Mode stable) — https://github.com/software-mansion/react-native-reanimated/releases/tag/worklets-0.10.0
- `react-native-worklets` 0.10.1 — https://github.com/software-mansion/react-native-reanimated/releases/tag/worklets-0.10.1
- `react-native-gesture-handler` repo (latest release v3.0.2 2026-06-18; v2.32.0+ supports RN 0.84+) — https://github.com/software-mansion/react-native-gesture-handler/
- `react-native-screens` 4.26.0 (supports RN 0.84+; 4.25.0 dropped legacy arch) — https://github.com/software-mansion/react-native-screens/releases/tag/4.26.0 and /releases
- `react-native-screens` npm (4.25.2 latest on npm page; 4.26.2 on GitHub releases) — https://www.npmjs.com/package/react-native-screens
- `react-native-safe-area-context` npm (5.8.0, 2026-05-18) — https://registry.npmjs.org/react-native-safe-area-context
- `expo-dev-client` npm — https://www.npmjs.com/package/expo-dev-client
- `expo-font` npm — https://www.npmjs.com/package/expo-font
- `expo-haptics` npm — https://www.npmjs.com/package/expo-haptics
- `expo-linking` npm — https://www.npmjs.com/package/expo-linking
- `expo-sqlite` npm — https://www.npmjs.com/package/expo-sqlite
- `expo-status-bar` npm — https://www.npmjs.com/package/expo-status-bar
- `@expo/vector-icons` npm (15.1.1; deprecation noted in SDK 56 changelog) — https://www.npmjs.com/package/@expo/vector-icons
- Expo SDK 56 changelog (`@expo/vector-icons` deprecation, codemod) — https://expo.dev/changelog/sdk-56
- Third-party SDK 58 backlog reference (Aiddoo/Aido-platform#619, 2026-07-10) — https://github.com/Aiddoo/Aido-platform/issues/619

---

### Method note
Per the global context7 rule, `ctx7` was used: `npx ctx7@latest library "Expo" ...` resolved to `/expo/expo`, then `npx ctx7@latest docs /expo/expo "Expo SDK 57 breaking changes upgrade path library versions React Native 0.86"` returned the core `expo` Node.js breaking change and the `sdk-versions.json` SDK 57/56 matrix (cited above). 2 of 3 allowed ctx7 commands used. `webfetch`/`exec(curl)` were unavailable in this subagent environment, so npm version confirmation was performed via web_search of npm registry pages.
