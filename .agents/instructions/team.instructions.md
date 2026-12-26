---
applyTo: '**'
description: 'The agent team: who does what, with which model, how work is handed over.'
---

<!-- @format -->

## Agent team

| Persona          | Does                          | Model  |
| ---------------- | ----------------------------- | ------ |
| `chief-of-staff` | triage, priorities, conflicts | opus   |
| `engineer`       | implements within its mandate | sonnet |
| `reviewer`       | static review, every ready PR | sonnet |
| `evaluator`      | release gate: runs it         | sonnet |
| `releaser`       | hub: releases coherent repos  | haiku  |

- Order: engineer, reviewer on ready PRs, then the hub releaser, whose release candidate must pass the evaluator. Hand over by PR or issue, never by pasting output.
- Read only what your own agent file names; open `*-reference.md` only when its topic comes up.
- A persona not in `persona` (`.governance/agent-context.yaml`) is reached by an issue in the repo having it.
- A higher model tier needs a reason in the PR.
