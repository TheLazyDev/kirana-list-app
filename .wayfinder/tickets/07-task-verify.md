---
id: 07
label: wayfinder:task
title: Verify the updated codebase: typecheck, EAS build, device run
type: task
status: closed
blocked_by: [03, 05, 06]
---

## Question

Run the full verification bar: (1) `tsc --noEmit` is clean, (2) `pnpm run build:android` (EAS preview profile) succeeds, (3) the app runs on an Android device/emulator with existing feature flows intact — lists render, tab navigation works, notifications register, db reads/writes succeed, haptics fire. Record any residual issues as new tickets (fog graduates here). When this passes, the destination is reached and the map closes.

## Resolution

Superseded by the 2026-08-06 posture amendment (plan-only). Verification is no longer an in-map task — it is the spec's acceptance criteria, already fixed by CLAUDE.md and recorded in the map's Notes (done bar: `tsc --noEmit` clean + EAS preview build + device/emulator run with existing flows intact, applied per stage). No separate decision needed; closed.
