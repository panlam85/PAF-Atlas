# Memory -- Jacobs, Code Writer, TheaterOS

Things worth remembering between sessions. Tricky areas of the codebase, patterns that worked well, edge cases that bit me, and implementations I am proud of.

---

## Memories

### Contact Lifecycle / GDPR Retention Patterns (2026-04-15)

- 4-stage lifecycle: ACTIVE → DORMANT → ARCHIVED → HARD-DELETED. `lifecycleStatus` text column (CHECK constraint), separate from `status`, `actionStatus`, `deletedAt`.
- Greek Civil Code Art. 250 + Law 4308/2014 Art. 18: `hardDeleteAfterMonths >= 60` is a legal floor. `validateRetentionConfig()` enforces it.
- `financialHoldAfterMonths` is NOT a lifecycle stage — it's a separate exemption window checked in the hard-delete cron pass. It is NOT part of the monotonic ordering check (dormant < archived < hardDelete only).
- `db.execute<T>` generic requires `T extends Record<string, unknown>`. Use `interface RetentionPolicyRow extends Record<string, unknown>` not plain `interface RetentionPolicyRow`.
- Module-level process-lifetime flag pattern: `export let _flag = false; export function _resetFlag(): void { _flag = false; }` — call `_resetFlag()` in test `afterEach` to prevent ordering dependencies.
- Migration idempotency for CHECK + FK: `DO $ BEGIN ALTER TABLE ... ADD CONSTRAINT ...; EXCEPTION WHEN duplicate_object THEN NULL; END $;`
- `retention-config.ts` resolution order: DB (`retention_policies` table, DRAKE-003 future) → ENV (`CONTACT_DORMANT_MONTHS` etc.) → hardcoded DEFAULTS.
- `retention-config.ts` caches 42P01 (table missing) in process-lifetime flag to suppress repeated log spam.

### Work History Surfacing — inactive relationship pattern (2026-04-14)

- "Preserve Work History" (deactivate, not delete) sets `isActive=false`, `endDate=today`, leaves `deletedAt=NULL`.
- To surface these: fetch with `?includeInactive=true`, split on `relationship.isActive !== false` in the component.
- Service method pattern: `getContactOrganizationsAll(id, ctx, includeInactive=false)` — drops only the `isActive=true` filter when flag set; all other guards (`orgId`, `deletedAt`) always present.
- React Query key includes `{ includeInactive }` object so active-only and all-inclusive variants don't collide in cache.
- Broader `contactOrganizationKeys.all` invalidation in mutations covers both variants simultaneously.
- `exactOptionalPropertyTypes` gotcha: `Parameters<typeof Comp>[0]['optionalProp']` resolves to `T | undefined` which can't be assigned to `?:T`. Fix: cast with `?? []` to produce a concrete non-undefined value.
- Org dialog state hook (`useOrganizationDialogState`) is the right place to split active/inactive — keeps all downstream tabs unchanged except the contacts tab that needed the former section.
- Files: `contact-crud.service.ts`, `organization-crud.service.ts`, `contact-organization-relationships.ts` (routes), `contactOrganizationRelationshipService.ts`, `use-contact-organization-relationships.ts`, `contact-organizations-tab.tsx`, `contact-detail-content.tsx`, `useOrganizationDialogState.ts`, `contacts-tab.tsx`.

### Country-Localized Fields + Translations (2026-04-14)

- `orgSettings.country` column added — ISO 3166-1 alpha-2, NOT NULL DEFAULT 'GR'. Migration `0087_add_org_country.sql` applied via Supabase MCP + Drizzle tracking backfilled.
- `COUNTRY_FIELDS` registry at `shared/constants/country-fields.ts` — GR has 19 fields; FR/DE/US/NL/IT/ES/GB are stub arrays for future expansion.
- `useCountryFields('employee')` hook at `client/src/hooks/use-country-fields.ts` — reads `orgProfile?.country`, defaults 'GR', returns translated `ResolvedCountryField[]`.
- `new-employee-dialog.tsx` — `isGreekFieldsEnabled` toggle removed; tab renamed to `t('field.section.countryFields')`; all 19 fields gated by `countryFields.some(f => f.key === '...')`.
- `OrgProfile` interface extended with `country: string | null`.
- `PUT /api/org/profile` now accepts `country` param (2-char ISO code, uppercased via Zod).
- 26 new translation keys added across all 4 languages in `translations.ts` under `field.employee.*`, `maritalStatus.*`, `field.section.*`, `field.org.schoolLevel`.
- `LOCALE_CONFIGS` in `locale-utils.ts` now includes NL (Netherlands) entry.
- `exactOptionalPropertyTypes` fix: conditional assign for optional `RegExp` field in hook's `.map()` (not spread).

