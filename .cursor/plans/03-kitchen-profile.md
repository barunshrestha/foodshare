# 03 Kitchen profile and license upload — implementation plan

Story: [GitHub #3](https://github.com/barunshrestha/foodshare/issues/3)
Status: plan only. Wait for approval before writing application code or running migrations.

Depends on: **01 Foundation**, **02 Data model**.
Issue 04 will consume the publish gate from this story.

Locked product rules override older free-sharing copy in `.cursor/skills/`. FoodShare is a Baltimore paid cook-to-order marketplace. Kitchen brand is public. Legal identity, exact address, and the license file stay private.

## Goal

Build the signed-in kitchen profile and the public kitchen page:

- Brand name
- Avatar
- Baltimore neighborhood
- Private license upload
- Public badge text exactly `License uploaded`

Also expose the rule that a kitchen without a license upload cannot publish a paid broadcast.

## Non-goals

- 1-hour broadcast form (issue 04)
- Discovery, listing detail, checkout
- License review, government registry lookup, or any approved/verified workflow
- DoorDash payout onboarding
- Free listings
- Neighborhood boundary polygons
- Public map pins or coordinate jitter

## Current repo state

- Story 2 is merged to `origin/main` as `5cee3b0` via [PR #15](https://github.com/barunshrestha/foodshare/pull/15).
- Local `main` was last seen at `f695763`, one commit behind `origin/main`. Pull `origin/main` before branching.
- Story branches so far: `task/01-foundation`, then `2-02-data-model`. Use `3-03-kitchen-profile` for this story.
- `/kitchen` and `/kitchens/[brandSlug]` are still Foundation shells. They do not read the Kitchen table.
- Issue #3 is open, unlabeled, unassigned, with no comments, parent, or sub-issues. The dependency on stories 01 and 02 is in the issue body.

## How this builds on story 2

Story 2 already stored the records this UI needs. Do not redesign the schema unless a missing column blocks the story.

| Story 3 need | Story 2 field |
| --- | --- |
| One kitchen per signed-in user | `Kitchen.userId` unique |
| Public brand | `brandName`, unique `brandSlug` |
| Public avatar | `avatarStorageKey` |
| Public neighborhood | `neighborhoodPublic` free text |
| Private legal identity | `legalName`, `email`, `phone` |
| Private exact address | `streetLine1`, `streetLine2`, `city`, `state`, `postalCode` |
| Private point | `latitude`, `longitude`, PostGIS `location` |
| Inspection | `inspectionStatus`: `unknown` or `not_required` |
| License file | `LicenseUpload.storageKey`, `fileName`, `contentType`, `uploadedAt` |
| Public badge | derived: at least one `LicenseUpload` row means `License uploaded` |
| Publish gate | `assertPublishReady` already throws if `licenseUploadCount < 1` |
| Public DTO | `toPublicKitchen` already returns brand, slug, avatar key, neighborhood, badge |

Reuse:

- `src/lib/identity.ts` private-field checks and `slugifyBrandName`
- `src/lib/domain/public-kitchen.ts`
- `src/lib/domain/publish.ts`
- `src/lib/baltimore-address.ts`
- `src/lib/auth/get-session.ts`

No new Prisma models are required. No PostGIS query is required in this story. Exact coordinates stay unused on public pages.

## Product rules

- Public: brand name, avatar, neighborhood, `License uploaded`
- Private: legal name, contact, exact street address, license file
- Licenses are upload only. No review.
- Never display `Approved`, `Verified`, `License approved`, or `Inspected` as a FoodShare verification claim
- Inspection stays `unknown` until local confirmation. Show `Inspection: not required` only after that confirmation. License upload is still required either way.
- Unlicensed kitchens cannot publish paid broadcasts
- No free-food path
- Do not claim DoorDash payouts exist
- Neighborhood is free text. Do not invent a neighborhood list.

## Storage

Issue 3 asks for a private license file. `.env.example` currently says object storage belongs to later tasks, and no S3 credentials exist yet.

Default for this story:

- Store avatar and license bytes on local private disk under `.data/uploads/`, which is gitignored
- Persist only the storage key in Postgres
- Serve avatars through an app route that returns the image bytes
- Serve license files only to the owning signed-in kitchen
- Never put a license file on a public URL

If `S3_BUCKET`, `S3_REGION`, `S3_ACCESS_KEY_ID`, and `S3_SECRET_ACCESS_KEY` are later present, the same storage-key interface can write to a private bucket. Do not block this story on S3 access.

Accepted license types: PDF, JPEG, PNG. Max size: 10 MB.
Accepted avatar types: JPEG, PNG, WebP. Max size: 5 MB.

## Routes and UI

### `/kitchen` signed-in kitchen

Replace the placeholder with a profile form.

Public fields:

- Brand name, required
- Avatar upload
- Baltimore neighborhood, free text

Private fields, visible only to the signed-in kitchen:

- Legal name, email, phone
- Baltimore street address via the existing address validator
- License upload
- Inspection status text: `Inspection: unknown` by default

Show the public badge preview as `License uploaded` after a successful upload.

States:

- Signed out: keep the current sign-in prompt
- Loading: skeleton or “Loading kitchen profile”
- Empty: no kitchen row yet, blank form
- Error: field errors and upload errors
- Success: “Kitchen profile saved” and, after upload, `License uploaded`

If the kitchen has no license, show that publishing a paid broadcast is blocked until a license is uploaded. Do not build the broadcast form.

### `/kitchens/[brandSlug]` public page

Load the kitchen by slug from Postgres. Render only:

- Brand name
- Avatar
- Neighborhood
- `License uploaded` when a license row exists

Do not render legal name, email, phone, street address, ZIP, coordinates, license file name, or storage key.

If the slug is missing, show an empty/not-found state.

## Server actions and reads

Add `src/app/kitchen/actions.ts` with server actions:

- `saveKitchenProfile(formData)`
- `uploadKitchenAvatar(formData)`
- `uploadKitchenLicense(formData)`

Each action:

1. Requires a signed-in session
2. Validates input
3. Writes only that user’s kitchen
4. Revalidates `/kitchen` and `/kitchens/[brandSlug]`

Add `src/lib/kitchen/`:

- `getKitchenForUser(userId)` private record
- `getPublicKitchenBySlug(brandSlug)` public DTO through `toPublicKitchen`
- `kitchenCanPublishPaidBroadcast(kitchenId)` true only when a license upload exists
- `saveKitchenProfile` persistence helper
- storage helpers for write/read by key

Slug rules:

- Derive from brand name with `slugifyBrandName`
- Reject an empty slug
- If the slug is taken by another kitchen, append a short suffix rather than exposing another kitchen’s identity

On first save, create the Kitchen row for the session user. Later saves update that same row. Copy the session email into private `Kitchen.email` if the kitchen email is empty.

Address save uses `validateBaltimoreAddress`. Invalid or non-Baltimore addresses are rejected. The public page still shows neighborhood, not the street.

Avatar and license uploads create or replace the stored object and save the storage key. A new license upload inserts a `LicenseUpload` row. The badge is derived from row existence, not from a stored approved flag.

## Schema and API changes

Expected schema change: none.

Add a migration only if implementation finds a missing column. Do not add `approved`, `verified`, or a public license URL.

Optional later column, not required now: `inspectionConfirmedAt`. Until local confirmation exists, leave `inspectionStatus` as `unknown`.

API surface is server actions plus two file routes:

- `GET /api/kitchen/avatar/[brandSlug]` returns the public avatar bytes
- `GET /api/kitchen/license` returns the signed-in kitchen’s own license file

The public kitchen page must not link to the license route.

## Files to create or change after approval

Create:

- `src/app/kitchen/actions.ts`
- `src/app/kitchen/KitchenProfileForm.tsx`
- `src/app/kitchen/page.module.css` if the page needs its own layout
- `src/app/api/kitchen/avatar/[brandSlug]/route.ts`
- `src/app/api/kitchen/license/route.ts`
- `src/lib/kitchen/profile.ts`
- `src/lib/kitchen/storage.ts`
- `src/lib/kitchen/publish-gate.ts`
- matching tests under `src/lib/kitchen/`

Change:

- `src/app/kitchen/page.tsx`
- `src/app/kitchens/[brandSlug]/page.tsx`
- `src/components/KitchenBrand.tsx` to show avatar, neighborhood, and badge
- `src/lib/auth/session.ts` and `get-session.ts` so the shell can show the saved brand
- `.gitignore` to ignore `.data/`
- `.env.example` with blank optional S3 placeholders only if the S3 adapter is added
- `README.md` kitchen-profile and local upload notes
- `package.json` test script if kitchen tests live outside the current globs

Do not change checkout, discovery, or broadcast pages.

## Tests

Unit tests:

- Public kitchen DTO includes brand, avatar key, neighborhood, and `License uploaded`
- Public DTO omits legal name, email, phone, street, ZIP, coordinates, and license storage key
- Badge text is exactly `License uploaded`
- No helper or copy returns `Approved` or `Verified`
- `kitchenCanPublishPaidBroadcast` is false with zero license rows and true after one upload
- Brand slug is generated from the brand name
- Baltimore address validation still rejects non-Baltimore addresses
- Upload rejects empty files, oversized files, and disallowed types

Page and action checks:

- Signed-out `/kitchen` asks the user to sign in
- Saving a profile creates one kitchen for that user
- Public `/kitchens/[brandSlug]` shows the badge after upload and hides private fields
- License download without the owning session is rejected

Commands after implementation:

```bash
git checkout main
git pull origin main
git checkout -b 3-03-kitchen-profile
docker compose up -d
npx prisma migrate deploy
npm test
npm run lint
npm run build
```

Browser verification after implementation:

- Sign in, open `/kitchen`, save brand, avatar, and neighborhood
- Upload a license and confirm the badge reads `License uploaded`
- Open `/kitchens/[brandSlug]` and confirm private fields and the license file are absent
- Confirm loading, empty, error, and success states
- Confirm a kitchen with no license sees the publish block

## Verification checklist from the issue

- Kitchen can set brand name, avatar, and Baltimore neighborhood
- Kitchen can upload a license
- After upload, the public badge reads `License uploaded`
- UI and API never say the license is approved or verified
- Public kitchen pages hide legal identity, exact address, and the license file
- A kitchen without a license upload cannot publish a paid broadcast
- No free-food path is introduced
- Loading, error, and success states exist for the profile and upload

## Open choices and defaults

- Start from updated `main`, not the stale local checkout
- Branch name: `3-03-kitchen-profile`
- No schema migration unless a required column is missing
- Local private disk storage until S3 credentials exist
- Persist private legal identity and Baltimore street address on `/kitchen`, but never on the public page
- Inspection stays `unknown` in this story unless a local confirmation control is explicitly requested
- Issue 04 owns the broadcast form and will call the publish gate from this story
