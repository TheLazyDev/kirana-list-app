# Latest Stable Expo SDK Research Findings

## Latest stable SDK

**Expo SDK 57.0.0** is the latest stable release as of July 2026.

- **Release Date**: June 30, 2026
- **Status**: Stable (not beta/preview)
- **Source**: [Expo SDK 57 Changelog](https://expo.dev/changelog/sdk-57)

SDK 57 is described as a "small, focused release" that brings React Native 0.86 to Expo. It represents a shift toward a new Expo SDK release cadence, providing simple non-breaking upgrades between more significant releases.

## Pinned baselines

Expo SDK 57.0.0 pins the following dependency versions:

| Dependency | Version | Previous (SDK 56) |
|------------|---------|-------------------|
| React Native | 0.86 | 0.85 |
| React | 19.2.3 | 19.2.3 (unchanged) |
| React Native Web | 0.21.0 | 0.21.0 (unchanged) |
| React Native TV | 0.86-stable | 0.85-stable |
| Minimum Node.js | 22.13.x | 20.19.x |

**Source**: [Expo SDK Reference](https://docs.expo.dev/versions/v57.0.0)

**Note**: React Native 0.86 is intended to have no breaking changes from 0.85, making this a straightforward upgrade. The project is already on RN 0.86.0 and React 19.2.3, so the RN/React baseline is effectively already at the SDK 57 target — only the `expo` and `expo-*` packages need bumping.

## Upgrade path from SDK 56

The recommended upgrade path from SDK 56 to SDK 57 is:

### Primary Method (Recommended)
```bash
npx expo install expo@^57.0.0 --fix
```

This single command:
- Upgrades the `expo` package to SDK 57
- Automatically fixes all other dependencies to match SDK 57 versions
- Handles React Native, React, and all Expo SDK packages

### Alternative Manual Method
```bash
# pnpm (as used by this project)
pnpm add expo@^57.0.0
```

### For Projects Using Continuous Native Generation (CNG)
If you use CNG (prebuild):
1. Delete the `android` and `ios` directories if they were generated for a previous SDK version
2. They will be re-generated next time you run:
   - `npx expo run:ios`
   - `npx expo prebuild`
   - EAS Build

### For Projects NOT Using CNG
1. Run `npx pod-install` if you have an `ios` directory
2. Apply relevant changes from the [Native project upgrade helper](https://docs.expo.dev/bare/upgrade/?fromSdk=56&toSdk=57)
3. Consider adopting prebuild for easier future upgrades

**Sources**: 
- [Expo SDK 57 Changelog - Upgrade Instructions](https://expo.dev/changelog/sdk-57)
- [Upgrading Expo SDK Walkthrough](https://docs.expo.dev/workflow/upgrading-expo-sdk-walkthrough/)

## Breaking changes affecting config

### Plugins Array
The project's current plugin configuration in `app.json`:
```json
"plugins": [
  "expo-router",
  ["expo-notifications", { "icon": "./assets/icon.png", "color": "#34D399" }],
  ["expo-splash-screen", { "backgroundColor": "#0D1F1A", "image": "./assets/splash-icon.png", "imageWidth": 200 }]
]
```

**Status**: No breaking changes for these plugins in SDK 57.

- **expo-router**: No config changes required.
- **expo-notifications**: No breaking config changes. `icon` and `color` still supported.
- **expo-splash-screen**: No breaking config changes. `backgroundColor`, `image`, `imageWidth` unchanged.

### experiments.typedRoutes
**Status**: No breaking changes. Remains valid in SDK 57. Still beta, enabled via the same flag.

### Splash-screen Config Shape
**Status**: No breaking changes. Current config-plugin format is correct for SDK 57.

### Notifications Config
**Status**: No breaking changes. `icon` and `color` still supported.

### Other Breaking Changes (Not Affecting Config, but Affecting App Code)
1. **expo-permissions removed**: legacy permissions API gone. Project does not use it.
2. **expo-keep-awake moved**: merged into `expo-power-mode`. Project does not use it.
3. **Router history API changed**: if accessing `navigation.getState().history` directly, migrate to `useNavigationHistory` hook. Check app code.
4. **Modal presentationStyle defaults**: modals now default to `pageSheet` on iOS instead of `formSheet`. Check if app relies on old default.
5. **Search params must be serializable**: complex objects in search params no longer silently stringified. Check if app passes complex objects in search params.

**Source**: [Expo SDK 57 Upgrade Guide - Breaking Changes](https://paddyb.com/tutorials/expo-sdk-57-upgrade-guide.html)

## Android SDK requirements

**Status**: No changes required.

| Requirement | SDK 57 | SDK 56 | Change |
|-------------|--------|--------|--------|
| Android version (min) | 7+ (API 24) | 7+ (API 24) | None |
| compileSdkVersion | 36 | 36 | None |
| targetSdkVersion | 36 | 36 | None |
| buildToolsVersion | 36.0.0 | 36.0.0 | None |

**Source**: [Expo SDK Reference - Platform Requirements](https://docs.expo.dev/versions/v57.0.0)

The project's `app.json` does not explicitly set these values, so it uses defaults. Defaults unchanged → no manual configuration required.

## Babel/metro changes

**Status**: No breaking changes.

### Babel Preset
The project has a custom `babel.config.js` using `babel-preset-expo`. This remains the correct preset for SDK 57. SDK 57's `babel-preset-expo` includes new optional features:
- `react-compiler`: requires `experiments.reactCompiler: true` in app.json
- `minifyTypeofWindow`: transform `typeof window` checks
- `reanimated`: control reanimated plugin inclusion (default: true)
- `worklets`: control worklets plugin inclusion (default: true)

These are optional; no changes required unless the project wants them.

**Source**: [Babel Configuration - SDK 57](https://docs.expo.dev/versions/v57.0.0/config/babel/)

### Metro Config
The project has a custom `metro.config.js` using `@expo/metro-config`. This remains correct for SDK 57. The "exotic mode" transformer was removed in SDK 51; `@expo/metro-config/transformer` no longer exists. Not relevant — project uses default config.

**Source**: [@expo/metro-config README](https://unpkg.com/@expo/metro-config@57.0.3/README.md)

## Critical Requirement: Node.js Version

SDK 57 requires Node.js 22.13.x or later, up from SDK 56's 20.19.x.

**Action required before upgrading**:
1. Check current Node.js version: `node --version`
2. If < 22.13, upgrade to Node.js 22.13.x or later
3. Update CI/CD pipelines / `.nvmrc` if present

**Source**: [Node.js Version Bump PR](https://github.com/expo/expo/pull/47202)

## Summary

### Upgrade Complexity: LOW

SDK 57 is explicitly designed as "the easiest Expo SDK upgrade you've ever made" with no user-facing breaking changes in the React Native upgrade itself. The project is already on RN 0.86.0 / React 19.2.3, which matches the SDK 57 baseline — so the upgrade is essentially just bumping the `expo` and `expo-*` packages.

### Required Actions
1. **Upgrade Node.js** to 22.13.x or later (if not already)
2. **Run upgrade command**: `npx expo install expo@^57.0.0 --fix`
3. **Delete android/ios directories** if using CNG (optional but recommended)
4. **Test the app** — especially navigation (router history API), modal presentation, search params

### No Changes Required
- `app.json` plugins array
- `experiments.typedRoutes`
- Splash screen / notifications config shape
- Android SDK requirements
- Babel preset / metro config (current custom configs remain valid)

## Sources
1. [Expo SDK 57 Changelog](https://expo.dev/changelog/sdk-57)
2. [Expo SDK Reference - v57.0.0](https://docs.expo.dev/versions/v57.0.0)
3. [Upgrading Expo SDK Walkthrough](https://docs.expo.dev/workflow/upgrading-expo-sdk-walkthrough/)
4. [expo-splash-screen SDK 57 Docs](https://docs.expo.dev/versions/v57.0.0/sdk/splash-screen/)
5. [expo-notifications SDK 57 Docs](https://docs.expo.dev/versions/v57.0.0/sdk/notifications/)
6. [expo-router SDK 57 Docs](https://docs.expo.dev/versions/v57.0.0/sdk/router/)
7. [Typed Routes Documentation](https://docs.expo.dev/router/reference/typed-routes)
8. [Babel Configuration - SDK 57](https://docs.expo.dev/versions/v57.0.0/config/babel/)
9. [Node.js Version Bump PR](https://github.com/expo/expo/pull/47202)
10. [Expo SDK 57 Upgrade Guide](https://paddyb.com/tutorials/expo-sdk-57-upgrade-guide.html)