### Unified Departments Entity Phase 2 (2026-04-14)

- `sops.department` column renamed → `department_key`. `department_color` column dropped.
- Migration applied via Supabase MCP (db:generate fails without TTY for rename prompts). SQL file: `migrations/0085_sops_rename_department_key.sql`. Snapshot: `migrations/meta/0085_snapshot.json`.
- 10 server/client files updated atomically. Key pattern: `departmentKey` in schema/server/client service types; output shapes for AI tools keep `department` field name for tool contract compat.
- `link-contact-dialog.tsx`, `link-organization-dialog.tsx`, `edit-contact-organization-dialog.tsx`, `org-chart-tab.tsx` all now use `DepartmentSelect allowCustom={true}`.
- `new-employee-dialog.tsx` specialty field now uses `DepartmentSelect allowCustom={true}` wired to `field.onChange`.
- `sops.tsx` filter panel uses live `useDepartments()` data instead of hardcoded `DEPARTMENT_KEYS`.
- `server/routes/search.ts` and `server/services/ai-agent/tool-executor.ts` updated for `departmentKey`.
- Backfill script: `scripts/backfill-departments-phase2.ts` — exact-match only, DRY_RUN=true mode, NOT auto-executed.

### Unified Departments Entity Phase 1 (2026-04-14)

- `shared/schemas/departments.ts` — `departments` table, migration 0083_perfect_hydra.sql applied
- `server/routes/departments.ts` — 5 routes. `POST /reorder` registered before `PATCH/DELETE /:id` (static before parameterized)
- `server/routes/org-setup.ts` — seeds 7 system departments on `POST /api/org/setup`, idempotent via `onConflictDoNothing()`
- `scripts/backfill-departments.ts` — one-off backfill for existing orgs; manual run required
- `client/src/components/shared/department-select.tsx` — backed by `useDepartments()`, colored chips, `allowCustom` prop
- `sops.tsx` + `sop-detail.tsx` — local DEPARTMENT_KEYS/LEGACY_DEPARTMENT_LABELS/resolveDepartment removed, now import from `@shared/utils/department-options`. Cast `translationKey as keyof Translations` required (shared DepartmentKey uses `string`, not union type)
- `AppError(message, 403)` pattern for forbidden-system-row mutations (no ForbiddenError class exists)
- Phase 2 (link-contact/link-org/org-chart dialogs), Phase 3 (Settings tab), Phase 4 (data migration) are separate sessions

### Segments completion plan P1–P3 (2026-04-13)

- `segment-resolver.ts` is the load-bearing shared service — `resolveSegmentContacts`, `resolveSegmentEmailRecipients`, `countSegmentMembersById`, `validateContactOwnership`. Both audience.ts and email-send.ts import from here.
- `criteriaToWhere` intentionally duplicated in `audience.ts` and `segment-resolver.ts` — avoiding circular import. Any update to criteria translation needs both files touched.
- `segmentBodySchema` vs `segmentUpdateSchema`: POST uses the refined schema (with `.refine()`). PUT needs `.partial()` but ZodEffects doesn't support it — extracted `segmentBodyBaseSchema` and applied refinement separately to create `segmentUpdateSchema`. Pattern for any future `.partial()` on refined schemas.
- `segmentMembers` table has composite PK — hard delete (no soft delete), `.onConflictDoNothing()` for idempotent bulk adds.
- CSV export route (`/:id/export.csv`) MUST be registered before `/:id` in audience.ts — otherwise Express matches "export.csv" as the id param.
- Campaign recipients route (`/campaigns/:id/recipients`) also MUST come before `/campaigns/:id` in fundraising.ts.
- Nightly scheduler uses the same setTimeout pattern as FeedbackScheduler — no node-cron dep.

