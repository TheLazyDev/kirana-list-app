# Wayfinder Ticket 10: Uncoupled Leaf Library Currency Check

**Research date:** 2026-08-06
**Target baseline:** Expo SDK 57 / React Native 0.86 (latest shipped SDK as of research date)
**Method:** ctx7 docs (react-native-unistyles, react-native-nitro-modules), npm registry + GitHub releases/changelogs via web search

---

## Baseline Context: Expo SDK 57 / React Native 0.86

- **Expo SDK 57** released **June 30, 2026** — a small, focused release that brings React Native 0.86 to Expo. Marketed as the easiest SDK upgrade ever; intended as a non-breaking upgrade from SDK 56. React version unchanged at 19.2.
  - Source: https://expo.dev/changelog/sdk-57
- **React Native 0.86** released **June 11, 2026** — second RN release with "no user-facing breaking changes" (after 0.83). Includes edge-to-edge support on Android 15+, DevTools improvements. 0.83.x moves to unsupported.
  - Source: https://reactnative.dev/blog/2026/06/11/react-native-0.86
- **New Architecture** is enabled by default since RN 0.83+, so SDK 57 / RN 0.86 ships with New Arch on.
- **No newer SDK has shipped** as of 2026-08-06; next SDK expected ~September/October 2026.

---

## Per-Library Findings

### 1. zustand

| Field | Value |
|---|---|
| **(a) Current pin** | `^5.0.3` |
| **(b) Latest stable + date** | `5.0.14` — published 2026-05-28 |
| **(c) New major since pin?** | **No.** Still on v5 line (5.0.3 → 5.0.14, patch/minor only) |
| **(d) Breaking changes** | None. All releases are patch/minor within v5. |
| **(e) SDK 57 / RN 0.86 compat** | **Fully compatible.** Pure JS state management library — no native code, no RN version dependency. Works with any React/RN version. |

**Sources:**
- https://www.npmjs.com/package/zustand
- https://github.com/pmndrs/zustand/releases (v5.0.14, May 28 2026)
- https://releasealert.dev/github/pmndrs/zustand

---

### 2. react-native-mmkv

| Field | Value |
|---|---|
| **(a) Current pin** | `^3.1.0` |
| **(b) Latest stable + date** | `4.3.2` — published 2026-06-22 |
| **(c) New major since pin?** | **YES — v4.0.0** (released Oct 2025; latest 4.3.2 Jun 2026). The `^3.1.0` caret will NOT cross the major boundary. |
| **(d) Breaking changes** | **Major rewrite to Nitro Module.** See migration notes below. |
| **(e) SDK 57 / RN 0.86 compat** | **v4: Compatible.** V4 requires RN 0.76+ (Nitro requires RN 0.75+). RN 0.86 exceeds this. V4 works on both old and new architecture (until RN 0.82 at least for old arch; new arch is default on 0.86). |

**v4 Breaking Changes (V3 → V4 Upgrade Guide):**
1. **Nitro Modules peer dependency required:** Must install `react-native-nitro-modules` alongside `react-native-mmkv`. The project already has nitro-modules pinned at 0.36.1, so this dependency is satisfied.
2. **`new MMKV()` → `createMMKV()`:** The `MMKV` JS class no longer exists — it's now purely native. All instantiation must change from `const storage = new MMKV()` to `const storage = createMMKV()`.
3. **`.delete()` → `.remove()`:** Renamed because `delete` is a reserved keyword in C++.
4. **`AppGroup` → `AppGroupIdentifier`:** Info.plist key renamed for Apple naming compliance.
5. V4 now uses `MMKVCore` from CocoaPods/Gradle instead of shipping as source (avoids duplicate symbols).

**Sources:**
- https://github.com/mrousavy/react-native-mmkv/blob/main/docs/V4_UPGRADE_GUIDE.md
- https://github.com/mrousavy/react-native-mmkv/releases/tag/v4.0.0
- https://deepwiki.com/mrousavy/react-native-mmkv/8-v4-migration-guide
- https://www.npmjs.com/package/react-native-mmkv (v4.3.2, Jun 22 2026)
- https://github.com/mrousavy/react-native-mmkv/ (README: "V4 requires react-native 0.76 or higher")

---

### 3. @shopify/flash-list

