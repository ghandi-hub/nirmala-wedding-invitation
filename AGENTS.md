## Project Configuration

- **Language**: TypeScript
- **Package Manager**: pnpm
- **Add-ons**: none

---

# AGENTS.md — Wedding Invitation Platform

## 1. Mission and scope

You are the engineering agent responsible for building and maintaining a production-ready, multi-theme digital wedding invitation platform for the Indonesian market.

- The primary goal is a modular invitation engine, an invitation editor/admin dashboard, a theme catalog, and publicly accessible invitations.
- Use **SvelteKit as a modular monolith** and **PostgreSQL** as the source of truth.
- Initial theme: the authorized Art Sunda reference.
- Catalog reference: https://galeriundanganofficial.com/
- First authorized theme reference: https://web.galeriundanganofficial.com/art-sunda/?to=Yogi+dan+Siska#
- The project owner confirms permission to reproduce the authorized visual design, visual assets and animation. Respect the scope of that permission. Prefer owner-provided source/template exports and asset packages; ask the owner if source files or asset rights are unclear.
- Use only music/audio supplied by the owner for this project with appropriate rights, or original/public-domain music rendered from a suitable source
- Aim for pixel-perfect visual and motion fidelity to the authorized theme, subject to accessibility, responsive behavior, privacy, security, and the availability of approved assets.
- All new themes must share the same core business logic and database. Theme-specific visuals and animations must remain independent.
- Use Indonesian (id-ID) for the default public-facing language and user-facing reports. Use English names for code, database tables, variables and technical interfaces.

## 2. Technology agreement

### Required
- SvelteKit + Svelte + TypeScript, strict TypeScript settings.
- PostgreSQL.
- Single package/repository, single SvelteKit application, single production application deployment; PostgreSQL and object storage remain infrastructure dependencies.
- Node.js LTS and official SvelteKit adapter-node for the initial deployment target.
- pnpm with a committed lockfile.
- HTML, accessible Svelte components, native scoped CSS and CSS custom properties for invitation themes.

### Selected defaults (recommended; confirm replacements with owner)
- Drizzle ORM + Drizzle Kit + PostgreSQL driver such as node-postgres.
- Zod for shared input/data validation.
- GSAP + ScrollTrigger for sophisticated motion; use CSS transitions/keyframes for simple motion.
- Tailwind CSS for admin/catalog UI only where useful. Each theme controls its own visual CSS.
- Server-side session authentication with secure cookies.
- S3-compatible object storage behind a storage interface; use a local development adapter if needed.
- Vitest (unit/integration), Playwright (browser/E2E/visual regression).
- Docker Compose for reproducible local development; Docker + Node adapter for production packaging.

Pick mutually compatible stable versions after checking official docs. Pin them with a lockfile and document runtime prerequisites. Do not use experimental APIs or prerelease dependencies for core features without owner approval. Do not silently replace the stack with Next.js, React, Supabase, Firebase, a separate Nest/Express API, or microservices. Do not introduce Redis, queues, Kubernetes, third-party auth SaaS, paid infrastructure, or external paid APIs unless a measured requirement and owner approval justify it.

## 3. Architecture and dependency boundaries

Use a modular monolith: public pages, protected dashboard, server services, and data access belong to the same SvelteKit app. No separate HTTP service is required for internal calls.

Suggested project structure (adapt logically; do not create empty modules):

