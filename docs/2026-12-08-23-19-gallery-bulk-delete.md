# Gallery — Bulk Delete

- **Date:** 2026-12-08
- **Status:** Implemented
- **Scope:** Organizer gallery (`/events/{eventId}/gallery`)
- **Related:** [Gallery — Move Items to a Collection](./2026-11-14-22-04-gallery-move-to-collection.md) ·
  [Gallery & Media API Contract](./2026-11-10-19-17-api-contract-gallery-media.md)

## Why

Organizers could only remove photos one at a time from a tile's overflow menu. A selection already
supports moving up to 1,000 photos in one action, so it should support deleting the same selection
without clicking through each tile.

## API

The contract has no bulk-delete endpoint; it exposes an idempotent per-item delete:

```
DELETE /v1/events/{eventId}/gallery/items/{itemId}
Permission: event:gallery:manage
```

- Soft-deletes the metadata, marks the storage object for deletion, and enqueues Qdrant point
  deletion through the outbox.
- Idempotent: deleting an already-deleted item is not an error.

`bulkDeleteGalleryItems` therefore fans out over the per-item endpoint with a worker pool
(`DELETE_CONCURRENCY = 4`) instead of one request. A 404 counts as deleted. Individual failures do
not abort the batch: they are returned in `failedIds` so the caller can keep them selected for a
retry.

Because there is no atomic bulk request, a batch can partially succeed. The UI reports the split
(`Deleted 8 of 10 photos`) rather than claiming an all-or-nothing result.

## Frontend

### Selection bar

A destructive **Delete…** button sits next to **Move to collection…** and is disabled when nothing
is selected. The selection is already capped at 1,000, so the existing cap applies.

### Confirmation dialog

`DeleteGalleryItemsDialog` replaces the flow for the bulk action (the tile overflow menu keeps its
single-photo dialog):

- Names the count and warns when any selected item is `published` (it will also disappear from the
  public gallery).
- Shows live progress (`Deleting 12 of 100…`) with a progress bar while the worker pool runs.
- Dismissal (Cancel, Escape, backdrop) is blocked while deleting.
- `Keep photos` cancels the action; the confirm button is destructive and disabled while running.
- If every delete fails, the dialog stays open with an inline error. On a partial failure it closes,
  toasts the split, and leaves the failed photos selected.

### Page state after a delete

Deleted ids are removed from the selection, the open lightbox, and any face-search results
(`matchCount` is reduced by the loaded matches that were actually deleted). Selection mode exits
when the selection becomes empty. Failed ids stay selected so the organizer can retry.

Query invalidation reuses `invalidateGalleryItemQueries` (lists, collections, item detail, event
overview).

## Files

```
apps/app/features/gallery/items/
  components/gallery-selection-bar.tsx          Delete action
  components/delete-gallery-items-dialog.tsx    confirmation + progress
  hooks/use-delete-gallery-items.ts             mutation + progress state
  lib/delete-api.ts                             per-item delete + worker pool
  lib/delete-errors.ts                          API error mapping
  lib/types.ts                                  bulk delete result types
  index.ts                                      exports
apps/app/app/(organizer)/events/[eventId]/gallery/page.tsx
```

## Verification

- `pnpm --filter app typecheck`
- `pnpm --filter app lint`
- Manual when the API is running: select across cursor pages and delete; delete while a lightbox or
  face search is open; partial failure (offline mid-batch) keeps failed photos selected; permission
  denied; keyboard-only and narrow-screen passes.
