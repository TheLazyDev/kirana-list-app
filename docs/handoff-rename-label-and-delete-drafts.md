# Handoff: Rename Order Label & Delete Drafts — Implementation

> **Read this first**, then read the implementation plan:
> `docs/superpowers/plans/2026-08-09-rename-label-and-delete-drafts.md`
>
> That plan is the source of truth for *how* to implement. This handoff covers *what happened so far* and *how to execute the next session*.

## What happened

The user requested two features for the kirana-list app:

1. **Rename order label** — currently the label (the optional name on an order, e.g. "Main House") cannot be changed after creation.
2. **Delete drafts from the Home screen** — currently deleting an order requires navigating to Order Detail.

A `/grilling` session (using the `grilling` + `domain-modeling` skills) walked through 8 decisions. The user confirmed all of them. The decisions are captured in the implementation plan's **Global Constraints** section — do not re-litigate them. Summary below is for context only; the plan has the authoritative wording.

### Decisions (already made — do not re-ask)

| # | Decision | Choice |
|---|---|---|
| Q1 | Terminology | "Order label" everywhere; UI copy says "Rename label", never "list name" |
| Q2 | Rename scope | Any order, any status (label is a display name, not historical fact) |
| Q3 | Rename entry points | Long-press on Home (switcher chip + single-label row) **and** a "Rename label" button in Order Detail footer |
| Q4 | Clearing a label | Not allowed — once set, can be changed but not removed. Empty input rejected. |
| Q5 | Delete entry points | × icon on switcher chips (2+ drafts) + "Delete this draft" button (exactly 1 draft) |
| Q6 | Selection after delete | Trust the existing `activeDraft` resolver — no manual `setActiveDraftId` cleanup |
| Q7 | Confirm dialog | Native `Alert`; title = `Delete "{label}"?` or `Delete this list?` if unlabeled; body = item count; `[Cancel, Delete]` |
| Q8 | Rename sheet | Reuse `NewListModal` logic as a shared `LabelModal` (create + rename modes) |

### Artifacts produced this session

| Artifact | Path | Purpose |
|---|---|---|
| Domain glossary update | `CONTEXT.md` (line 21–23) | Added user-facing-copy rule + "list name" to _Avoid_ for **Order label** |
| Implementation plan | `docs/superpowers/plans/2026-08-09-rename-label-and-delete-drafts.md` | 6 tasks, UI-only, full code in every step |

**No code has been written yet.** No commits, no diffs. The plan is ready to execute.

## Current state

- **Branch:** whatever the user's current branch is (check `git status` / `git branch`).
- **Uncommitted changes:** only `CONTEXT.md` (the glossary tweak from the grilling session). The plan file itself is uncommitted too — decide whether to commit it before starting or let it ride with the first task's commit.
- **Type-check baseline:** run `npx tsc --noEmit` at the start to confirm the repo is clean before you begin. The plan assumes a clean baseline.
- **No schema/repo changes needed** — `orderRepository.updateLabel()` and `orderRepository.delete()` already exist (`src/db/repositories/order.repository.ts` lines 75–81 and 112–115). This is purely UI work.

## What the next session does

**Execute the implementation plan inline** (not via subagent dispatch). The user explicitly chose inline execution.

The plan has 6 tasks. Execute them in order — each task ends with a `npx tsc --noEmit` gate and a commit. Do not skip the type-check or the commits; the plan is structured so each task is independently verifiable.

### Task overview (full detail is in the plan file)

| Task | What | Files |
|---|---|---|
| 1 | Create shared `LabelModal` (create + rename modes) | `src/components/ui/LabelModal.tsx` (new) |
| 2 | Replace inline `NewListModal` with `LabelModal` in Home | `src/app/(tabs)/index.tsx` |
| 3 | Add rename via long-press on Home (chips + single-label row) | `src/app/(tabs)/index.tsx` |
| 4 | Add draft delete with confirm dialog on Home (× on chips + single-draft button) | `src/app/(tabs)/index.tsx` |
| 5 | Add rename button to Order Detail footer | `src/app/(modals)/order-detail.tsx` |
| 6 | Final verification (`tsc` clean + manual boot flows) | none |

### Execution notes

