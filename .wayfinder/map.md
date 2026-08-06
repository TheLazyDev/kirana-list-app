---
id: map
label: wayfinder:map
title: Update everything in KiranaList
status: open
---

# Update everything in KiranaList

## Destination

A decision-complete upgrade spec, handed off to execute, that brings every dependency in `package.json` to its latest stable release — the Expo SDK cascade (RN/React/`expo-*`), the Drizzle RC→stable resolution + v1→v2 `relations` migration, and the minor-lib sweep (Unistyles, Zustand, MMKV, Flash List, Nitro, TypeScript) — with no hard caps: any library lacking stable support for the newest SDK surfaces as a decision (wait / pin / substitute), never a beta. New Architecture + Hermes remain. The map resolves **decisions only**; the spec is the deliverable.

## Notes

- **Plan, don't do.** This map resolves decisions and produces a spec to hand off — it does not perform the bumps. (A prior posture executed the SDK 56→57 bump as a task; that walked step stays in Decisions-so-far. On 2026-08-06 the open task tickets were re-oriented to decision tickets under the plan-only posture.)
- **Tracker:** local-markdown (`.wayfinder/`). Map is `map.md`; tickets are `tickets/<NN>-<slug>.md`. Blocking via `blocked_by` frontmatter.
- **Scope:** everything — `dependencies`, `devDependencies`, and config files (babel, metro, tsconfig, app.json).
- **Version policy:** everything to latest stable. **No betas or RCs.** If a lib's only path to the newest SDK is a prerelease, that's a decision ticket (wait for stable / pin to last supporting stable / substitute) — never pull a prerelease. (Note: `drizzle-orm` is currently on `1.0.0-rc.4`, which violates this policy — ticket 11 resolves it.)
- **Sequencing (staged, with checkpoints):** (1) Expo SDK + cascading RN/React/`expo-*` → (2) Drizzle RC→stable + v2 `relations` migration → (3) minor libs. Checkpoint after each stage = the done bar below.
- **On-device data:** throwaway — wipe OK. The Drizzle migration is code-only, no data-preservation concern.
- **Done bar (per stage, and the spec's acceptance):** `tsc --noEmit` clean + EAS preview build succeeds + app boots on device/emulator with existing feature flows intact (per CLAUDE.md).
- **Skills every session should consult:** `/grilling`, `/domain-modeling` when a decision needs sharpening; Context7 (`npx ctx7@latest`) for library/SDK docs (per global rule).

## Decisions so far

- [Research the latest stable Expo SDK and its RN/React baseline](tickets/01-research-latest-expo-sdk.md) — Latest stable (Jul 25) is **Expo SDK 57** (RN 0.86 / React 19.2.3, already matched). Node 22.13+ required. No config/Android SDK breaking changes; three app-code checks (router history, modal presentationStyle, search-param serialization).
- [Research drizzle-orm/drizzle-kit latest stable and breaking changes vs 1.0.0-rc.4](tickets/04-research-drizzle-stable-breaking-changes.md) — No stable 1.0 yet (Jul 25); latest stable 0.45.2, project on rc.4. No version bump, but code uses deprecated v1 `relations` API — must migrate to `defineRelations()` (v2) in `schema.ts` + `client.ts` + regenerate migrations.
- [Bump Expo SDK + React Native / React to the new baseline](tickets/02-task-bump-expo-sdk-baseline.md) — SDK 56→57 applied (executed under the prior posture); all `expo-*` + reanimated/screens/worklets bumped to the SDK 57 matrix. RN 0.86/React 19.2.3 unchanged. App-code checks clean. Fixed a latent `babel-plugin-inline-import` devDep gap. Metro boots, Android bundle clean.
- [Confirm drizzle-orm/drizzle-kit latest stable (Aug 2026) and v2 breaking changes](tickets/09-research-drizzle-currency.md) — No 1.0 stable yet; latest stable 0.45.2/0.31.10, project already on rc.4 (newest available). v2 breaking changes re-confirmed: `relations()`→`defineRelations()` (rc.4 finalized sqlite RQBv1 removal), v3 migration folders, RQBv2 array mode. NEW: optional async expo-sqlite driver at `drizzle-orm/expo-sqlite/async`. Recommendation: accept rc.4 as a documented "no-betas" exception — the real work is code migration, not a version bump.
- [Confirm Expo SDK currency (Aug 2026) and SDK-coupled lib latest-stable support](tickets/08-research-expo-sdk-currency.md) — SDK 57 still latest stable (no SDK 58). Baseline RN 0.86/React 19.2.3 re-confirmed; only breaking change is Node ^22.13.0 minimum. No lib's latest stable fails to support SDK 57. Lagging: gesture-handler v3 available (SDK pins v2.32), worklets 0.11 line (verify reanimated pairing), `@expo/vector-icons` deprecated (codemod to `@react-native-vector-icons/*`).
- [Confirm latest stable + breaking changes for uncoupled leaf libraries (Aug 2026)](tickets/10-research-leaf-libs-currency.md) — All 5 compatible with SDK 57/RN 0.86. MMKV v3→v4 is the only major migration (Nitro rewrite: `new MMKV()`→`createMMKV()`, `.delete()`→`.remove()`, `AppGroup`→`AppGroupIdentifier`). Unistyles 4.x does NOT exist (latest 3.3.0, minor). Nitro 0.36.3 recommended (RN 0.87+ forward-compat) not required. Flash-list 2.3.2 + zustand 5.0.14 are minor/patch bumps.
- [Drizzle: resolve version policy (rc vs stable) and v2 relations migration scope](tickets/11-grilling-drizzle-version-and-v2-scope.md) — (1) **Version:** accept `1.0.0-rc.4` as a documented "no-betas" exception (no 1.0 stable exists; 0.x stable can't support the v2 API in use; pinning stable = regression). Follow-up: re-check when 1.0 ships. (2) **v2 migration:** already complete in code (`defineRelations()` in schema, `{ relations }` in client, v3 migration folder, RQBv2 query syntax in repos, zero Drizzle tsc errors) — no code work remains. (3) **Async driver:** deferred — ticket 09 erred in claiming PR #5533 shipped; it is an open unmerged community PR, not available in any release. Spec section for Drizzle = "no changes, verify and move on."
- [Decide target versions + gap handling for SDK-coupled native libraries](tickets/03-task-bump-sdk-coupled-native-libs.md) — Target SDK 57 (no SDK 58). Three decisions: (1) **gesture-handler v3.1.0** — adopt latest stable major (project uses only `GestureHandlerRootView`, unchanged in v3; zero code changes). (2) **worklets 0.11.3** — adopt latest stable minor (peer-compatible with reanimated 4.5.3: peer range `0.10.x - 0.11.x`; no breaking changes; includes Expo tree-shaking fix). (3) **`@expo/vector-icons` → `@react-native-vector-icons/ionicons`** — migrate now (deprecated since SDK 56; only `Ionicons` used across 9 files; mechanical import swap, identical API). All other SDK-coupled libs (reanimated 4.5.3, screens 4.26.2, safe-area-context 5.8.1, expo-* patches) are trivial bumps via `npx expo install --fix`. No breaking app-code changes found.
- [Decide target versions + gap handling for uncoupled leaf libraries](tickets/05-task-bump-uncoupled-leaf-libs.md) — Three decisions: (1) **MMKV v4.3.2** — migrate from v3 (EOL) to v4 (Nitro rewrite); 2 line changes in `src/store/storage.ts` (`new MMKV()`→`createMMKV()`, `.delete()`→`.remove()`); nitro peer already satisfied. (2) **TypeScript 7.0.2** — adopt Go rewrite (drop-in from 6.0; tsconfig already clean; no programmatic API dependency; 8-12x faster). (3) **Trivial bumps confirmed** — flash-list 2.3.2 (minor), unistyles 3.3.0 (minor, no v4 exists), nitro 0.36.5 (patch), zustand already current at 5.0.14. No app-code changes for the trivial bumps.
- [Decide config-file changes for the target SDK](tickets/06-task-config-cleanup.md) — SDK 57 requires no config changes itself. One config impact from ticket 03's vector-icons migration: add `"@react-native-vector-icons/ionicons"` to the `plugins` array in `app.json` (registers icon font with native build). No changes to `babel.config.js`, `metro.config.js`, or `tsconfig.json` (all verified: worklets plugin path unchanged, unistyles plugin unchanged, tsconfig already matches TS 7 defaults, MMKV v4 has no config plugin).

## Not yet specified

<!-- All decisions resolved (tickets 03, 05, 06, 11). Spec written to .wayfinder/spec.md on 2026-08-06. Ready for execution handoff. -->

## Out of scope

<!-- empty -->
