# Organizer Gallery — Infinite Scroll + Capture Date Filter (as built)

- **Date:** 2026-12-12
- **Scope:** `apps/app` organizer event gallery only. No API, contract, or public-gallery changes;
  the list endpoint already accepted `capturedFrom` / `capturedTo`.
- **Surface:** `app/(organizer)/events/[eventId]/gallery/page.tsx`

## 1. Infinite scroll

- The gallery list moved from `useQuery` plus a manual cursor-history stack to TanStack Query's
  `useInfiniteQuery`. Pages are flattened into the grid, so the lightbox, selection, move, delete,
  and face-search paths keep working against one growing list.
- A new `InfiniteScrollSentinel` (`apps/app/components/infinite-scroll-sentinel.tsx`) watches the end
  of the grid with `IntersectionObserver` (`rootMargin: 800px`) and calls `fetchNextPage()`. The
  observer is re-created after each completed fetch, so pages keep loading until the list ends or
  the viewport is full.
- The sentinel shows a spinner row while a page loads and a "Try again" action when a next-page
  fetch fails. Auto-loading stays off after an error so retries are explicit. A "Load more photos"
  button remains as a fallback for browsers without `IntersectionObserver` and for keyboard users.
- The Previous/Next footer and its `Page N` label were removed. The filter summary now reads
  "N photos shown" (loaded count), and the selection bar's page-scoped actions were renamed to
  "Select all" / "Deselect all" over the photos currently shown.
- Changing any filter still resets selection and leaves face-search mode; React Query resets the
  infinite list because the filter values are part of the query key.

## 2. Capture date-time filter

- A new `DateTimeRangePicker` in `@workspace/ui/components/date-time-range-picker.tsx` is a shadcn
  composition of `Popover` + range-mode `Calendar` + two native time `Input`s + `Button`. The
  calendar picks the days; **From time** / **To time** refine each end to the minute, defaulting to
  00:00 and 23:59. It shows "From …", "… – …", or the placeholder, and offers an in-popover
  **Clear** action.
- Internally the picker keeps local `YYYY-MM-DDTHH:mm` strings. The gallery filter bar converts
  them with `localDateTimeToIso` in `apps/app/lib/format.ts` and sends `capturedFrom` /
  `capturedTo` as ISO timestamps. The upper bound includes the whole final minute, so "to 14:30"
  matches photos captured through 14:30:59.999.
- Both ends are optional, so the API's one-sided ranges are reachable (a from time alone is
  disabled until a from date exists, and likewise for the to end). The filter is part of the query
  key, the reset-filters action, and the `hasFilters` empty-state copy.
- Filename, bib, and the date-time range are drafts: they are sent only when the search icon
  button (or Enter in either text field) is used, so typing no longer fires a request per
  keystroke. Each text field has an X clear control; clearing a field also drops its applied
  filter. The collection and bib/face presence selects still apply immediately.
- The filter reads "Capture date & time" and filters on `capturedAt` (EXIF time, falling back to
  upload time), matching the API's documented `capturedFrom` / `capturedTo` parameters.
- Thumbnail captions show the original filename instead of the first detected bib.

## 3. Back to top

- A floating `BackToTopButton` (`apps/app/components/back-to-top-button.tsx`) appears in the bottom
  corner once the page has scrolled past 600 px and returns to the top with smooth scrolling. It
  scrolls instantly when the user prefers reduced motion, and uses a shadcn `Button` with an
  `aria-label` instead of an unlabeled icon.

## 4. Files

Added:

- `packages/ui/src/components/date-time-range-picker.tsx`
- `apps/app/components/infinite-scroll-sentinel.tsx`
- `apps/app/components/back-to-top-button.tsx`

Modified:

- `apps/app/app/(organizer)/events/[eventId]/gallery/page.tsx`
- `apps/app/features/gallery/items/components/gallery-tile.tsx`
- `apps/app/features/gallery/items/components/gallery-selection-bar.tsx`
- `apps/app/lib/format.ts`

## 5. Verification

- `pnpm --filter app typecheck` — passes.
- `pnpm --filter @workspace/ui typecheck` — passes.
- `pnpm --filter app lint` and `pnpm --filter @workspace/ui lint` — pass.
- Prettier check on changed files — passes.
- Not performed: live round-trip against a running API. Manual check should scroll the grid to
  confirm pages append without duplicates, confirm a failed next page shows "Try again" without
  retrying on its own, type a filename and press the search icon to confirm requests only fire on
  submit, use both X controls, and pick a day range with both times to confirm the list narrows to
  the expected minute.

## 6. Follow-ups / deferred

- Public gallery capture-date filtering needs a backend change; the public list query currently
  accepts only `collection`, `bib`, `cursor`, and `limit`.
- Gallery filters (including the new date-time range) remain component state rather than URL params.