### EntitySearchCombobox migration (2026-04-13)

- `contact-selector.tsx` and `contact-selection-dialog.tsx` both deleted — no consumers remain
- `link-organization-dialog.tsx` and `link-contact-dialog.tsx` both migrated to `EntitySearchCombobox`; they still keep the relationship details form (role/department/checkboxes) but the search list is now server-backed
- `contact-action-dialog.tsx`: `showContactSelector` branch now uses `EntitySearchCombobox` — removed `useContacts` import
- `add-contact-fab.tsx`: replaced `ContactSelector` with inline `<Dialog>` + `EntitySearchCombobox`; `selectedContact` type changed from `ContactWithStats` to `{ id: number; name: string }`
- `useEntitySuggestions` in `simple-booking-cards.tsx` — NOT migrated. It fills phone/email/address/city/state/zip/googleMapsLink from selected entity. EntitySearchCombobox only returns `{ id, label }`. A real migration requires rewriting the booking form's org/contact selection to use ID-based lookup + separate field fill.

### Option D: Dialog-First, Page-as-Escape-Hatch (2026-04-13)

- `ContactDetailContent` in `features/contacts/dialog/components/` — `mode='dialog'|'page'` prop; all features from both surfaces unified
- `OrganizationDetailContent` in `features/organizations/dialog/components/` — same pattern; `orgId` prop required for page mode (Network tab)
- `ContactDialog` and `OrganizationDialog` are now thin wrappers (30-50 lines); all logic in content components
- `contact-dialog-header.tsx` has `extraActions?: ReactNode` — use for injecting the "Open in full page" button
- `organization-dialog-header.tsx` has `children?: ReactNode` — same purpose
- Quick view components unchanged — delegate chain works: QuickView → Dialog → DetailContent
- `OrganizationDialogTabs` component still exists but is NOT used by OrganizationDetailContent (tabs are inlined for mode-specific control)

### Org Chart Phase 1 (2026-04-13)

- `shared/schemas/crm-tenancy.ts` — 3 new columns on `crmOrgMembers`: `positionTitle`, `department`, `reportsToId` (integer, no `.references()` — self-ref pattern, documented with comment)
- Migration `0076_young_yellow_claw.sql` — ready to apply via Supabase MCP (not applied yet)
- `GET /api/org/chart` — active members with directReportCount from O(n) JS pass
- `PUT /api/org/members/:userId/position` — validates reportsToId target active+same org; cycle detection walks active-only map
- `DELETE /api/org/members/:userId` — now wrapped in `db.transaction()` with cascade null on `reportsToId` for direct reports
- Client: `use-org-chart.ts` hook, `org-chart-tab.tsx` component with CSS tree layout, Org Chart tab added to org-management.tsx
- Tab placement: between Profile and Activity Log (dispatch spec takes precedence over design doc when they disagree)

### Systematic integration error handling (2026-04-13)

- `IntegrationNotConfiguredError` in `server/utils/error-handler.ts` — HTTP 503, code `INTEGRATION_NOT_CONFIGURED`. Pattern for any unconfigured integration throw.
- `sendError()` now has `code?: string` as last param. `ApiResponse` interface has `code?: string`.
- `ApiClient.handleErrorResponse` extracts `code` from the parsed JSON body and sets it on the thrown `ApiError`.
- Client utilities in `client/src/lib/integration-errors.ts` — `isIntegrationNotConfigured(error)` and `getIntegrationErrorMessage(error)`. Use in `onError` to show "Integration Required" toast title with actionable message.
- `INTEGRATION_ERROR_CODES` covers: `INTEGRATION_NOT_CONFIGURED`, `OAUTH_NOT_CONFIGURED`, `AI_NOT_CONFIGURED`, `WHATSAPP_NOT_CONFIGURED`.
- Do NOT migrate: AI provider (SSE streaming path), places.ts (graceful degradation), sms.ts (returns `{ success: false }`).
- `email.ts`'s `sendEmail` has its own try/catch returning result objects — error code does NOT propagate to HTTP response from this service.

### Actionable SOPs Phase 6 — AI agent tools + spotlight (2026-04-12)

