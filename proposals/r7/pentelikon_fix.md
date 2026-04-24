# Pentelikon alias bug fix — R7.3

**Author:** Pafsa · **Date:** 2026-04-24 · **For:** Jacobs application

## Problem (inherited from R5 §"key scholarly calls")

R5 aliased generic `pentelikon` refs → `pentelikon-quarries`. This is semantically wrong: a mountain is not a quarry. The quarries are on the N slope of the mountain; references to either can mean either.

## Fix — Part A: add `pentelikon-mountain` stub

Parallel to the existing `parnes-mountain` stub (same class). To be added to `data/stubs/stubs.json`:

```json
{
  "id": "pentelikon-mountain",
  "name": "Mount Pentelikon",
  "name_grc": "Πεντελικόν",
  "kind": "mountain",
  "confidence": "high",
  "evidence_level": "identified",
  "source_ids": ["paus-periegesis-1-32"],
  "region": "Attica",
  "part_of": null,
  "period": "Classical",
  "coords": [23.8800, 38.0950],
  "precision_m": 300,
  "notes": "Mountain N of Athens, Attic range sourcing Pentelic marble. Paus. 1.32.1 lists it with Parnes and Hymettos as the three great Attic peaks ('Πεντελῆσι'). Summit 1109 m. The quarry feature `pentelikon-quarries` lies on the N slope; this stub refers to the mountain proper, not the quarry zone."
}
```

## Fix — Part B: walk relations, classify pentelikon references

### Scope

I grep'd `data/relations/relations.json` and `data/cultic/cultic_relations.json` for `pentelikon` / `pentelic` / `penteli`. **Only one row matches** in the relation corpus as shipped after R6 (the rest of the pentelikon references had already been absorbed as aliases or exist only in `notes` prose, not as FK targets).

### Retargeting table

| relation_id | current_object_id | current_subject_id | pausanias_ref | proposed_change | rationale |
|---|---|---|---|---|---|
| `pentelikon-has-quarries` | `pentelikon-quarries` | `pentelikon-quarries` | 1.32.1 | `subject_id` → `pentelikon-mountain`; keep `object_id` = `pentelikon-quarries` | The predicate is `contains`; subject should be the container (the mountain), object the contained (the quarry zone). Also drop `_unresolved: ["pentelikon"]` since the bare-name ref now resolves to `pentelikon-mountain`. |

**Also:** the `_unresolved` array on this single row contains the literal token `pentelikon`. After the retargeting above, it should be removed; the FK will resolve cleanly.

### Wider sweep (notes, non-FK prose)

Features / stubs / rows with `pentelikon` in a `notes` or `name` prose field (not an FK):

- `pentelikon-quarries` (feature in `infrastructure.geojson`): `notes` mentions "Mt. Pentelikon N slope" — correct as prose, no change.
- Various prose references in `stubs.json` notes fields (e.g. acharnai / upper-basin stubs reference Pentelic marble as a economic marker) — all correct as prose; no FK retargeting needed.

### Edge case — relations by text inspection

I also scanned for implicit references (where a relation row mentions a Paus. ref `1.32.1` and might be about the mountain). None found outside the row above: Paus. 1.32.1 is a single-sentence list of Attic mountains, and no other row cites it.

## Summary

- **1 new stub** (`pentelikon-mountain`).
- **1 relation row retargeted** (`pentelikon-has-quarries`: subject flipped to mountain).
- **1 `_unresolved` entry cleared** (the bare `pentelikon` token).
- **Alias update for Jacobs:** in `id_aliases_r6.json`, the entry mapping `pentelikon → pentelikon-quarries` should now read `pentelikon → pentelikon-mountain` (the peak is the more common referent in prose; quarries get explicit ID when cited).

## Handoff

When Jacobs applies: patch stubs first, then the alias, then the single-row relation edit. Validator should report no new FK warnings.

— Pafsa, R7.3, 2026-04-24
