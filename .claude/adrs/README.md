# Architecture Decision Records (ADRs)

Short, immutable records of significant architectural decisions — the kind where future you will ask "why did we choose X over Y?" and the answer matters. Written forward-only; we do not retroactively ADR existing designs. Related designs live in `.claude/designs/`; ADRs link to them.

## When to write an ADR

Write one when a decision:

- Shapes how future code gets structured (e.g., auth posture, multi-tenant model, migration strategy)
- Is expensive to reverse (database shape, external vendor lock-in)
- Came with a trade-off that isn't obvious from the code alone
- Has stakeholders who asked "why are we doing it this way?"

Do NOT write one for:

- Routine implementation choices with no strategic dimension
- Pattern conventions (those go in CLAUDE.md or `.claude/designs/code-patterns.md`)
- Feature plans (those go in `.claude/designs/*-plan.md`)

## Naming

`NNNN-kebab-case-title.md` where `NNNN` is the next 4-digit number. The number is permanent; never reuse. If an ADR is superseded, write a new one that references it, and tag the old one `[superseded]` in `.claude/INDEX.md` — do NOT edit the original.

## Structure

Every ADR has exactly these sections in this order:

```markdown
# ADR-NNNN: Title

**Status:** Proposed | Accepted | Superseded by ADR-NNNN
**Date:** YYYY-MM-DD
**Deciders:** panlam, JonJon, (whoever else was in the room)
**Links:** related designs, bug ids, commit hashes

## Context

What forced this decision? What constraints exist? What were the inputs? Keep it factual — 1-2 paragraphs.

## Decision

The actual choice made, stated as an assertion. Not "we might consider…", but "we do X". One paragraph.

## Consequences

What changes now? What becomes easier, harder, impossible? What follow-up work does this imply? Include the trade-offs honestly — if Y is worse but we chose Y anyway, say why.

## Alternatives considered

Every serious option we rejected, and the specific reason each was rejected. One sentence per alternative is enough. The "losers" matter more than the "winner" for future readers trying to understand if the decision still holds.
```

## Index

ADRs are indexed in `.claude/INDEX.md` under the `adrs/` section. When you create one, add a one-line entry there.

## Existing strategic decisions (not yet ADR'd, for reference)

These decisions predate this folder. They are documented in `.claude/designs/` and CLAUDE.md. If any come up for revision, write the new decision as an ADR and link the superseded design file in the `Links:` section.

- **Supabase over Neon** — 2026-04-11; see `.claude/designs/supabase-rls-posture.md` + commit `9aba1f35`
- **Rental-in as UX flag, not booking type** — see `.claude/designs/rental-in-refactor.md`, `product-session-final-44.md`, bug #44
- **Bookings unification** (multiple_bookings merged into bookings) — see `.claude/designs/bookings-unification.md`
- **Multi-tenant via app-layer orgId, not RLS** — see `.claude/designs/supabase-rls-posture.md`
- **Soft delete on entity tables (not FK cascade)** — see CLAUDE.md § "Multi-tenant model" and "FK onDelete: 'cascade' does NOT fire on soft delete"