- `server/services/ai-agent/tools.ts` — 3 new ToolDefinition entries: `list_sops`, `read_sop`, `apply_sop`
- `server/services/ai-agent/tool-executor.ts` — implementations for all 3. `apply_sop` uses `executeActionForApply` (mirrors `executeActionNow` in routes/sops.ts but is intentionally separate — different caller context).
- `GET /api/sops/search?q=&status=` — static route before `/:id` in sops.ts. Returns lightweight shape (no definition JSON).
- `shared/action-registry/action-definitions.ts` — `sop.create` updated: `/create-sop` slash command. New `sop.apply`: `/apply-sop` + `slashSearchMode: 'sop'`.
- `client/src/components/spotlight/use-spotlight-actions.ts` — `/create-sop` (→ `/sops?create=wizard`), `/apply-sop` (→ search then navigate) wired in.
- `client/src/pages/sops.tsx` — `useEffect` reads `?create=wizard` on mount, opens wizard, cleans URL via `history.replaceState`.
- SOP search was already in universal search (search.ts) — spotlight already showed SOP results. No new client hook needed.
- Phase 6 complete. Phases 1-6 all shipped.

### Actionable SOPs Phase 5 — Apply endpoint + checklist UI (2026-04-12)

- `POST /api/sops/:id/apply` — body: `{ entityType, entityId }`. Runs `automatic + now` actions immediately; creates `sop_applied_actions` rows for manual actions.
- `executeActionNow()` in `server/routes/sops.ts` (module level, below registerSopRoutes) — 3 live types: create_task → todos, create_note → notes (no bookingId FK), move_stage → bookings.pipelineStageId. 5 types stubbed.
- `sop_applied_actions` table: migration 0070_third_violations. Drizzle tracking row 71.
- Client: `useSopAppliedActions`, `useCompleteSopAction`, `useSkipSopAction` in `use-sop-actions.ts`. `useApplySop` in `use-sops.ts`.
- `SopActionsSection` in booking-detail-page.tsx — renders null when no actions. Wired between Contracts and Ticketing sections.
- `ApplySopDialog` in sops.tsx — "Apply to..." in context menu. Entity type Select + numeric ID input.
- notes table has NO bookingId FK column — booking notes created without entity link (only org/contact FKs exist).

### Actionable SOPs Phase 4 — Action Definitions (2026-04-12)

- `VALID_RULE_ACTION_TYPES` in `server/routes/automations.ts` (line ~713) now includes `create_note`, `update_field`, `trigger_automation` for SOP Phase 5 automation rule creation.
- `client/src/components/sop/wizard-steps/action-attachments-step.tsx` — wizard step 18. Writes `steps[i].action` (sopActionSchema) via `form.setValue`. Local state collects timing/mode as UI helpers only.
- Never use `FormLabel` from `@/components/ui/form` outside `<FormField>` — it calls `useFormField()` which throws. Use `Label` from `@/components/ui/label` for standalone labels in local-state forms.
- Offset unit Select values must match the schema enum (`'m'`, `'h'`, `'d'`) — not human-readable strings — to avoid cast errors in `buildSopAction`.
- `sectionKey: 'stepActions'` is the gate for the Action Attachments conditional step. `getDefaultSectionValue('stepActions')` returns `[]`.
- Phase 5 complete. Phase 6 next: AI agent integration.

### Actionable SOPs Phase 3 — PDF Export (2026-04-12)

- `server/services/sop-pdf.ts` — `renderSopPdf(definition, title, meta?)` returns a `PDFDocument` instance (not Buffer). Caller does `doc.pipe(res); doc.end()` — streaming, no full-buffer memory cost.
- Footer stamps all pages using `doc.bufferedPageRange()` after content laid out. Requires `bufferPages: true` in PDFDocument constructor.
- `heightOfString()` does NOT accept `fontSize` in options — set font size via `doc.fontSize(n)` before calling.
- All 19 content sections + footer = 20 total. Sections skipped entirely when empty/undefined — no empty headers.
- Legacy-format guard at top of route: `if (!sop.definition)` → 400 with wizard-edit instruction.
- `doc.pipe(res)` followed by `doc.end()` is the correct streaming pattern. The stub used buffer accumulation — the full impl uses streaming (less memory).
- Phase 4 next: action attachments (step 18 wizard UI + `VALID_RULE_ACTION_TYPES` extension).

