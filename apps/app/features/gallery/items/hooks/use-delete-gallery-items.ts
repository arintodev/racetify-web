"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import * as React from "react"

import { bulkDeleteGalleryItems } from "../lib/delete-api"
import { invalidateGalleryItemQueries } from "../lib/invalidate-gallery"
import type { BulkDeleteProgress, BulkDeleteResult } from "../lib/types"

/**
 * Deletes a selection over the per-item endpoint. Progress is exposed so the confirmation dialog
 * can report "12 of 100" while the worker pool runs; failed ids come back in the result rather than
 * rejecting, so a partial delete is not an error state.
 */
export function useDeleteGalleryItems(eventId: string) {
  const queryClient = useQueryClient()
  const [progress, setProgress] = React.useState<BulkDeleteProgress | null>(
    null
  )

  const mutation = useMutation<BulkDeleteResult, Error, string[]>({
    mutationFn: (itemIds) =>
      bulkDeleteGalleryItems(eventId, itemIds, { onProgress: setProgress }),
    onSuccess: (result) => {
      if (result.deletedIds.length > 0) {
        invalidateGalleryItemQueries(queryClient, eventId)
      }
    },
    onSettled: () => setProgress(null),
  })

  const remove = React.useCallback(
    (itemIds: string[]) => mutation.mutateAsync(itemIds),
    [mutation]
  )

  return {
    remove,
    isDeleting: mutation.isPending,
    progress,
    error: mutation.error,
    reset: mutation.reset,
  }
}