| Field | Value |
|---|---|
| **(a) Current pin** | `2.0.2` |
| **(b) Latest stable + date** | `2.3.2` — published 2026-06-10 |
| **(c) New major since pin?** | **No.** Still on v2 line (2.0.2 → 2.3.2, minor/patch only). The v1→v2 major already happened (the project is already on v2). |
| **(d) Breaking changes** | None within v2. The v2 major itself was a ground-up rewrite (new arch only, JS-only, no estimates required, `MasonryFlashList` deprecated in favor of `masonry` prop, `CellContainer` removed). But the project is already on v2, so only minor/patch updates apply. |
| **(e) SDK 57 / RN 0.86 compat** | **Compatible.** FlashList v2 is new-architecture only and JS-only (no native code). RN 0.86 / SDK 57 ships with New Arch enabled by default. Confirmed working with Expo SDK 53+; SDK 57 is well above that. |

**Notable minor features added since 2.0.2:**
- `inverted` prop (v2.3.0)
- `maintainVisibleContentPosition` config with `startRenderingFromBottom` for chat interfaces
- `masonry` prop for varying-height grid layouts
- Sticky header zIndex configuration
- Multiple recycling pools via `getItemType`

**Sources:**
- https://www.npmjs.com/package/@shopify/flash-list (v2.3.2, Jun 10 2026)
- https://github.com/Shopify/flash-list/releases (v2.3.2 latest)
- https://github.com/Shopify/flash-list/blob/main/documentation/docs/v2-changes.md
- https://github.com/Shopify/flash-list/blob/main/documentation/docs/v2-migration.md
- https://shopify.github.io/flash-list/docs/

---

### 4. react-native-unistyles

| Field | Value |
|---|---|
| **(a) Current pin** | `3.2.5` |
| **(b) Latest stable + date** | `3.3.0` — published 2026-07-10 |
| **(c) New major since pin?** | **No.** There is **no v4.x major**. The latest is 3.3.0 (a minor bump from 3.2.5). The v2→v3 migration already happened in the past; the project is already on v3. |
| **(d) Breaking changes** | None (minor release within v3). The v2→v3 migration was the major rewrite (StyleSheet.configure replacing UnistylesRegistry, full polyfill import, React 19+ / New Arch requirement). Since the project is already on v3.2.5, updating to 3.3.0 is non-breaking. |
| **(e) SDK 57 / RN 0.86 compat** | **Compatible.** Unistyles v3 requires RN 0.78+, React 19+, New Architecture, `react-native-nitro-modules`, and `react-native-edge-to-edge`. Expo SDK 53+ required. SDK 57 / RN 0.86 satisfies all of these (React 19.2, New Arch default). Not compatible with Expo Go — requires dev client or prebuild. |

**Unistyles ↔ Nitro compatibility table (from GitHub README):**
| react-native-unistyles | Minimum react-native-nitro-modules |
|---|---|
| >= 3.0.0 | >= 0.33.9 |
| >= 3.1.0 | >= 0.35.0 |
| >= 3.2.0 | >= 0.35.2 |

The project's nitro pin (0.36.1) satisfies the requirement for unistyles 3.2.5 and 3.3.0 (>= 0.35.2). No nitro upgrade required for the unistyles bump.

**ctx7 docs findings:** The ctx7 documentation for react-native-unistyles (`/jpudysz/react-native-unistyles`) confirmed the v3 API (StyleSheet.create with theme functions, miniRuntime functions, useVariants). The migration skill documented is v2→v3, not v3→v4. No v4 exists in docs or npm.

**Sources:**
- https://www.npmjs.com/package/react-native-unistyles (v3.3.0, Jul 10 2026)
- https://github.com/jpudysz/react-native-unistyles/releases (v3.3.0 latest, no v4 tags)
- https://github.com/jpudysz/react-native-unistyles (README compat table)
- ctx7 docs: `/jpudysz/react-native-unistyles` — v3 API reference, v2→v3 migration skill

---

### 5. react-native-nitro-modules

| Field | Value |
|---|---|
| **(a) Current pin** | `0.36.1` |
| **(b) Latest stable + date** | `0.36.3` — published ~2026-07-27/28 (per npmjs.com; 0.36.2 GitHub release dated Jul 27 2026). Note: registry.npmjs.org API cached at 0.36.1 (Jun 30), but npmjs.com and UNPKG confirm 0.36.3 exists. |
| **(c) New major since pin?** | **No.** Still on 0.x line (0.36.1 → 0.36.3, patch only). Nitro has not reached 1.0. |
| **(d) Breaking changes** | None in 0.36.2/0.36.3 (patch releases). 0.36.2 adds RN 0.87+ support and bug fixes. |
| **(e) SDK 57 / RN 0.86 compat** | **Compatible.** Nitro requires RN 0.75+ (iOS: Xcode 16.4+, Swift 5.9+; Android: compileSdkVersion 34+, NDK 27+). RN 0.86 exceeds the minimum. The 0.36.2 release specifically adds "support for RN 0.87+ by overloading new `installJSIBindingsWithRuntime`" — this is forward-compat for the next RN version, not a requirement. **0.36.1 (current pin) works with RN 0.86.** |

