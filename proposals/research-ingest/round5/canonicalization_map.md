# R5.1 — Predicate canonicalization map

**Source**: `data/relations/relations.json` (199 relations, 95 distinct predicates).

**Canonical 23 (schema baseline)**: adjacent_to, between, contains, crosses, divides, east_of, fed_by, inside, leads_to, located_in, near, north_of, northwest_of, outside, parallel_to, part_of, passes_through, route_to, runs_along, south_of, southeast_of, starts_at, west_of.

**Results**: 75 predicate-types map to a canonical; 20 flagged NEEDS-NEW for JonJon; 0 unmapped.

## §R5.1.4 Mappings table

| pack_predicate | n | canonical | confidence | note |
|---|---:|---|---|---|
| `near` | 34 | `near` | high | already canonical — identity mapping |
| `contains` | 16 | `contains` | high | already canonical — identity mapping |
| `located_in` | 12 | `located_in` | high | already canonical — identity mapping |
| `after_on_route` | 6 | `route_to` | high | sequence-on-route |
| `behind` | 4 | `NEEDS-NEW` | high | relative-directional — propose new canonical |
| `between` | 4 | `between` | high | already canonical — identity mapping |
| `down_from` | 4 | `NEEDS-NEW` | high | vertical |
| `located_at` | 4 | `located_in` | high |  |
| `on_route` | 4 | `route_to` | high |  |
| `sacred_to` | 4 | `NEEDS-NEW` | high | cultic — not topological. Propose cultic predicate class. |
| `beside` | 3 | `adjacent_to` | high |  |
| `not_far_from` | 3 | `near` | high |  |
| `route_between` | 3 | `route_to` | high | compound endpoints — see R5.3 split |
| `above` | 2 | `NEEDS-NEW` | high | vertical — propose new canonical "above" |
| `across` | 2 | `NEEDS-NEW` | high | relative — consider "crosses" but weaker |
| `along_road_to` | 2 | `route_to` | high |  |
| `before_crossing` | 2 | `route_to` | high |  |
| `contains_near` | 2 | `contains` | medium | hybrid |
| `distance_from` | 2 | `near` | medium | measurement, not topology; preserve qualifier |
| `known_for` | 2 | `NEEDS-NEW` | medium | descriptive — not topological |
| `leads_to` | 2 | `leads_to` | high | already canonical — identity mapping |
| `located_on` | 2 | `located_in` | high |  |
| `near_region_of` | 2 | `near` | high |  |
| `on_entering` | 2 | `inside` | high | Pausanias itinerary idiom |
| `on_top_of` | 2 | `NEEDS-NEW` | high | vertical — propose new canonical "above" |
| `outside` | 2 | `outside` | high | already canonical — identity mapping |
| `right_of` | 2 | `NEEDS-NEW` | medium | itinerary-relative; direction unresolved |
| `runs_along` | 2 | `runs_along` | high | already canonical — identity mapping |
| `starts_at` | 2 | `starts_at` | high | already canonical — identity mapping |
| `above_plain_close_to` | 1 | `NEEDS-NEW` | high | vertical |
| `adjoining` | 1 | `adjacent_to` | high |  |
| `after_on_coastal_route` | 1 | `route_to` | high |  |
| `at_beginning_of` | 1 | `starts_at` | high |  |
| `at_narrow_part_of` | 1 | `inside` | medium |  |
| `at_or_near` | 1 | `near` | medium |  |
| `before_boundary` | 1 | `near` | medium |  |
| `before_entrance_to` | 1 | `adjacent_to` | high |  |
| `before_on_route` | 1 | `route_to` | high |  |
| `before_or_near` | 1 | `near` | medium | hedged |
| `below_near_sea` | 1 | `NEEDS-NEW` | high | vertical+locator |
| `below_or_near` | 1 | `near` | medium | hedged vertical+proximity |
| `beneath` | 1 | `NEEDS-NEW` | high | vertical — propose new canonical "below" |
| `beside_entrance_to` | 1 | `adjacent_to` | high |  |
| `boundary_between` | 1 | `between` | high |  |
| `buried_on` | 1 | `located_in` | high | acceptable mapping; detail preserves |
| `by` | 1 | `adjacent_to` | medium | weak locator |
| `central_on` | 1 | `inside` | medium |  |
| `close_to` | 1 | `near` | high |  |
| `contains_burials_of` | 1 | `contains` | high | narrative-laden; people not places |
| `cult_of` | 1 | `NEEDS-NEW` | high | cultic |
| `dedicated_to` | 1 | `NEEDS-NEW` | high | cultic |
| `descends_to` | 1 | `leads_to` | high |  |
| `diverted` | 1 | `passes_through` | medium | hydrology-modification |
| `divides` | 1 | `divides` | high | already canonical — identity mapping |
| `east_of_entry_and_north_of` | 1 | `east_of` | medium | compound — preserve detail |
| `east_of_or_near` | 1 | `east_of` | medium | hedged |
| `equidistant_from` | 1 | `between` | medium | geometric — consider new canonical |
| `extends_toward` | 1 | `leads_to` | medium |  |
| `first_on_right` | 1 | `contains` | high | Pausanias itinerary idiom |
| `flows_at` | 1 | `passes_through` | high | hydrology |
| `flows_from` | 1 | `starts_at` | high | hydrology |
| `flows_into` | 1 | `leads_to` | high | hydrology — consider new canonical "flows_into" |
| `former_boundary_toward` | 1 | `between` | medium | diachronic boundary |
| `hard_by` | 1 | `adjacent_to` | high | Jones-trans idiom |
| `has_access` | 1 | `contains` | low | weak; reviewer may demote to near |
| `has_beside` | 1 | `adjacent_to` | high | subject-object inversion of beside |
| `has_internal_layout` | 1 | `contains` | medium |  |
| `has_water_type` | 1 | `NEEDS-NEW` | low | attribute, not topology; move out |
| `inland_from` | 1 | `NEEDS-NEW` | high | coast-relative |
| `inside` | 1 | `inside` | high | already canonical — identity mapping |
| `leads_from` | 1 | `leads_to` | high | direction-flipped; reviewer may swap subject/object |
| `lined_with` | 1 | `contains` | high |  |
| `named_from` | 1 | `NEEDS-NEW` | high | etymological — not topological |
| `near_contains` | 1 | `contains` | low | hedged containment |
| `near_or_after` | 1 | `near` | medium | hedged locator |
| `nearest_to` | 1 | `near` | high |  |
| `next_to` | 1 | `adjacent_to` | high |  |
| `northwest_of` | 1 | `northwest_of` | high | already canonical — identity mapping |
| `off_highway_to` | 1 | `route_to` | high |  |
| `on` | 1 | `NEEDS-NEW` | medium | ambiguous — often vertical |
| `on_bank_of` | 1 | `adjacent_to` | high |  |
| `on_peak_of` | 1 | `NEEDS-NEW` | high | vertical — propose new canonical "above" |
| `on_road_to` | 1 | `route_to` | high |  |
| `on_route_after_distance` | 1 | `route_to` | high |  |
| `on_route_before` | 1 | `route_to` | high |  |
| `on_route_to` | 1 | `route_to` | high |  |
| `opposite` | 1 | `NEEDS-NEW` | high | relative-directional — propose "opposite_of" |
| `other_side_of` | 1 | `NEEDS-NEW` | high | relative-directional |
| `outside_city_nearest` | 1 | `outside` | high |  |
| `parallel_to` | 1 | `parallel_to` | high | already canonical — identity mapping |
| `passes_through` | 1 | `passes_through` | high | already canonical — identity mapping |
| `right_of_ascent_to` | 1 | `near` | high |  |
| `right_of_route_entry` | 1 | `inside` | medium |  |
| `route_to` | 1 | `route_to` | high | already canonical — identity mapping |
| `surrounded_by` | 1 | `inside` | high |  |

