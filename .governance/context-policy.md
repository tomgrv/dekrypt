<!-- @format -->

# Context policy

How an agent decides whether the documented context can be relied on. Source: [engineer prompt](./prompts/engineer.md) (section 3).

## Freshness

Information is **Current** only when it was explicitly reviewed and confirmed within the previous 30 calendar days. A recent modification date is not a review. Reading a document never updates its review date; only an explicit validation by an authorised person does, recorded in `agent-context.yaml`.

| Classification | Condition                                      | Required action                  |
| -------------- | ---------------------------------------------- | -------------------------------- |
| Current        | Reviewed within 30 days                        | May be used                      |
| Stale          | Last review more than 30 days ago              | Request revalidation if relevant |
| Missing        | Required information unavailable               | Request clarification            |
| Incomplete     | Required information only partially defined    | Identify gaps and clarify        |
| Conflicting    | Sources disagree                               | Escalate for resolution          |
| Unverified     | Written or changed but not explicitly reviewed | Do not assume validity           |

## When critical context is not Current

1. List every uncertainty.
2. Consolidate related questions into one structured clarification request to the Chief of Staff or the authorised decision-maker.
3. Do not take decisions that depend on the open points; continue independent, low-risk work.
4. Record confirmed answers in the repository, then update `agent-context.yaml` and reassess readiness.

## Information hierarchy

1. Organisational governance and policies (`.governance/`)
2. Agent mandate (`agent/mandate.md`)
3. Approved architecture, specifications, roadmaps
4. Accepted decisions (`docs/decisions/`)
5. Current issues and delivery priorities
6. Existing implementation and operational evidence

When two levels disagree, do not pick silently: classify as Conflicting and escalate.
