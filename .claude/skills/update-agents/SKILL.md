---
name: update-agents
description: "Analyze QA audit findings, bug patterns, or Claudia's review corrections and systematically update agent definitions (.claude/agents/*.md) and CLAUDE.md with new rules that prevent those bug classes from recurring. Use this skill whenever the user says 'update agents', 'teach the agents', 'make agents smarter', 'learn from bugs', 'update rules from audit', or after any QA audit, code review, or bug-fixing session where patterns emerged that agents should learn from. Also trigger when the user asks to 'add a rule' or 'prevent this bug type' across agents."
---

# Update Agents from Audit Findings

This skill closes the feedback loop between QA audits and agent behavior. When Claudia finds bugs, or when bug patterns emerge from any review, this skill ensures the lessons get encoded into the agent definitions and CLAUDE.md so those bug classes don't recur.

## Why This Matters

TheaterCRM uses a multi-agent system where each agent reads its definition file before working. Rules in these files are the primary mechanism for preventing bugs. Without systematic updates, the same bug patterns repeat across sessions because agents don't learn from past corrections. This skill makes that learning automatic.

## The Agents and Their Files

| Agent                  | File                                 | What to update                                             |
| ---------------------- | ------------------------------------ | ---------------------------------------------------------- |
| **Jacobs** (coder)     | `.claude/agents/jacobs-coder.md`     | Coding patterns, anti-patterns, implementation rules       |
| **Claudia** (reviewer) | `.claude/agents/claudia-reviewer.md` | Review checklist items, what to flag, verification steps   |
| **JonJon** (architect) | `.claude/agents/jonjon-architect.md` | Architectural rules, design patterns, structural decisions |
| **Mark** (sales)       | `.claude/agents/mark-sales.md`       | Product/business rules (rarely updated from bugs)          |
| **CLAUDE.md**          | `CLAUDE.md`                          | Project-wide conventions all agents read                   |

## Input Sources

The skill accepts findings from any of these sources (check in order):

1. **Explicit user input** — user provides specific feedback inline (e.g., `/update-agents "never increment counters in stub endpoints"`)
2. **QA Audit Report** — read `.claude/QA_AUDIT_REPORT.md` for structured findings
3. **Verification Report** — read `.claude/VERIFICATION_REPORT.md` for Claudia's corrections
4. **Conversation context** — extract patterns from the current conversation's bug fixes

## Process

### Step 1: Gather Findings

Read the input sources to build a list of bug patterns. For each finding, extract:

- **What went wrong** — the specific bug or anti-pattern
- **Why it happened** — which rule was missing, too vague, or not in the right agent's file
- **How to prevent it** — the specific rule that would have caught it

### Step 2: Categorize and Deduplicate

For each finding, determine:

- **New rule needed** — no existing rule covers this case
- **Existing rule to strengthen** — a rule exists but was too vague or narrow to prevent the bug
- **Already covered** — skip if CLAUDE.md or agent files already have this rule

Cross-reference against current rules in CLAUDE.md and all agent files to avoid duplicates. Read each file and search for related keywords before adding.

### Step 3: Route to the Right Files

Each finding maps to one or more files:

- **Coding patterns** (how to write code) → `jacobs-coder.md` + `CLAUDE.md`
- **Review checklist items** (what to catch in review) → `claudia-reviewer.md`
- **Architectural rules** (structural/design decisions) → `jonjon-architect.md` + `CLAUDE.md`
- **Project-wide conventions** (applies to everyone) → `CLAUDE.md` only

General principle: if it's a coding pattern, it goes in BOTH `CLAUDE.md` (the source of truth) and `jacobs-coder.md` (the quick reference). If it's review-specific, only `claudia-reviewer.md`. If architectural, both `CLAUDE.md` and `jonjon-architect.md`.

### Step 4: Write the Rules

Follow the existing style in each file:

**For CLAUDE.md:**

- Use `###` subsection headers under `## Code patterns`
- Include WRONG/RIGHT code examples with `tsx or `ts blocks
- Keep rules imperative and specific — mechanically followable
- Explain the _why_ briefly so agents can handle edge cases

**For agent files:**

- Match the existing bullet-point style in the relevant section
- Keep entries concise — agents read these at session start, brevity matters
- Bold key terms for scannability

**Rule quality checklist:**

- Is it specific enough to follow mechanically? (not "be careful with X" but "always do Y when X")
- Does it have a code example if the pattern is non-obvious?
- Does it explain why, so the agent can handle edge cases?
- Is it scoped correctly? (not so broad it causes false positives)

### Step 5: Apply Updates

Edit the files using the Edit tool. Place new rules near related existing rules — don't just append to the end.

### Step 6: Report

Output a summary table:

```
## Agent Updates Applied

| File | Change | Prevents |
|------|--------|----------|
| CLAUDE.md | Added "Stub endpoints must not mutate" | CRIT-1, CRIT-2, CRIT-3 |
| jacobs-coder.md | Strengthened middleware ordering | HIGH-4 |
| claudia-reviewer.md | Added NULL-in-NOT-IN check | MED-1 |

### New Rules (X)
- [list each new rule with one-line description]

### Strengthened Rules (X)
- [list each strengthened rule with what changed]

### Skipped (X)
- [list findings already covered by existing rules]
```

## Edge Cases

- **Conflicting rules**: If a new rule would contradict an existing one, flag it to the user rather than silently overriding. The existing rule may be intentional.
- **Agent-specific vs project-wide**: When in doubt, put it in CLAUDE.md (all agents read it). Only put it in an agent file if it's truly specific to that agent's role.
- **Vague findings**: If a finding is too vague to encode as a mechanical rule (e.g., "write better code"), skip it and tell the user why.
- **Soul files**: Never modify `.claude/agents/*-soul.md` files — those define personality, not rules.
