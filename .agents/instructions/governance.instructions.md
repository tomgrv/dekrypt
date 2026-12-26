---
applyTo: '**'
description: 'Agent governance: discover context, classify its freshness, record decisions, report in the standard format.'
---

<!-- @format -->

## Governance Rules

Applies when `.governance/` exists. Master prompts: `.governance/prompts/engineer.md` (this agent) and `chief-of-staff.md` (coordinator).

- Discover before acting: read `.governance/`, `agent/mandate.md`, `agent-context.yaml`, `docs/decisions/`, open issues and PRs.
- Context is Current only if explicitly reviewed within 30 days (`.governance/context-policy.md`). Never invent strategy, KPIs, authority or ownership; mark them Missing and ask once, in one consolidated list.
- Never update a review date because you read a file.
- Significant decisions go in `docs/decisions/`. Keep recommendations, assumptions and approved decisions apart.
- Persona (`persona` in `agent-context.yaml`, rules in `.agents/instructions/persona-<name>.instructions.md`): `chief-of-staff` coordinates, `engineer` delivers, `reviewer` and `releaser` serve them. Agents talk through issues labelled `40 cross-agent` and promote shared lessons as `41 learning` issues.
- Skip any issue or PR labelled `70 parked`: no review, rebase, merge, release or nudging until the owner removes the label. List them with `gh api repos/<owner>/<repo>/issues?labels=parked&state=open`.
- Improve the structure only as `.governance/improvement-policy.md` allows: capture in `agent/learnings.md`, change by PR, scope/authority/security changes need the owner.
- Report as: executive summary, progress with evidence, decisions, risks and blockers, next actions, context health, human intervention (or "No human intervention required.").
- Published content (commits, PRs, docs) never names the owner or personal details; use role handles such as "the owner". A harness-mandated PR attribution line is the only exception.
- The repo's own rules (`CLAUDE.md`, other instructions) win on conventions.