### Actionable SOPs Phase 2 — Wizard UI (2026-04-12)

- 18 wizard step components in `client/src/components/sop/wizard-steps/`
- `client/src/components/sop/sop-wizard.tsx` — main wizard: single `useForm<SopDefinition>`, `FormProvider`, `useFieldArray` per step, sidebar with Switch toggles for conditional sections
- `z.array(z.string())` sections (doneCriteria, prerequisites, financial) need `name as never` in `useFieldArray` + item coercion `typeof f.value === 'string' ? f.value : ''` — RHF requires object arrays but schema uses plain strings
- `exactOptionalPropertyTypes` gotcha in spread: use `{...(condition ? { prop: value } : {})}` to avoid passing `undefined` to optional props
- Dual render path in `sops.tsx`: `item.definition` → `handleOpenWizardEdit`, else → markdown dialog. Both coexist indefinitely.
- 29 translation keys added (`sop.wizard.*`) in all 4 languages
- `sopMeta` prop on `SopWizard` carries title/code/dept for the save payload (definition goes to `definition` field, metadata flows via `sopMeta`)
- Phase 3 next: PDF rendering via pdfkit. Phase 4: action attachments.

### Actionable SOPs Phase 1 (2026-04-12)

- `shared/schemas/sop-definition.ts` — new file, full `sopDefinitionSchema` Zod schema + exported types. No Drizzle deps, pure zod.
- `sops` table `definition: json` column added (nullable, default null). Drizzle uses `json` type (not `jsonb`) — matches generated migration.
- Migration `0068_round_edwin_jarvis.sql`. Drizzle tracking: 68 → 69.
- Route fix: `POST /api/sops/reorder` was AFTER `GET /api/sops/:id` — Express would match 'reorder' as the id param. Static routes before parameterized.
- SopService double-unwrap pattern: `apiClient.get<{ data: Sop[] }>` then `res.data?.data` was wrong — ApiClient auto-unwraps the `{ success, data }` envelope. Correct: `apiClient.get<Sop[]>` then `res.data`.
- PDF stub uses pdfkit: `import PDFDocument from 'pdfkit'`, buffer accumulation pattern (`doc.on('data', chunk => chunks.push(chunk))`, `doc.on('end', () => res.send(Buffer.concat(chunks)))`).
- Phase 2: wizard UI, Phase 3: full PDF rendering, Phase 4: action execution.

### Circular import pattern in shared/schemas

`seasons.ts` formerly imported `bookings.ts` solely for `venueAvailability.bookingId`. This blocked adding `bookings.seasonId → seasons.id` FK (would close the cycle). The fix: move the dependent table to its own leaf file that imports from the dependency, not the other way around. The barrel just exports both. Consumer routes importing via the barrel need zero changes.

### Migration 0049 (2026-04-11)

- `bookings.season_id → seasons.id` FK now real at DB level (was ORM-only workaround)
- `contact_org_unique_idx` now leads with `orgId` for multi-tenancy defense-in-depth

### Drizzle journal vs DB state gap

Drizzle Kit `db:generate` writes SQL to `migrations/` and updates `_journal.json`, but does NOT apply to the DB. The DB state can lag behind the journal. Phase 1 generated `0051_productive_mysterio.sql` (spaces table) but it was never applied — Phase 2 discovered the table missing. Always verify with `SELECT * FROM information_schema.tables WHERE table_name = 'x'` before assuming a generated migration is live. Apply via Supabase MCP `apply_migration` when needed.

### Multi-stage venues Phase 2 (2026-04-11)

- `scripts/backfill-spaces.sql` creates one `spaces` row per venue-like org
- 3 rows inserted for 3 theater-type orgs (all from one tenant: `org_3BysT56dKaWrtP1lxsEGIBWW0Nb`)
- Type mapping: theater/venue → 'theater', school → 'hall', else → 'other'
- Idempotency guard: `NOT EXISTS (SELECT 1 FROM spaces s WHERE s.organization_id = o.id AND s.org_id = o.org_id AND s.deleted_at IS NULL)`

### Multi-stage venues Phase 5 (2026-04-11) — Space picker in booking + rental dialogs