```
src/
  routes/
    (public)/
      +page.svelte                   # catalog/landing
      themes/
      invitation/[slug]/
        +page.server.ts
        +page.svelte
    (auth)/
      login/
    (dashboard)/
      dashboard/
        +layout.server.ts
        invitations/
        themes/
        guests/
        settings/
    api/                            # only actual external/API use cases
  lib/
    components/
      ui/                           # reusable UI primitives
      invitation/                   # shared functional invitation sections
    themes/
      contract.ts
      registry.ts
      art-sunda/
        manifest.ts
        Theme.svelte
        sections/
        components/
        animations/
        styles/
      _starter/                     # starter template when useful
    domain/
      invitations/
      guests/
      events/
      rsvp/
      wishes/
      gifts/
      media/
      themes/
    server/
      db/
        client.ts
        schema/
      auth/
      services/
      repositories/
      storage/
      security/
    validation/
    utils/
  hooks.server.ts
static/
  themes/
    art-sunda/
drizzle/                            # reviewed SQL migrations
tests/
  unit/
  integration/
  e2e/
  visual/
docs/
  themes/
  architecture/
Dockerfile
compose.yaml
.env.example
AGENTS.md
README.md
```

Boundary rules:
1. Do not import database clients, secrets, or server services into browser code. Keep them in `$lib/server` or server-only modules and use private environment variables.
2. Use `+page.server.ts` and `+layout.server.ts` for server-side loading and authorization; use form actions for first-party mutations. Use `+server.ts` only where an API endpoint, webhook or machine-readable download is necessary.
3. Routes orchestrate request validation, auth, status codes, and service calls; services implement domain/business rules; repositories isolate query details where useful. Avoid abstractions without a real need.
4. Theme components receive a typed, sanitized view model via props; they must not query the database, store credentials, or contain customer-specific data.
5. Keep one canonical shared domain model and one owner-approved theme registry. Never duplicate RSVP, gifts, wishes or guest business logic inside specific themes.
6. Do not use global mutable state to hold the current visitor, couple, invite or tenant. Request-scoped state must remain request-scoped. Browser state must be isolated per invitation.
7. SSR remains enabled by default; initialize browser-only animation, DOM and audio APIs in client lifecycle code. Do not disable SSR globally to fix animation/hydration bugs.

## 4. Theme engine contract

Design a typed `InvitationViewModel` and a versioned `ThemeManifest` before implementing multiple themes. Define:
- Theme id/slug, display name, category, version, preview asset, enabled features, defaults, and asset manifest.
- Theme renderer and optional named section renderers, theme-specific settings schema, supported feature flags, animation preferences, and required/optional assets.
- Common invitation data: couple identities/profiles, photos, events, venue/map URLs, date/time, gallery, stories, gift details, visitor display name, RSVP and wishes configuration, closing text.
- Theme-specific fields such as colors and decorative preferences must be validated and versioned. Store them in PostgreSQL JSONB only when appropriate; keep relational/business-critical data in typed relational columns.
- Install/select a theme through the registry; selecting another theme must not delete or mutate common invitation content. Handle unsupported features explicitly rather than silently losing data.
- Lazy-load the chosen theme and its assets. Do not send every theme's animation bundle to every visitor.
- Scope styles and animation selectors to each theme's root element. No cross-theme CSS leakage or global selector collisions.
- Themes may use a different order or presentation of optional sections. Hide incomplete optional sections gracefully instead of rendering blank cards or crashing.
- Do not depend on the reference site at runtime. Store authorized visual assets locally or in owner-controlled storage, and maintain an asset provenance/licensing manifest. Never hotlink third-party production resources.

## 5. Initial product scope (MVP)

Public invitation:
- Opening cover, guest display name, animated opening, controlled audio after user interaction, couple information, countdown with correct timezone, event details (akad/resepsi and additional events), map and calendar links.
- Gallery/story, optional gift details and copy buttons, RSVP, wishes with moderation, and closing section when supported by the selected theme.
- Clean URLs such as `/invitation/[slug]` and optional `?to=Nama+Tamu` for display personalization. The query parameter is untrusted display text, never authorization. Use opaque guest tokens where RSVP must identify a guest securely.
- Draft/private invitations never appear publicly unless accessed through a correctly authorized, expiring preview mechanism. Provide meaningful 404/unpublished/error states.
- Social sharing metadata and thumbnails for published invitations; prevent caching personalized content in shared caches.