- **Task 3 introduces a placeholder `handleDeleteDraft`** that is replaced in Task 4 Step 1. This is intentional cross-task wiring so `DraftSwitcher`'s props don't need to be touched twice. Don't "fix" the placeholder in Task 3 — just leave it; Task 4 overwrites it.
- **Task 3 Step 5 changes the single-label row condition** from `activeDraft?.label &&` to `activeDraft &&`. This is deliberate: it makes the row visible for unlabeled single drafts (showing "Default"), giving them a rename entry point. This was discussed and confirmed during grilling (Q3 → long-press on the row).
- **No `setActiveDraftId(null)` in the delete handler** (Task 4). The existing `activeDraft` resolver at `src/app/(tabs)/index.tsx` lines 314–322 falls back to `drafts[0]` or `null` automatically. Adding manual cleanup is explicitly rejected (Q6).
- **Commit messages** must follow `AGENTS.md` git rules: imperative mood ≤50 chars, scope in parens, emoji, body for non-trivial changes. The plan provides exact commit messages per task.
- **Run `npx tsc --noEmit` before committing** any TypeScript change (AGENTS.md rule 5).

## Suggested skills

Invoke these at the start of the next session, in this order:

1. **`using-superpowers`** — always first; establishes skill discipline.
2. **`executing-plans`** — the user chose inline execution. This skill guides batch execution with checkpoints for review. Follow it for the execution flow.
3. **`verification-before-completion`** — invoke before claiming any task is "done." The plan's type-check gates are the verification; this skill enforces that you actually run them and read the output before asserting success.
4. **`ponytail`** (optional) — the AGENTS.md "Code writing rules" point 5 says to consider ponytail for code quality. The plan is already minimal (reuses existing component logic, no new abstractions), but if you find yourself adding anything beyond what the plan specifies, ponytail will push back on over-engineering.

**Do NOT invoke:** `brainstorming` (decisions are made), `writing-plans` (plan is written), `grilling` (session complete), `domain-modeling` (glossary updated). Re-invoking these would re-open settled questions.

## Key files to read before starting

| File | Why |
|---|---|
| `docs/superpowers/plans/2026-08-09-rename-label-and-delete-drafts.md` | **The plan. Read in full before touching code.** |
| `CONTEXT.md` | Domain glossary — confirms "order label" terminology. Line 21–23 was updated this session. |
| `AGENTS.md` | Repo rules: types, styles, repositories, git commit format, verification. |
| `CLAUDE.md` | Commands (`pnpm start`, `npx tsc --noEmit`), architecture, domain concepts. |
| `src/app/(tabs)/index.tsx` | Home screen — `NewListModal` (lines 31–80), `DraftSwitcher` (lines 85–122), single-label row (lines 461–467), styles (lines 640+). All three tasks 2–4 modify this file. |
| `src/app/(modals)/order-detail.tsx` | Order Detail — footer (lines 214–240), header (lines 117–131). Task 5 modifies this. |
| `src/db/repositories/order.repository.ts` | `updateLabel` (lines 75–81) and `delete` (lines 112–115) — already exist, no changes. |
| `src/components/ui/Button.tsx` | Button variants (`primary`, `secondary`, `ghost`, `danger`) — used by `LabelModal` and the new footer button. |

## Verification bar (from AGENTS.md / CLAUDE.md)

- `npx tsc --noEmit` clean after every task.
- App boots on device/emulator with existing flows intact (Task 6 manual checklist).
- No test suite exists — do not invent one.
- No schema changes → no `pnpm db:generate` needed.

## If something goes wrong

- **Type error in `LabelModal`**: check that `Button` import path is `@/components/ui/Button` and `StyleSheet` import is from `react-native-unistyles`, not `react-native`.
- **`DraftSwitcher` × icon misaligned**: the `switcherPillWrapper` style (Task 3 Step 7) wraps the pill + close button in a row; the `marginLeft: -4` on `switcherClose` tucks the × against the pill. Adjust the negative margin if it looks off on device.
- **Rename modal doesn't pre-fill**: `LabelModal` uses a `useEffect` on `[visible, initialLabel]` to sync the input when the modal opens. If `initialLabel` is undefined, it defaults to `''`. Confirm the `initialLabel` prop is passed at the call site (Task 3 Step 6, Task 5 Step 5).
- **Delete leaves a stale active draft**: this should NOT happen — the resolver handles it. If it does, do not add `setActiveDraftId(null)`; instead check that `useLiveQuery` is re-executing after the delete (the `orders` table change listener should fire). The `db` client is opened with `enableChangeListener: true` (`src/db/client.ts`).