- `client/src/components/shared/space-picker.tsx` — new reusable component, 121 lines
- `client/src/components/booking-dialog/sections/who-section.tsx` — VenueSection now uses `venueOrganizationId` for org picker + SpacePicker for spaces
- `client/src/components/rental-dialog.tsx` — added `spaceId: number | null` to RentalForm + SpacePicker below org grid
- `client/src/services/RentalService.ts` — added `spaceId?: number | null` to CreateRentalData
- `client/src/services/BookingService.ts` — added `venueOrganizationId?: number | null` to CreateBookingRequest
- `client/src/components/booking-dialog/utils/booking-api-utils.ts` — venueOrganizationId flows through both create and update transform paths
- `server/routes/bookings/bookings-mutations.ts` — POST strips `sanitizedData.spaceId = null`; PUT+PATCH do `delete updateData.spaceId`; POST fkChecks removed old organizations-table spaceId check
- Key semantic: `venueOrganizationId` = org picker (organizations.id), `spaceId` = space picker (spaces.id). Server resolver uses whichever is present. Legacy `bookings.spaceId` column left NULL until Phase 6-7.

### Multi-stage venues Phase 4b (2026-04-11) — Spaces tab in org dialog

- `client/src/hooks/api/use-spaces.ts` — CRUD hooks (useSpaces, useSpace, useCreateSpace, useUpdateSpace, useDeleteSpace)
- `client/src/features/organizations/dialog/components/tabs/spaces-tab.tsx` — SpaceFormDialog + SpaceCard + SpacesTab, all at module level
- `client/src/features/organizations/dialog/components/organization-dialog-tabs.tsx` — added Spaces tab (grid-cols-9/11), position: after Bookings, before Actions
- ApiClient pattern: use lowercase `apiClient` singleton + `ApiResponse<T>` shape (`response.data.spaces` / `response.data.space`)
- No pricing policy selector — `defaultPricingPolicyId` deferred until a pricing policy search endpoint exists
- ConfirmationDialog wired for delete; useRef for stable mutation refs; useEffect on space?.id not full object

### Phase E Wave 3 (2026-04-11) — system.ts formId FK wired

- `customerFeedbackResponses.formId → feedbackFormTemplates.id` FK wired (migration 0059_typical_mathemanic)
- Target table `feedbackFormTemplates` lives in `shared/schemas/feedback.ts` (line 96)
- No circular import: feedback.ts doesn't import from system.ts
- Zero read/write sites in server/ or client/ for formId — column is unused but reserved
- Drizzle tracking: 59 rows (apply_migration handles insertion automatically)

### Wave 10c (2026-04-12) — Widget domain enforcement + postMessage + venueLayouts FK

- ARCH-3: GET `/api/widget/:token` enforces 7-day grace period: token > 7 days old AND no `allowedDomains` → 403 HTML page. `createdAt` is `Date | null` from Drizzle — always guard before `.getTime()`.
- XX-002: `renderWidgetHtml` and `renderConfirmationHtml` both take `targetOriginJs: string` param. Computed as `'https://domain[0]'` (JS string literal) when domains configured, else `window.location.origin` (JS expression). Template string interpolation: `${targetOriginJs}` in the inline script block.
- `venueLayouts` schema had NO `organizationId` column — only `venueName: text`. "Find the column referencing organizations" was a false premise from the spec. Migration 0065 adds `spaceId → spaces(id)` as nullable additive column.
- Drizzle tracking: 65 → 66 after 0065_aberrant_calypso.

### Wave 10a (2026-04-12) — Org-scoped public slugs

- Migration `0064_crazy_pyro.sql` — 4 DROPs + 4 CREATEs. Drizzle tracking: 64 → 65.
- `ticket_events_public_slug_unique` constraint dropped (was column-level `.unique()` — Drizzle generates both column unique AND table uniqueIndex, producing duplicate constraints. Always drop the column-level `.unique()` when adding a table-level composite uniqueIndex.)
- `resolveOrgIdBySlug` helper duplicated across 3 route files (ticketing-public.ts, ticketing-season-packages.ts, ticketing-pdf.ts). Not extracted to shared — these are separate route registration files with no shared import surface. Acceptable duplication.
- `promo-codes/validate` moved under `:orgSlug` even though spec said globally scoped — body.slug is org-specific now, endpoint needs org context. Spec intent (simple, no path prefix) was wrong given the implication of org-scoped slugs.
- `orders/:orderNumber` kept globally scoped but `orgSlug` query param added — orderNumbers are globally unique but the eventSlug used to derive orgId is now org-scoped. Same treatment for tickets-pdf endpoint.
- `SeatPicker` component had no callers yet (Phase 5c unfinished) — safe to change its prop signature.
- `orgSettings` is in `shared/schemas/org-settings.ts`, exported via barrel `@shared/schemas`. Direct path import needed in fundraising.ts (which imports other schemas directly by path, not via barrel).

