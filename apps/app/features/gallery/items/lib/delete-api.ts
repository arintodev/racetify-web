import { ApiError } from "@workspace/api-client"

import { getBrowserApi } from "@/lib/api/browser"

import type { BulkDeleteProgress, BulkDeleteResult } from "./types"

/** How many per-item deletes run at once. The API only exposes a single-item delete. */
export const DELETE_CONCURRENCY = 4

/** Deleting an item soft-deletes it, marks its storage object for deletion, and is idempotent. */
export function deleteGalleryItem(
  eventId: string,
  itemId: string
): Promise<void> {
  return getBrowserApi().request<void>(
    `/v1/events/${eventId}/gallery/items/${itemId}`,
    { method: "DELETE" }
  )
}

/**
 * Deletes a selection over the per-item endpoint with a small worker pool.
 *
 * A single failure does not stop the rest of the selection: failed ids are reported back so the
 * caller can keep them selected for a retry. A 404 counts as deleted because deletes are
 * idempotent.
 */
export async function bulkDeleteGalleryItems(
  eventId: string,
  itemIds: string[],
  options: {
    onProgress?: (progress: BulkDeleteProgress) => void
  } = {}
): Promise<BulkDeleteResult> {
  const ids = [...new Set(itemIds)]
  const deletedIds: string[] = []
  const failedIds: string[] = []
  let nextIndex = 0
  let completed = 0

  options.onProgress?.({ completed, total: ids.length })

  async function worker() {
    while (nextIndex < ids.length) {
      const itemId = ids[nextIndex]
      nextIndex += 1
      if (!itemId) return

      try {
        await deleteGalleryItem(eventId, itemId)
        deletedIds.push(itemId)
      } catch (error) {
        if (error instanceof ApiError && error.isNotFound) {
          deletedIds.push(itemId)
        } else {
          failedIds.push(itemId)
        }
      }

      completed += 1
      options.onProgress?.({ completed, total: ids.length })
    }
  }

  const workerCount = Math.min(DELETE_CONCURRENCY, ids.length)
  await Promise.all(Array.from({ length: workerCount }, worker))

  return { deletedIds, failedIds }
}
