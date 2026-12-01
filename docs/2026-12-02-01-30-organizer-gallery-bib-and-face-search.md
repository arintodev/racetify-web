# Organizer Gallery — Bib Search + Face Search (as built)

- **Date:** 2026-12-02
- **Scope:** `apps/app` organizer event gallery only. No API, contract, or public-gallery changes; the
  endpoints used here already existed.
- **Surface:** `app/(organizer)/events/[eventId]/gallery/page.tsx`

## 1. Bib search

- A new **Bib number or text** input sits next to the existing filename search. It feeds the gallery
  list's `bib` query parameter, which the API matches against bib text (case-insensitive contains) and
  the parsed bib number.
- The bib term is part of the React Query key and resets cursor pagination/selection like every other
  filter. The reset-filters action clears it.
- Filename search keeps its existing `q` parameter; its placeholder/aria label now reads
  "Search filename" to distinguish the two inputs.

## 2. Face search

- A **Find by face** button opens an organizer face-search dialog. It uploads one selfie to
  `POST /v1/events/{eventId}/gallery/face-searches/selfie` (synchronous; no job polling).
- The selfie is validated (JPEG/PNG/WebP, ≤10 MB) and downscaled client-side to ≤1280 px and ≤2 MB
  before upload, which also strips EXIF/GPS. A consent checkbox is required.
- Matches replace the paginated grid with the same `GalleryTile` grid, so lightbox, selection, move,
  and delete keep working. A results bar shows the match count with **Search again** and **Show all
  photos**; changing any filter or search term also leaves face-search mode.
- Deleting a photo from a face result removes it from the result set.
- Results include unpublished event photos (organizer surface), unlike the public gallery flow.
- Errors are mapped to organizer copy: no face / multiple faces / invalid image / unavailable (e.g.
  face indexing disabled) / insufficient permission / event not found.

## 3. Files

Added under `apps/app/features/gallery/face-search/`:

- `lib/face-search-api.ts` — endpoint call, selfie validation, error mapping
- `lib/selfie-image.ts` — client-side downscale/encode (same behavior as the public app's copy)
- `hooks/use-face-search.ts` — synchronous mutation
- `components/face-search-dialog.tsx` — selfie picker + consent + errors
- `components/face-search-results-bar.tsx` — match count, search again, clear
- `index.ts`

Modified `apps/app/app/(organizer)/events/[eventId]/gallery/page.tsx`.

## 4. Verification

- `pnpm --filter app typecheck` — passes.
- `pnpm --filter app lint` — passes.
- Prettier check on changed files — passes.
- Not performed: live round-trip against a running API/detector/Qdrant; manual check should upload a
  selfie, confirm matches render and pagination is hidden, clear back to the grid, and confirm a bib
  number filters the list.

## 5. Follow-ups / deferred

- Enrolled-subject face search UI (the `/face-searches/enrolled` endpoint remains backend-only).
- Debouncing bib/filename typing (consistent with the current organizer filename search, which
  queries per keystroke).
- Shared client-side selfie preparation between `apps/app` and `apps/web` (currently duplicated; the
  monorepo has no shared browser-utils package).