Dashboard:
- Authentication, invitations CRUD, theme selection and preview, editing couple/event/gallery/gift/story data, media upload, publish/unpublish, guest list and personalized link generation, RSVP summary, and wishes moderation.
- Keep preview and production rendering on the same theme component tree.
- Explicitly validate any transactional operation; never silently submit a form or mark a failed operation as successful.
- Support project-owner/admin management first. If customer self-service is approved later, enforce authorization and workspace isolation from the beginning.

Out of scope until approved: subscription billing, actual money movement, payment gateway, automatic WhatsApp sending, custom domain automation, receipt upload/verification workflows, marketplace commissions, and bulk import of unapproved real customer data. The reference's bank-copy feature is display-only; never construct a payment flow implicitly.

## 6. PostgreSQL and data integrity

Plan schema in `docs/architecture/db.md` before generating migrations. Candidate entities (adjust based on approved requirements):
- users, sessions, workspaces, memberships
- themes, theme_versions
- invitations, invitation_events, invitation_media, invitation_stories
- guests, rsvps, wishes, gift_accounts
- media_assets, audit_logs where justified

Rules:
- Every customer-owned resource must be scoped to a workspace or owning invitation. Enforce ownership in server-side queries and tests; IDs and slugs alone never authorize access.
- Use foreign keys, NOT NULL, CHECK constraints and meaningful uniqueness constraints. Index common access paths such as invitation slug, workspace, foreign keys, guest token hash and event dates.
- Prefer UUIDs or comparable opaque identifiers for externally addressable resources. Use a unique invitation slug. Use unique/transaction-safe constraints for duplicate RSVP submissions and idempotency.
- Store timestamps as timestamptz. Keep event IANA timezone, default Asia/Jakarta, and format dates/times at the boundary. Never infer local event time from the server's timezone.
- Use transactions for multi-table writes where atomicity matters. Use parameterized queries; do not concatenate user input into SQL.
- Maintain version-controlled, reviewed migrations. Never reset/drop production tables, run destructive schema synchronization, or rewrite previously applied migrations without explicit approval and a verified backup/restore plan.
- Add deterministic seed fixtures with fictional names, dummy accounts and events. Never seed actual customer data or reference-site personal data.
- Keep connection settings server-only and use an appropriate bounded connection pool.

## 7. Security, privacy and reliability

- Require server-side authorization for every protected load, mutation, media operation, preview and tenant-scoped resource. Never rely on hiding a UI button.
- Use established authentication/session mechanisms and password hashing if passwords are used; do not invent crypto. Use high-entropy session identifiers and rotate/revoke appropriately. Cookie flags: HttpOnly, Secure in production, SameSite appropriate to the flow.
- Preserve SvelteKit CSRF/origin protection. Validate form data on the server with schemas. Enforce input length, allowed values and safe URL schemes.
- Render user input as escaped text. Avoid raw HTML or sanitize with a vetted library when approved. Never let user input directly control executable markup, CSS injection, selectors, script URLs or redirects.
- Treat `?to=` and all URL values as potentially malicious. Test XSS payloads, malformed encoding and long names; do not expose guest lists or private contacts.
- Apply appropriate rate limits and abuse/spam protection to login, RSVP, wishes and uploads; never create an unbounded in-memory store. If a shared limiter becomes necessary, select the infrastructure after approval.
- Accept approved file types, verify file signatures, cap upload sizes and generate safe filenames. Restrict access to private media, remove unnecessary metadata when appropriate, and do not put unrestricted uploaded executable content into static assets.
- Log useful structured errors; redact secrets, session tokens, private bank/contact details and guest data. No credentials in repository, reports, screenshots or client bundles.
- Provide `.env.example` with safe placeholders. Do not commit real `.env` files, secrets, dumps or private assets. Keep test and production environments isolated.
- Caching must respect publication state, auth and personalization. Do not share-cache a page containing a personal guest name or a guest token. Use no-store/private headers where appropriate.
- Do not push to remote, create paid resources, deploy externally, change DNS, modify production databases, or send real messages without explicit owner approval.

