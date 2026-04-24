# Athens Map — Project Brief

This is not another digital reconstruction of ancient Athens. It is an attempt to rebuild the ancient world as a **citable, time-aware, evidence-bounded** scholarly instrument — one where every wall, road, and sanctuary on the map carries the source that put it there, the confidence we have in it, and the competing reconstructions that disagree. The AI assists; it does not invent.

## Vision

A historically rigorous, evidence-bounded, time-aware virtual reconstruction of the ancient world, beginning with Athens, in which every inference is cited, and every competing scholarly interpretation is visible.

## Three differentiators

1. **Evidence-bounded inference.** Every feature links to a source in a structured source register. AI-assisted placements are labeled as inferences, carry citations, and are user-overridable. Archaeology outranks text where they disagree on location. No uncited geometry is allowed into the canonical layer.
2. **Competing reconstructions as first-class data.** A single feature — the Themistoklean circuit, the Pnyx orientation, the location of the Enneakrounos — can carry *N* competing geometries, each attributed to a scholar, each toggleable, each visible side-by-side. Disagreement is data, not a bug.
3. **Time as a scrubbable dimension.** A 4000-year envelope (pre-2500 BCE → 1453 CE) with per-feature validity intervals. Scrub the timeline; the map redraws to the state of the world at that moment.

Output lives in three tiers: a browser **atlas** (authoritative 2D), a browser **3D diorama** (navigable massing), and **Unreal cinematic / VR** as a renderer over the same source data.

## What's already built

A working atlas at `/athens_map`: 13+ layered GeoJSON sources (roads, hydrology, terrain, settlements, sanctuaries, battlefields, defense, funerary, culture, infrastructure, confidence zones, camera path), a structured source register, a relations graph, narrative entities, and an in-app editor with vertex + segment snapping, multi-part geometry, edit-geometry mode, and hatched propose-delete overlays. Solo-funded, single developer, production-grade ingest pipeline.

[insert confidence-zone screenshot: hatched proposed-delete polygon adjacent to attested features]
[insert screenshot: competing-reconstructions toggle on Themistoklean wall]
[insert screenshot: time-scrubber redrawing sanctuary network at 500 BCE vs 150 CE]

## The ask

A 30-minute call. I am assembling a small, informal **scientific advisory group** to pressure-test the data model and epistemic rules — source taxonomy, confidence grades, conflict resolution between text and archaeology, how competing reconstructions are attributed — *before* the project scales. This is advisory, not endorsement. No commitment beyond the conversation. If the call goes well, the door is open; if not, you've cost me thirty minutes and gained a look at a data contract you may find useful to critique in print.

---
**Contact:** Panagiotis Lambis · p.lambis@gmail.com
**Repo / live atlas:** [insert repo + live URL]
