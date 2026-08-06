---
id: 10
label: wayfinder:research
title: Confirm latest stable + breaking changes for uncoupled leaf libraries (Aug 2026)
type: research
status: closed
blocked_by: []
---

## Question

As of 2026-08-06, confirm for each uncoupled leaf library its latest *stable* version, any new major since the project's pin, breaking changes, and compatibility with Expo SDK 57 / RN 0.86 (or the newer SDK if 08 finds one):

- `zustand` (^5.0.3)
- `react-native-mmkv` (^3.1.0)
- `@shopify/flash-list` (2.0.2)
- `react-native-unistyles` (3.2.5 — is there a 4.x major? what does migration entail?)
- `react-native-nitro-modules` (0.36.1 — compatible with the RN baseline?)

Use Context7 (`npx ctx7@latest`) for the libs with likely breaking changes (unistyles, flash-list, nitro) and web/npm for version numbers. Write findings to `.wayfinder/research/10-leaf-libs-currency.md`.

## Resolution

**All five leaf libs are compatible with Expo SDK 57 / RN 0.86. No blocking incompatibilities.** One major migration surfaced.

| Library | Pin | Latest stable | New major? | Compat? |
|---|---|---|---|---|
| zustand | ^5.0.3 | 5.0.14 (May 28) | No | Yes (pure JS) |
| react-native-mmkv | ^3.1.0 | 4.3.2 (Jun 22) | **YES — v4** | Yes (v4 needs RN 0.76+) |
| @shopify/flash-list | 2.0.2 | 2.3.2 (Jun 10) | No | Yes (new arch, JS-only) |
| react-native-unistyles | 3.2.5 | 3.3.0 (Jul 10) | **No (no v4 exists)** | Yes (needs RN 0.78+) |
| react-native-nitro-modules | 0.36.1 | 0.36.3 (~Jul 27) | No | Yes (needs RN 0.75+) |

**Decisions surfaced for ticket 05:**
1. **MMKV v3→v4 is the only major migration.** V4 is a Nitro Module rewrite with 4 breaking changes: `new MMKV()`→`createMMKV()`, `.delete()`→`.remove()`, `AppGroup`→`AppGroupIdentifier`, new `react-native-nitro-modules` peer dep (already satisfied). `^3.1.0` caret won't cross the major boundary — explicit upgrade required. Risk LOW-MEDIUM (mechanical).
2. **Unistyles 4.x does NOT exist** — latest is 3.3.0 (minor bump). No rewrite needed; the v2→v3 migration already happened and the project is on v3.
3. **Nitro 0.36.1 is compatible with RN 0.86** — 0.36.3 recommended (adds RN 0.87+ forward-compat + bug fixes) but not required.
4. **Flash-list 2.0.2→2.3.2** is a straightforward minor bump, no breaking changes.
5. **zustand 5.0.3→5.0.14** is a patch/minor bump, no breaking changes.

Findings: [.wayfinder/research/10-leaf-libs-currency.md](../research/10-leaf-libs-currency.md)