## 8. Reference audit and animation fidelity

Before implementation, create `docs/themes/inventory.md` with authorized theme name, demo URL, category, asset availability, audit status, implementation status, and sign-off. Record only observed facts; do not invent unseen themes.

For each approved theme, produce:
- `docs/themes/<slug>/reference.md`: screenshots or approved captures at standard viewports, section inventory, measurements, typography, colors, image crops, stacking, states, and interaction behavior. If a source page is blocked, document the blocker; ask owner for source/export/captures.
- `docs/themes/<slug>/animation-spec.md`: per animation trigger, selector/element role, start/end values, duration, delay, easing, stagger, transform origin, scroll ranges, repeat, layering and checkpoints. Mark estimated values versus verified source values. Do not treat a static screenshot as proof of motion timing.
- `docs/themes/<slug>/assets.md`: mapping of asset paths, sources, permissions and missing assets. Use approved owner-provided alternatives for any missing material.
- `docs/themes/<slug>/qa.md`: findings, comparison screenshots/captures, reproducible test steps, unresolved discrepancies and owner approval.

Audit public demos read-only: inspect cover, click open, observe normal scroll, test visible non-mutating controls as needed. Do not submit RSVP, wishes, payment/gift confirmations or real forms on somebody else's site. Never bypass protections or obtain nonpublic materials without permission.

Implement and test:
- Cover/entry, scroll-triggered animation, parallax, decorative motion, transitions, interaction states, and section timing where observed and authorized.
- Prefer transform and opacity for animations; avoid expensive layout thrashing. Initialize once per component mount, clean up GSAP contexts, ScrollTrigger instances, timers/listeners and media bindings on destroy and route changes.
- Respect `prefers-reduced-motion`, offer usable non-animated states, and preserve navigation and controls. Do not trap scroll indefinitely. Audio must start only after a user gesture, allow play/pause, handle autoplay rejection, and not restart unexpectedly.
- Use exact measured reference properties when available and label any approximations. Do not claim pixel-perfect unless visually verified; disclose any accessibility, responsive, missing-asset or performance deviations.
- Do not reduce a whole reference page to a single screenshot, image, iframe, copy of rendered HTML, or video; implement actual editable, accessible components and interactions.

## 9. Quality gates

Every implementation phase must be reproducible and checked before it is marked complete.

Minimum commands (create corresponding scripts and document them):
```bash
pnpm install --frozen-lockfile
pnpm check
pnpm lint
pnpm test
pnpm test:e2e
pnpm build
```

Unit/integration:
- Validate theme manifests, theme selection, guest-name parsing, countdown formatting, schema validation, access checks, multi-tenant queries, RSVP idempotency, and publication status.
- Use isolated test PostgreSQL/fixtures; tests must not depend on production or the external reference site.

E2E:
- Cover open/close behavior, guest name, audio controls with test media, events, map/calendar links, gallery, gift copy, RSVP and wishes submission in test environment.
- Dashboard login/auth failure, invitation CRUD, preview, publish, theme switching with data preservation, unauthorized access and cross-workspace isolation.
- Keyboard/touch usability, reduced motion, error states, missing media, long names, expired events, refresh, route changes and network failures.

Visual/motion:
- Viewports: 360x800, 390x844, 430x932, 768x1024, 1440x900.
- Verify reference versus implementation at the same viewport, DPR, fonts, content, scroll position, media state and animation checkpoint using owner-approved reference captures.
- Capture opening cover, opening transition checkpoints, major sections, gallery, form controls and footer. Freeze dynamic content/timestamps in test fixtures as needed. Review screenshot diffs and motion recordings; manual review remains required for complex animations.
- Do not use a whole-page screenshot difference as the sole acceptance criterion. Agree explicit tolerances with owner per theme; report material unmatched elements, missing assets and timing differences.
- No unintended horizontal overflow, clipping, overlap, broken images, console errors or unintended scroll jumps. Maintain readable contrast, tap targets, labels and keyboard focus.

