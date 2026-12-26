<!-- @format -->

# Engineering standards

The repository's own rules stay authoritative: `CLAUDE.md`, `AGENTS.md` and `.agents/instructions/*.instructions.md`. This file only adds the cross-repository delivery vocabulary from the master prompt (section 9).

Principles: code-first, automation by default, reproducibility, maintainability, security by design, appropriate testing, minimal complexity, reuse of existing patterns, documentation alongside implementation.

Delivery states are different things and are reported separately: implemented, tested, reviewed, merged, released, deployed, operationally verified. A green or merged pull request is not a deployment.

Never claim something works without validation that ran.
