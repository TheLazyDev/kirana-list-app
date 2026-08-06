---
id: 05
label: wayfinder:grilling
title: Decide target versions + gap handling for uncoupled leaf libraries
type: grilling
status: resolved
blocked_by: [10]
---

## Question

Under "everything latest stable, no betas," decide the target versions for the uncoupled leaf libraries and how to handle any gap or breaking change: `zustand`, `react-native-mmkv`, `@shopify/flash-list`, `react-native-unistyles`, `react-native-nitro-modules`.

Ticket 10 confirms each lib's latest stable, any new major, and SDK 57 / RN 0.86 compatibility. Decisions to make live:

- If `react-native-unistyles` has a 3→4 major: decide whether to take it (stylesheet/API rewrite) or hold at latest 3.x — and what the rewrite entails.
- If `react-native-nitro-modules` latest is incompatible with the RN baseline: decide wait / pin / substitute.
- For any lib whose latest stable doesn't support the target SDK: wait / pin to last supporting stable / substitute. **No betas.**

If all leaf libs' latest stable are compatible with no breaking changes, this resolves trivially. The resolution becomes the leaf-libs section of the spec. (Drizzle is handled separately in ticket 11.)

## Resolution

**Resolved 2026-08-06.** Three decisions, all confirmed by the human. Installed vs latest-stable versions verified live via `npm view` on 2026-08-06. All five leaf libs + TypeScript are compatible with SDK 57 / RN 0.86.

### 1. `react-native-mmkv` — migrate to v4.3.2 (major v3→v4)

Installed: `3.3.3` (latest v3, EOL — last v3 release Sep 2025). Latest stable: `4.3.2` (Nitro rewrite). v4 has 4 breaking changes, all mechanical:
1. `new MMKV()` → `createMMKV()`
2. `.delete()` → `.remove()`
3. `AppGroup` → `AppGroupIdentifier` (Info.plist — **not used by this project**)
4. Requires `react-native-nitro-modules` as peer (already installed at 0.36.1, satisfies `*`)

**Migration surface: one file, two line changes.** The project's entire MMKV usage is `src/store/storage.ts` (11 lines):
- Line 1: `import { MMKV } from 'react-native-mmkv'` → `import { createMMKV } from 'react-native-mmkv'`
- Line 4: `export const storage = new MMKV({ id: 'kiranaList-v1' })` → `createMMKV({ id: 'kiranaList-v1' })`
- Line 10: `removeItem: (name) => storage.delete(name)` → `storage.remove(name)`

No other file touches MMKV directly — it's wrapped behind the Zustand storage adapter. v3 is EOL; v4 is the actively maintained line.

### 2. `typescript` — adopt v7.0.2 (major v6→v7, Go rewrite)

Installed: `6.0.3` (pin `~6.0.3`). Latest stable: `7.0.2` (released July 8, 2026 — native Go port, 8-12x faster). Microsoft designed it as a **drop-in from 6.0**: "Practically any TypeScript code that compiles cleanly with TypeScript 6.0 (with `stableTypeOrdering` on, and without any `ignoreDeprecations` flag set) should compile identically in TypeScript 7.0."

The project's tsconfig is clean — no deprecated flags, already matches TS 7's defaults (`strict: true`, `module: preserve`, `target: ESNext`, `moduleResolution: bundler`). No `ignoreDeprecations`, no `baseUrl`, no `target: es5`, no AMD/UMD. The project doesn't use tools that depend on the TS compiler API programmatically (no typescript-eslint, no Vue/Angular/Svelte) — the "no stable programmatic API until 7.1" caveat doesn't apply. Expo/Metro/Babel strip types via Babel; `tsc --noEmit` is only for type checking.

### 3. Trivial bumps (no decision needed — latest stable, no breaking changes)

| Library | Installed → Latest | Change | Notes |
|---|---|---|---|
| `zustand` | 5.0.14 → 5.0.14 | **already current** | Pure JS, no native deps |
| `@shopify/flash-list` | 2.0.2 → 2.3.2 | minor | Already on v2 major; new features: `inverted` prop, masonry improvements, sticky header zIndex |
| `react-native-unistyles` | 3.2.5 → 3.3.0 | minor | No v4 exists; v2→v3 already done; requires nitro `>= 0.35.2` (satisfied) |
| `react-native-nitro-modules` | 0.36.1 → 0.36.5 | patch | Adds RN 0.87+ forward-compat + bug fixes; aligns nitro across unistyles + MMKV v4 |

No app-code changes required for any of these.

### Spec section (uncoupled leaf libs) — for handoff

> **Stage 3: Uncoupled leaf libraries.**
> - **`react-native-mmkv`**: migrate to `4.3.2` (major v3→v4, Nitro rewrite). Code change in `src/store/storage.ts`: `import { MMKV }` → `import { createMMKV }`, `new MMKV({...})` → `createMMKV({...})`, `storage.delete(name)` → `storage.remove(name)`. Install `react-native-mmkv@^4`. Nitro peer already satisfied.
> - **`typescript`**: bump to `7.0.2` (major v6→v7, Go rewrite, drop-in). Update pin in devDependencies. No tsconfig changes needed (already matches TS 7 defaults). Verify via `tsc --noEmit`.
> - **`@shopify/flash-list`**: bump to `2.3.2` (minor). No code changes.
> - **`react-native-unistyles`**: bump to `3.3.0` (minor). No code changes.
> - **`react-native-nitro-modules`**: bump to `0.36.5` (patch). No code changes. Aligns nitro across unistyles + MMKV v4.
> - **`zustand`**: already at `5.0.14` (latest). No action.
> - Verification: `tsc --noEmit` clean + EAS preview build succeeds + app boots with existing flows intact.
