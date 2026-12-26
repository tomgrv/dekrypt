<!-- @format -->

# Improvement policy

How the agent structure improves itself without drifting. Rules, not ceremony: every change is a pull request, every pull request is traceable.

## Loop

1. **Capture.** At the end of a work cycle, append any non-obvious lesson to `agent/learnings.md` (what happened, evidence link, proposed change, status `proposed`). Skip lessons the repository already records.
2. **Propose.** Turn a lesson into a pull request labelled `42 self-improvement` that changes the smallest artefact that fixes it (procedure, instruction, skill, template, test). Link the learning entry.
3. **Decide.** Within-mandate changes (below) merge on green CI and review. Everything else needs the human owner's approval and a decision record in `docs/decisions/`.
4. **Promote.** A lesson useful beyond one repository is filed as a `41 learning` issue in the hub repository (`governance_source.repository` in `agent-context.yaml`). The Chief of Staff accepts it into the shared stubs or closes it with a reason.
5. **Close.** Set the learning's status to `applied` or `rejected` with the PR or issue link. Never delete entries.

## Who may change what

| Artefact                                                                                     | Agent may change by PR | Needs human approval |
| -------------------------------------------------------------------------------------------- | ---------------------- | -------------------- |
| `agent/operating-procedures.md`, `agent/learnings.md`, `agent/dependencies.md`, instructions | yes                    | no                   |
| `agent/roadmap.md`, `agent/architecture.md`, `agent/kpis.md`                                 | propose                | yes                  |
| `agent/mandate.md`, `.governance/*`, `registry.yaml` (hub)                                   | propose                | yes                  |
| `last_reviewed` / `reviewed_by` in `agent-context.yaml`                                      | never                  | only a human sets it |
| Finance, HR, security exceptions                                                             | never                  | owner only           |

## Guard rails

- No self-approval: the author of a `42 self-improvement` pull request is never its only approver.
- One concern per pull request; no change widens the agent's own scope, authority or tooling.
- A change that weakens a test, a check or a policy is a scope change.
