# Jacobs Build Log

## 2026-04-24 — Pafsa R6 World Expansion (10 atomic commits)

**Session:** Apply R6 bundle: schema widening, stub/NE merge, alias resolution, compound splits, drops quarantine, wall vertex flips, layer dispatch, focus presets, period validator.

### Commits
1. `538b503` — `chore(schema): widen feature.kind (+17), feature.region (+4), narrative_entity.kind (+5)`
2. `e6a7ab1` — `chore(data): normalize R6 stubs (Megarid→Megaris, Athens_Asty→urban_Athens, harbor→harbour)`
3. `8b0ce13` — `data(r6): merge stubs_r6 + narrative_entities_r6, promoting 4 poleis to stubs`
4. `fab6784` — `data(r6): apply id_aliases_r6 (39 aliases)`
5. `2ff779b` — `data(r6): apply compound_splits to relations.json`
6. `f9e063f` — `data(r6): move dropped rows to quarantined_relations.json`
7. `9278a51` — `data(r6): wall vertex status-flips (INTERPOLATED ×3)`
8. `aee6117` — `chore(layers): dispatch new kinds to culture/terrain/infrastructure/funerary`
9. `6ab6c54` — `feat(map): FOCUS_PRESETS.greek_mainland + .aegean`
10. `d904726` — `chore(validator): require period when region outside Attic-9`

### Stats
- Stubs: 55 → 176 (+121: 117 R6 + 4 promoted poleis)
- NEs: 32 → 50 (+18, 4 excluded to stubs)
- Relations: 217 → 168 active + 54 quarantined
- FK warnings: 259 → 6 (target was ≤45)
- Quarantined relations: 54 (59 drop keys, 13 had no matching rows)

### Key patterns learned
- `between` predicate split rows need predicate demoted to `adjacent_to` (binary arity enforced by validator)
- validate-relations reads ALL .json in relations dir — quarantined_relations.json must be explicitly excluded by name
- Gate Point features for `vertex_status` need array not string (feature.schema requires array)
- LayerToggle importing from MapView is safe (no circular: MapView doesn't import LayerToggle)

## 2026-04-23 — Phase 2 Raster Overlay

**Session:** Editor Phase 2 — raster overlay with georeferencing

**What was built:**
6 atomic commits wiring a complete raster overlay system into the Periklean Athens Atlas app.

### Commits
1. `d0b48ee` — `feat(editor): raster overlay state + persistence`
   - Extended `useEditStore.ts` with `RasterOverlay` type, `ControlPoint` type
   - Added `pick_control_point` to `EditMode`
   - Added localStorage helpers with 3.5 MB persist cap, 20 MB hard reject constant
   - Three new store actions: `setRasterOverlay`, `setOverlayOpacity`, `setOverlayVisible`

2. `ca5fab3` — `feat(editor): overlay image upload + pdf page rasterization`
   - New `RasterOverlayUploader.tsx`
   - PDF → headless canvas at 2× DPI → base64 PNG
   - PNG/JPG → FileReader → base64
   - Hard rejects > 20 MB; warns session-only for > 3.5 MB

3. `4b0ef86` — `feat(editor): 4-corner georef mode`
   - New `RasterOverlay4Corner.tsx`
   - NW/NE/SW/SE separate lon+lat inputs
   - Sanity: east > west, north > south; validates all four parse

4. `02689ca` — `feat(editor): 2-point affine georef mode`
   - New `RasterOverlay2Point.tsx`
   - 4-step wizard: img pt1 → map pt1 → img pt2 → map pt2 → Apply
   - Similarity transform math (scale + rotation + translation)
   - Derives 4 MapLibre-order corners [NW, NE, SE, SW]
   - Uses `pick_control_point` EditMode — no draft creation
   - UI warns about degrees-as-Cartesian distortion for > ~5 km

5. `fab6e30` — `feat(map): render raster overlay as image source`
   - `syncOverlayLayer` + `removeOverlayLayer` in `layers.ts`
   - Layer inserted before `terrain-fill` for correct z-order
   - Source removed on clear (frees base64 from MapLibre memory)
   - MapView: new `rasterOverlay` + `onControlPointClick` props
   - `pick_control_point` mode delivers map clicks without drafts

6. `15eba6d` — `feat(editor): overlay toolbar popover with opacity and remove`
   - New `RasterOverlay.tsx` orchestrator (upload → mode choice → georef → popover)
   - `EditToolbar.tsx` gains `Overlay` button in actions group
   - Props chain: `App.tsx` → `EditToolbar` → `RasterOverlay` → `RasterOverlay2Point`
   - `controlPointCallbackRef` in App.tsx handles one-shot map-click delivery
   - Popover: opacity slider, show/hide toggle, Replace, Remove

### Gates
- All 6 commits: `npm run typecheck` clean
- After commit 2+: `npm run validate-data` clean (13 files validated)
- After commit 6: `npm run build` succeeds (3.49s, no new warnings)

### Architecture decisions made (flagged for JonJon review)
- **Overlay button placement:** inside `edit-toolbar-actions` group, right of "Download proposal" — same row as drafts badge
- **Upload flow:** modal (not drawer) — consistent with ReferencePanel approach
- **2-point map-click delivery:** `controlPointCallbackRef` pattern in App.tsx — one-shot ref callback avoids needing to thread extra state through multiple layers
- **setCoordinates fallback:** MapLibre v4 has `setCoordinates` on image sources; code detects it via duck-typing and falls back to remove+re-add if absent

### What's wired vs what isn't
- All in-scope items from the spec are wired
- CSS classes referenced (`.overlay-modal`, `.overlay-4corner-grid`, etc.) need stylesheet additions in the main CSS file — Phase 2 spec does not include CSS, but the component class names are consistent and descriptive
- The `beforeId: 'terrain-fill'` guard handles the init race (layer not yet added) by falling back to `undefined` (end of stack) — acceptable because on first load thematic layers are added immediately after style loads