## §R5.1.5 Predicates that need a NEW canonical (flag to JonJon)

These pack predicates have **no honest fit** among the canonical 23. Forcing them into an existing slot destroys the semantic they encode. JonJon to decide:
 (a) extend the 23, (b) accept a weaker mapping and preserve semantic in `predicate_detail`, or (c) spin these off into a new predicate class (cultic / attribute / vertical).

### Group A — Vertical (topological, but no vertical axis in the 23)

Proposal: add `above` and `below` to canonical. Use when vertical relation is the primary topology (peak, slope, bank).

| predicate | n | example context |
|---|---:|---|
| `above` | 2 | e.g. acropolis / Pnyx / mountain peaks |
| `on_top_of` | 2 | e.g. acropolis / Pnyx / mountain peaks |
| `on_peak_of` | 1 | e.g. acropolis / Pnyx / mountain peaks |
| `beneath` | 1 | e.g. acropolis / Pnyx / mountain peaks |
| `down_from` | 4 | e.g. acropolis / Pnyx / mountain peaks |
| `below_near_sea` | 1 | e.g. acropolis / Pnyx / mountain peaks |
| `above_plain_close_to` | 1 | e.g. acropolis / Pnyx / mountain peaks |
| `on` | 1 | e.g. acropolis / Pnyx / mountain peaks |