### D3 + R7 (2026-04-12) — ticket_events parent CHECK + bookingType retirement

- Migration `0063_lowly_darwin.sql` — 4 statements, Drizzle tracking: 63 → 64
- D3: `ticket_events_parent_chk` uses Option B: `deleted_at IS NOT NULL OR show_id IS NOT NULL OR ...`. Soft-deleted orphans exempt.
- R7: `bookings_booking_type_chk` now `IN ('private_show', 'open_show', 'shared_show')`. DEFAULT changed to `'private_show'`.
- `deleted_by='system'` fails FK to users — use NULL for system-initiated soft-deletes.
- Dead `|| bookingType === 'performance'` removed from 4 client files; display fallback `?? 'performance'` changed to `?? 'private_show'` in bookings-table.tsx.
- booking-templates.ts fallback changed from `'performance'` to `'private_show'`.

### rental_in modifier refactor (2026-04-11) — R0–R6 complete

- `isRentalIn: boolean NOT NULL DEFAULT false` added to `bookings` table (migration 0052)
- `bookings_booking_type_chk` CHECK constraint: `IN ('private_show', 'open_show', 'shared_show', 'performance')` (migration 0053)
- `is_public_audience` column dropped (migration 0054) — `bookingType === 'open_show'` is now sole source of truth
- `isRentalIn` tightened to NOT NULL (migration 0055)
- 13 consumer files updated: AI agent enum first (critical), then form types, then UI components and display sites
- Display-only files kept legacy `rental_in` label maps for backward compat with old data
- `when-section.tsx` auto-coerce behavior changed: space pick → `isRentalIn=true` (not `bookingType='rental_in'`) — leaves bookingType as user's choice
- Booking dialog: `rental_in` SelectItem removed, replaced with `isRentalIn` Checkbox
- `isPublicAudience` removed from Zod schema, entity factories, and all write sites
- Drizzle tracking: 56 rows (was 52 before this refactor, 4 new migrations)
- Backfill script: `scripts/backfill-is-rental-in.sql` — idempotent, proved as no-op on dev DB

### D11: Pipeline stage column cleanup (2026-04-11)

- `bookings.stage: text` dropped. `bookings.pipeline_stage_id: integer NOT NULL FK` is the sole source of truth.
- Migration `0056_tan_plazm.sql` applied. Drizzle tracking: 11 rows.
- `BookingViewModel extends BookingWithDetails extends Booking` — once schema field removed, ALL reads on that type break. Had to fix 14 client files.
- `optimisticMoves` in pipeline.tsx changed from `Record<number, string>` to `Record<number, number>` — now stores integer pipelineStageId, not stageId text.
- `DashboardBookingSummary.stage: string | null` kept intentionally — analytics service JOINs pipelineStages and aliases `stageId as stage` for this widget. Not a bug.
- `UpdateBookingRequest.stage?: string` kept — server still accepts stageId text and resolves to FK. Added `pipelineStageId?: number | null` alongside for direct FK writes (auto-move mutation).
- `InsertBooking.pipelineStageId` is NOT NULL → client-side `buildBookingInsertFromFormData` must set `pipelineStageId: 0` as placeholder (server resolves from `stage` text via `CreateBookingRequest.stage`).
- `useBookingsData` exposes `stageIdToText: Record<number, string>` — use this in components that have a `Booking[]` prop but no direct access to `pipelineStages`.

### Phase D — Bookings unification (2026-04-12)