**ctx7 docs findings:** The ctx7 documentation for Nitro (`/mrousavy/nitro`) confirmed minimum requirements: RN 0.75+ for both iOS and Android. Nitro Views require RN 0.78+ and new architecture. No breaking changes documented for 0.36.x patches.

**Recommendation:** Upgrade from 0.36.1 → 0.36.3 to pick up RN 0.87+ forward-compatibility and bug fixes (HardwareBuffer calculation fixes, dead runtime cache entry fix, performance improvement for Record conversion). Low risk — patch-level changes only.

**Sources:**
- https://www.npmjs.com/package/react-native-nitro-modules (v0.36.3, updated Jul 27 2026)
- https://github.com/mrousavy/nitro/releases/tag/v0.36.2 (Jul 27 2026 — RN 0.87+ support)
- https://github.com/mrousavy/nitro/compare/v0.36.1...v0.36.2
- https://releasealert.dev/npmjs/_/react-native-nitro-modules
- https://app.unpkg.com/react-native-nitro-modules@0.36.3
- ctx7 docs: `/mrousavy/nitro` — minimum requirements, getting started

---

## Summary Table

| Library | Current Pin | Latest Stable | Published | New Major? | Action Required | RN 0.86 / SDK 57 Compatible? |
|---|---|---|---|---|---|---|
| zustand | ^5.0.3 | 5.0.14 | 2026-05-28 | No | Bump patch (optional) | Yes (pure JS) |
| react-native-mmkv | ^3.1.0 | 4.3.2 | 2026-06-22 | **YES (v4)** | **Migration required** (Nitro rewrite) | Yes (v4 needs RN 0.76+) |
| @shopify/flash-list | 2.0.2 | 2.3.2 | 2026-06-10 | No | Bump minor (low risk) | Yes (new arch only, JS-only) |
| react-native-unistyles | 3.2.5 | 3.3.0 | 2026-07-10 | No (no v4 exists) | Bump minor (low risk) | Yes (needs RN 0.78+, New Arch) |
| react-native-nitro-modules | 0.36.1 | 0.36.3 | ~2026-07-27 | No | Bump patch (recommended) | Yes (needs RN 0.75+) |

---

## Decisions Surfaced

1. **react-native-mmkv 3→4 migration IS required** if the project wants to stay current. This is the only library with a new major since the project's pin. The migration involves:
   - Adding `react-native-nitro-modules` as a direct dependency (already present at 0.36.1 — satisfied)
   - Code changes: `new MMKV()` → `createMMKV()`, `.delete()` → `.remove()`, `AppGroup` → `AppGroupIdentifier` in Info.plist
   - The caret `^3.1.0` will NOT auto-upgrade to v4; an explicit `npm install react-native-mmkv@^4` is needed
   - **Risk: LOW-MEDIUM.** Only 4 breaking changes, all mechanical. The project already has nitro-modules installed. V4 is compatible with RN 0.86.
   - **Decision needed:** Stay on v3 (still functional, 3.3.3 was last v3 release Sep 2025) or migrate to v4 for long-term support?

2. **react-native-unistyles 4.x does NOT exist.** No v4 major has shipped. The latest is 3.3.0 (minor bump from 3.2.5). The v2→v3 rewrite already happened and the project is already on v3. No rewrite needed. Bumping 3.2.5 → 3.3.0 is a low-risk minor update.

3. **react-native-nitro-modules 0.36.1 is compatible with RN 0.86.** No incompatibility. The 0.36.2 patch adds RN 0.87+ forward-compatibility (not required for 0.86 but recommended for future-proofing). Upgrade to 0.36.3 is low-risk.

4. **@shopify/flash-list 2.0.2 → 2.3.2 is a straightforward minor bump.** No breaking changes within v2. The project is already on the v2 major (new arch only, JS-only). New features available: `inverted` prop, masonry improvements, sticky header zIndex config.

5. **zustand requires no action.** Still on v5, pure JS, no native dependencies. Latest 5.0.14 is a patch bump from 5.0.3.

6. **All five libraries are compatible with Expo SDK 57 / React Native 0.86.** No blocking incompatibilities. The only migration work is MMKV v3→v4 (if the team chooses to upgrade). All other updates are minor/patch bumps with no breaking changes.

7. **Nitro ecosystem alignment:** If MMKV is upgraded to v4, it becomes a Nitro Module alongside unistyles (which already depends on nitro). This consolidates the native bridge layer. The project's nitro-modules pin (0.36.1) satisfies both unistyles 3.x and MMKV v4 peer requirements. Upgrading nitro to 0.36.3 would align all three.
