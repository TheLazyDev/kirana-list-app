---
id: 06
label: wayfinder:grilling
title: Decide config-file changes for the target SDK
type: grilling
status: resolved
blocked_by: [08]
---

## Question

Decide what config changes the spec prescribes for `babel.config.js`, `metro.config.js`, `tsconfig.json`, and `app.json` to match the target SDK's documented recommended setup. Ticket 01 found no config breaking changes for SDK 57; ticket 08 confirms whether SDK 57 is still the target or a newer SDK has dropped with config changes. If still SDK 57, this resolves trivially (spec: no config changes required). If SDK 58+, decide the config shape per its docs (consult Context7). Do not introduce config the SDK doesn't ask for — match the documented recommended setup. The resolution becomes the config section of the spec.

## Resolution

**Resolved 2026-08-06.** Confirmed by the human. Target SDK remains 57 (no SDK 58). SDK 57 itself requires no config changes (ticket 08 confirmed; ticket 01 found none). However, one version decision from ticket 03 has a config impact.

### Config changes prescribed

**1. `app.json` — add `"@react-native-vector-icons/ionicons"` to `plugins` array.**

The `@react-native-vector-icons/ionicons` package (ticket 03's migration target) ships an Expo config plugin that registers the icon font with the native build (`UIAppFonts` in Info.plist on iOS). The official setup guide requires adding it to the `plugins` array. Without this, the icon font won't be linked and icons won't render on device. The current `@expo/vector-icons` package does not need a plugin entry — the new scoped package does.

Change:
```json
"plugins": [
  "expo-router",
  ["expo-notifications", { "icon": "./assets/icon.png", "color": "#34D399" }],
  ["expo-splash-screen", { "backgroundColor": "#0D1F1A", "image": "./assets/splash-icon.png", "imageWidth": 200 }],
  "expo-font",
  "expo-sqlite",
  "expo-status-bar",
  "@react-native-vector-icons/ionicons"   // ← ADD
]
```

### No config changes required (verified)

| File | Why no change |
|---|---|
| `babel.config.js` | Worklets 0.11 plugin path `'react-native-worklets/plugin'` unchanged (verified: same export as 0.10). Unistyles plugin `'react-native-unistyles/plugin'` unchanged (3.2→3.3 is minor). `inline-import` plugin unaffected. |
| `metro.config.js` | No changes from any version decision. `sourceExts.push('sql')` stays. |
| `tsconfig.json` | Already matches TS 7 defaults (`strict: true`, `module: preserve`, `target: ESNext`, `moduleResolution: bundler`). No deprecated flags. No `ignoreDeprecations`. (Verified in ticket 05.) |
| `app.json` (other fields) | SDK 57 introduced no app.json schema changes. MMKV v4 has no app.json plugin. Gesture-handler v3 has no config plugin. |

### Spec section (config) — for handoff

> **Config changes: one addition to `app.json`.**
> - Add `"@react-native-vector-icons/ionicons"` to the `plugins` array in `app.json` (required by the vector-icons migration in ticket 03 — registers the icon font with the native build).
> - No changes to `babel.config.js`, `metro.config.js`, or `tsconfig.json`.
> - After adding the plugin, run `npx expo prebuild` (or a fresh EAS build) to regenerate the native project with the font linked.