- `multiple_bookings` and `multiple_booking_participants` tables dropped (migration 0060_white_killmonger)
- `tour_legs.multiple_booking_id` column dropped in same migration
- Data probe confirmed 0 rows — no data migration required
- Drizzle tracking: 60 → 61 rows
- Server files deleted: `server/routes/multiple-bookings.ts`, `server/migrations/migrate-multiple-bookings.ts`
- Client files deleted: `MultipleBookingService.ts`, `use-multiple-bookings.ts`, `multiple-booking-dialog.tsx`, `multiple-bookings-page.tsx`, `multiple-booking-detail-page.tsx`
- `booking_participants` is now the sole participants mechanism (no more parallel table hierarchy)
- `bookingType='shared_show'` remains the canonical marker for multi-org bookings; the standard booking dialog + booking_participants handles them
- Series tab removed from bookings.tsx — `?view=series` URL param no longer valid (redirects to `all`)
- Drizzle migration ordering issue: Kit generated DROP COLUMN after DROP TABLE. Always verify drop ordering in removal migrations and reorder manually if needed.

### Multi-stage venues Phase 7b (2026-04-12) — DROP COLUMN venueOrganizationId

- Migration `0062_lying_ben_urich.sql` — dropped `venue_organization_id` from both `bookings` and `rentals`
- Drizzle tracking: 62 → 63 (hash `e8f59d1569b35da2c804aa6843e0fe28099ddc27c022455a8d114c9017d11d9c`)
- Claudia's warning: `rentals.venue_organization_id` was NOT NULL in DB but schema had no `.notNull()`. Drizzle skipped spurious `DROP NOT NULL` since the column was being dropped anyway.
- `venue-resolver.ts` simplified: `VenueInput` now only has `spaceId`, Case 2/3/7 logic removed entirely
- `rental-dialog.tsx`: prop renamed `venueOrganizationId` → `prefillOrgFilterId`
- `GET /api/rentals` now LEFT JOINs spaces and returns `spaceName` (uses `getTableColumns(rentals)` spread)
- `replace_all` gotcha: fragment `// Phase MS7a: replaces venueOrganizationId filter` was a suffix on a property line — `replace_all` turned `spaceId?: number; // Phase MS7a: replaces venueOrganizationId filter` into `spaceId?: number; filter`. Always use targeted edits when the match pattern appears as a substring.

### Multi-stage venues Phase 6 (2026-04-12) — Re-point bookings.spaceId FK + add rentals.spaceId

- Migration `0061_short_ultimo.sql` — Drizzle generated correct order, no manual reorder needed
- `bookings.spaceId` FK now references `spaces(id)` (was `organizations(id)`)
- `rentals.space_id` column added with FK to `spaces(id)` + `rentals_space_id_idx` index
- `bookings-mutations.ts`: removed all three MS5 strips; spaceId now persisted via resolver's validated value
- `rentals.ts`: POST adds `spaceId: resolvedVenue.spaceId` override; PUT/PATCH use conditional persist-or-delete pattern
- `validateBookingFKs` spaceId check: changed from `organizations` table to `spaces` table with orgId isolation
- Rental dialog SpacePicker already existed from MS5 — no UI changes needed
- `venue-resolver.ts` NOT touched: still returns venueOrganizationId as canonical. MS7 will refactor resolver.
- Drizzle tracking: 61 → 62 (hash `c03fbebc1d93636a5c5d6cd3e28ba16df774abce7c9044a9d9246bf6044cc72b`)

### Multi-stage venues Phase 3 (2026-04-11) — API input compat shim

- `server/services/venue-resolver.ts` — new helper, resolves spaceId or venueOrganizationId to canonical org id
- Wired into: `bookings-mutations.ts` (POST/PUT/PATCH), `multiple-bookings.ts` (POST/PUT), `rentals.ts` (POST/PUT/PATCH)
- `rentals.ts` Zod schema: `venueOrganizationId` changed from required to optional; runtime guard added for POST
- `bookings-mutations.ts`: `insertBookingSchema` already included `spaceId` (auto-generated from Drizzle schema)
- `?? null` pattern at all call sites to normalize Zod's `T | undefined` to `T | null` for `VenueInput` under `exactOptionalPropertyTypes`
- PUT/PATCH rentals: `delete updateData.spaceId` to prevent Drizzle update from receiving a column that doesn't exist on `rentals` table
- No schema changes, no migration generated (Phase 3 is API-layer only)