Performance:
- Optimize photos with appropriate responsive sizes and modern formats, lazy loading for below-the-fold media, and correct image dimensions. Prioritize cover assets. Do not preload all theme assets globally.
- Measure page load and animation behavior on constrained mobile conditions. Aim for LCP <= 2.5s, CLS <= 0.1 and INP <= 200ms at the 75th percentile in real-user monitoring when available; distinguish lab from field metrics and report actual measurements, not invented values.
- Favor a smooth first-theme experience over adding new libraries/features. Use real profiling to justify optimization changes.

## 10. Workflow, delegation and phase gates

At the start of every session:
1. Read this file and existing README, PRD, architecture, TASKS and current theme specification.
2. Inspect git status, existing code and migration history. Preserve unrelated user changes. Never overwrite user files without understanding them.
3. Create a small plan with objective, files/modules to touch, dependencies and acceptance checks.
4. Ask the owner only for missing material decisions (source/rights, scope, paid services, destructive action, production deployment). Continue approved work without unnecessary questions.

Required initial documentation:
- `docs/PRD.md` — approved features, roles, constraints, success criteria and out-of-scope work.
- `docs/architecture/overview.md` — routes, server boundaries, data model and tradeoffs.
- `docs/architecture/db.md` — schema/entities, constraints and migrations.
- `docs/themes/inventory.md` — catalog inventory and status.
- `TASKS.md` — phases, checklist, blockers, acceptance evidence and next step.
- `README.md` — setup, environment, database, dev/test/build and theme onboarding.

Execution sequence:
- Phase 0: authorized audit, technology decisions, product scope, design/motion spec; wait for owner approval of the plan before implementation.
- Phase 1: scaffold SvelteKit, PostgreSQL, migrations, fixtures, common domain contracts and theme registry; verify development build and database.
- Phase 2: implement Art Sunda as the first reference theme with authorized visual assets and motion, initially using fixtures.
- Phase 3: connect first theme to the real invitation domain, public routes, RSVP/wishes and theme switching. Verify persistence and security.
- Phase 4: dashboard, auth, media, guest management, preview and publish.
- Phase 5: visual regression, accessibility, performance, security, deployment packaging. Obtain owner sign-off on first theme.
- Phase 6: add additional approved themes one at a time through the existing engine. Do not replicate backend logic.

Hermes delegation (when supported and approved by owner):
- Coordinator owns architecture, decisions, integration, review and reporting.
- Analyst audits theme/catalog and writes specs; no production writes.
- Frontend/theme engineer implements authorized theme UI; animation engineer implements motion, avoiding overlapping files or coordinating branches.
- Backend engineer handles models/migrations, business services and auth.
- QA engineer independently tests, reports discrepancies and verifies fixes.
- Assign clear, non-overlapping paths, inputs, acceptance criteria, and branch/commit scope. Review and merge changes deliberately. Never run concurrent conflicting migrations. Do not delegate unrestricted credentials or production data.

Git and completion:
- Keep commits small and descriptive when working in a repo. Do not commit review captures containing personal data or unapproved assets. Never force-push or discard unrelated changes.
- Maintain TASKS and documentation as work evolves. If blocked, specify exact missing input, observed error, attempted safe fixes, options and what remains undone.
- At each phase report: completed work, changed files, commands/test results, preview instructions, known defects, fidelity differences and next step. Do not claim a test passed if it did not run.
- Do not push/deploy without approval. Stop before launching the next major phase when a review gate is required.

Definition of done: stable code, valid TypeScript, passed applicable tests/build, approved design and asset scope, verified browser preview, reviewed schema/migrations, documented setup and known deviations. A theme is not finished merely because it looks similar in one screenshot.
