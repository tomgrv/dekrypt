---
name: governance-review
description: Read-only review of .governance/agent-context.yaml against the 30-day freshness policy; reports each document as Current, Stale, Missing, Unverified, Incomplete or Conflicting with one consolidated clarification request. Use when asked to review governance context, check context freshness, or assess agent readiness.
---

# Governance Review

## Overview

Classify every document listed in `.governance/agent-context.yaml` against the freshness rules in `.governance/context-policy.md` and produce one consolidated clarification request. Read-only: this SOP never sets `last_reviewed`, never edits the manifest, and never treats reading a file as a review.

## Parameters

- **manifest_path** (optional, default: ".governance/agent-context.yaml"): The context manifest to evaluate
- **today** (optional, default: current date): Reference date for the 30-day window, as YYYY-MM-DD

## Steps

### 1. Load policy and manifest

Read the context policy and the manifest.

**Constraints:**
- You MUST read `.governance/context-policy.md` before classifying anything, because the classifications and the 30-day window are defined there
- You MUST stop and report if the manifest is missing or is not valid YAML
- You MUST NOT assume review dates, owners or statuses that the manifest does not state

### 2. Classify each document

For every entry in `documents`, assign exactly one classification from the policy: Current, Stale, Missing, Incomplete, Conflicting or Unverified.

**Constraints:**
- You MUST classify as Current only when `last_reviewed` is set and within 30 calendar days of `today`
- You MUST classify as Stale when `last_reviewed` is older than 30 calendar days
- You MUST classify as Unverified when the file exists but `last_reviewed` is null
- You MUST classify as Missing when the file listed in the manifest does not exist, or the entry status is `missing`
- You MUST NOT use a file's modification date as evidence of review
- You MUST NOT mark two sources as Conflicting without quoting the contradicting passages

### 3. Check manifest-level gaps

Check `governance_source` and `chief_of_staff`.

**Constraints:**
- You MUST report a null `governance_source.repository` as Missing
- You SHOULD list each document that exists under `.governance/` but is absent from the manifest

### 4. Produce the report

Write one structured report in the thread, not in a file.

**Constraints:**
- You MUST present a table with columns: document, classification, last_reviewed, required action
- You MUST consolidate all open questions into a single clarification request addressed to the Chief of Staff or the authorised decision-maker
- You MUST NOT ask a question that current documentation already answers
- You MUST end with a readiness assessment: READY, PARTIALLY READY or NOT READY
- You MUST NOT modify any file

## Examples

### Example Output

```
| document                       | classification | last_reviewed | required action        |
| ------------------------------ | -------------- | ------------- | ---------------------- |
| .governance/strategy.md        | Missing        | null          | request from decision-maker |
| .governance/organisation.md    | Unverified     | null          | request validation     |

Readiness: NOT READY (strategy and governance source missing)
```

## Troubleshooting

### Manifest lists a path that does not exist

Classify it Missing and include it in the clarification request. Do not create the file.

### All documents are Unverified

This is the expected state after a first rollout. Report it as NOT READY and ask for explicit validation; do not set review dates yourself.
