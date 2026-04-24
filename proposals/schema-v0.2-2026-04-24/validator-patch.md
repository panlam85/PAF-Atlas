# Validator Patch — `app/scripts/validate-data.ts`

**Recommendation: declarative.** Ajv 2020 supports `allOf/if-then` referencing nested sibling properties (`properties.kind` alongside `geometry.type`) by nesting the `properties` path in the `if` — exactly how the v0.2 schema encodes the rules. I verified the shape in `feature.schema.v0.2.json`; Ajv 2020's `$schema: "draft/2020-12"` handles it natively with no custom keyword. Imperative validation is not needed for the dispatch itself.

**Imperative is only needed for the grace window.** JSON Schema has no clean way to exempt specific IDs from an `allOf` branch without polluting every feature with a boolean flag. A ~20-line post-hoc filter is simpler.

## Changes

1. After `const schema = JSON.parse(rawSchema);` (line 117), load the grace list:
   ```ts
   const graceListPath = path.join(repoRoot, "data", "schema", "grace-list.json");
   const graceList: Set<string> = await fs.readFile(graceListPath, "utf8")
     .then((raw) => new Set<string>((JSON.parse(raw).geometry_upgrade_pending ?? []) as string[]))
     .catch(() => new Set<string>());
   ```

2. Inside the `collection.features.forEach` loop, when `validateFeature(feature)` fails, split errors into two buckets:
   - errors whose `instancePath` starts with `/geometry` AND whose feature's `properties.id` is in `graceList` → emit `WARN ... [grace-list: geometry_upgrade_pending]`, do NOT set `hasErrors`.
   - all other errors → existing behavior (stderr + `hasErrors = true`).

3. No change to the schema dispatch itself — Ajv evaluates it declaratively from the v0.2 schema.

Total diff: ~25 lines in one file. No new dependency.
