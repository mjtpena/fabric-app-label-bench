# Label Bench

Build compliant community-kitchen food labels from verified ingredient specs (expanding compound ingredients over 2% and bolding all 14 major allergens) while tracing cross-contact carry-over across shared kitchen stations so free-from claims are earned.

![Screenshot](apps/label-bench/docs/screenshot.png)


## This repository

```text
apps/label-bench/   the app: React + Vite frontend, Rayfin data model (rayfin/), tests, demo walkthrough
shared/         shared package (@x10/shared): data store, sign-in runtime, UI kit, charts
tools/          deploy, seed, SQL and secrets-check scripts
```

Quick start (no Fabric tenant needed, runs in demo mode with sample data):

```bash
npm install
npm run dev
```

## The problem & standard

Community kitchens selling baked goods at fairs must list ingredients in descending weight order, expand compound ingredients above 2% (EU Regulation 1169/2011), declare quantitative ingredient percentages (QUID) for named ingredients, and bold all 14 major allergens. Precautionary "May contain" lines and free-from claims (like `nut-free`) fail when cross-contact on shared benches or dry-only stations is guessed rather than traced.

## What it looks like

- **Centrepiece (Thread Map):** A top-down architectural plan of the bake kitchen on a stone worktop with stainless-steel stations shaped by kind (mixer, bench, oven, rack, packing). Each product's daily route is a coloured thread pinned through its stations; flour-dust clouds mark carry-over, and a margin paper tag shows the live label summary.
- **Lenses (`1`–`5`):** Allergen, Carry-over, Claims, Approval, Station load.
- **Tools:** Thread map, Label press, Pantry spec, Sign-off desk, Contact matrix, About.
- **Fallbacks:** Accessible List view (`Map` / `List`), `?nowebgl` (pure SVG natively), and reduced-motion support.

## Prerequisites

- Microsoft Fabric Apps workload on a workspace with capacity and Edit permission.
- Node 20+.

## Run locally

```bash
# From repo root
npm install
cd apps/label-bench
npm run dev          # Demo mode (seed + persona switcher) on port 5264
npm run dev:fabric   # Connected to Microsoft Fabric
```

## Deploy

```bash
cd apps/label-bench
npx rayfin up --workspace-id <workspace-id>
```

## Seed & admin setup

```bash
cd apps/label-bench
npm run seed:fabric -- --admin-email you@org.com
```

Assign the Food safety lead role by setting `isAdmin = true` on the user's `Person` row.

## How it works

| Entity | Key fields | Row security |
| --- | --- | --- |
| `Ingredient` | `name`, `allergens`, `compound`, `supplierSpec`, `verifiedAt` | Reads open; writes admin-enforced in domain |
| `IngredientPart` | `ingredientId`, `partName`, `allergens`, `pct` | Reads open; writes admin-enforced in domain |
| `Product` | `name`, `ownerSub`, `claims`, `status`, `approvedBy`, `labelText` | Reads open; create/update/delete `claims.sub.eq(item.ownerSub)` |
| `ProductLine` | `productId`, `ownerSub`, `ingredientId`, `grams` | Reads open; create/update/delete `claims.sub.eq(item.ownerSub)` |
| `Station` | `name`, `kind`, `x`, `y`, `cleaning` | Reads open; writes admin-enforced in domain |
| `Run` | `productId`, `ownerSub`, `stationId`, `day`, `seq`, `cleanedAfter` | Reads open; create/update/delete `claims.sub.eq(item.ownerSub)` |

Pure labelling, QUID, carry-over, and claim rules live in `src/domain/labels.ts`. Separation of duties (`approver !== owner`), admin-only verification/approval, and post-edit approval clearing are enforced in `src/domain/store.ts`.

## Known limits

- Admin-only writes on `Ingredient`, `IngredientPart`, `Station`, and `Product` approval (including `approver !== owner`) are enforced in domain functions (`src/domain/store.ts`) because Rayfin's row-policy DSL does not inspect `Person.isAdmin`.
- Print layout uses browser print styling for A6 labels.

## Later

- Barcode / QR batch traceability on printed A6 labels.
- Supplier PDF spec attachment storage.

## Gallery

**Title:** 12 Days of Fabric Apps: Day 4.2 – Label Bench

**Blurb:** Never guess "may contain nuts" at a community fair again. Label Bench is a Fabric App built for AI at Work that traces every baked good as a coloured thread across your kitchen floor plan. Flour-dust clouds reveal cross-contact from uncleaned runs and dry-only stations, blocking unearned free-from claims until a wet-clean clears the path. Generate A6 labels with EU 2% compound expansion, bold allergens, and separation-of-duties sign-off.

**Tags:** `Partner | 12 Days of Fabric Apps`

## License

MIT. See [LICENSE](LICENSE).