### Group B — Relative-directional (subject-observer-relative)

Proposal: add `behind`, `opposite_of`, `in_front_of`. Pausanias itinerary routinely uses these; they are not reducible to compass directions without an inferred observer.

| predicate | n |
|---|---:|
| `behind` | 4 |
| `opposite` | 1 |
| `other_side_of` | 1 |
| `across` | 2 |
| `right_of` | 2 |
| `inland_from` | 1 |

### Group C — Cultic / semantic (NOT topological)

Proposal: these do not belong in `predicate` at all. Move to a new class — e.g. a `cultic_relations.json` sibling file, or a `cultic_link` field on the feature itself. Forcing them into `inside`/`contains` is a category error (an altar is not physically "inside" a deity).

| predicate | n |
|---|---:|
| `sacred_to` | 4 |
| `dedicated_to` | 1 |
| `cult_of` | 1 |
| `named_from` | 1 |
| `known_for` | 2 |

### Group D — Hydrology-specific

Currently mapped to nearest topology (`flows_into` → `leads_to`, `flows_from` → `starts_at`). Acceptable but imprecise. Proposal: add `flows_into` and `flows_from` as canonical hydrology predicates.

| predicate | n |
|---|---:|
| `flows_into` | 1 |
| `flows_from` | 1 |
| `flows_at` | 1 |
| `diverted` | 1 |

### Group E — Attribute (not a relation)

`has_water_type` is a property of the hydrology feature, not a relation between two entities. Recommend moving to feature properties.


## Scholarly calls made

- **`right_of` / `left_of`**: Pausanias idiom. Kept as NEEDS-NEW rather than forcing a compass equivalent — "right of the Sacred Gate" is direction-of-travel-dependent; canonicalizing to `east_of` or `west_of` would be a fabrication.
- **`sacred_to`/`dedicated_to`/`cult_of`**: four `sacred_to` rows, one each of the others. Category-error to map to `inside`. The brief tentatively suggested `inside` with detail "cult of" — I flagged this as NEEDS-NEW because altars, cemeteries, and monuments *are* physical features, but deities/heroes (Heracles, Demeter, Leucothea/Palaemon) are not loci; this is a **cultic dedication**, not topology.
- **`across`**: tempting to map to `crosses`, but `crosses` is path-over-feature (road over river). `across` is spatial opposition (one side vs the other). Flagged NEEDS-NEW.
- **`buried_on` → `located_in`**: accepted the mapping because the subject *is* the burial and the object is the place; the cultic content is in the object name ("graves of X"), not the predicate.
- **`distance_from`**: the qualifier carries "8 stadia from X"; canonical `near` is honest, and the numeric belongs in `qualifier` not `predicate`.
