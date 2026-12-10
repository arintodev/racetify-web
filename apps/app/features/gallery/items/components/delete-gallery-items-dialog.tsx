"use client"

import { Loader2, Trash2 } from "lucide-react"
import * as React from "react"
import { toast } from "sonner"

import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@workspace/ui/components/alert"
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@workspace/ui/components/alert-dialog"
import { Button } from "@workspace/ui/components/button"
import { Progress } from "@workspace/ui/components/progress"

import { formatNumber } from "@/lib/format"

import { useDeleteGalleryItems } from "../hooks/use-delete-gallery-items"
import { deleteErrorMessage } from "../lib/delete-errors"
import type { BulkDeleteResult, MoveItemRef } from "../lib/types"

type DeleteGalleryItemsDialogProps = {
  eventId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  items: MoveItemRef[]
  onDeleted: (result: BulkDeleteResult) => void
}

export function DeleteGalleryItemsDialog({
  eventId,
  open,
  onOpenChange,
  items,
  onDeleted,
}: DeleteGalleryItemsDialogProps) {
  const { remove, isDeleting, progress, error, reset } =
    useDeleteGalleryItems(eventId)
  const resetRef = React.useRef(reset)
  resetRef.current = reset

  const [failureMessage, setFailureMessage] = React.useState<string | null>(
    null
  )

  React.useEffect(() => {
    if (!open) return
    setFailureMessage(null)
    resetRef.current()
  }, [open])

  const total = items.length
  const isSingle = total === 1
  const publishedCount = items.filter(
    (item) => item.status === "published"
  ).length
  const percent =
    progress && progress.total > 0
      ? Math.round((progress.completed / progress.total) * 100)
      : 0

  const errorMessage =
    failureMessage ?? (error ? deleteErrorMessage(error) : null)

  function handleOpenChange(next: boolean) {
    if (!next && isDeleting) return
    if (!next) resetRef.current()
    onOpenChange(next)
  }

  async function handleDelete() {
    if (total === 0 || isDeleting) return

    try {
      const result = await remove(items.map((item) => item.id))
      const deleted = result.deletedIds.length
      const failed = result.failedIds.length

      if (deleted === 0) {
        setFailureMessage(
          "None of the selected photos could be deleted. Check your connection and try again."
        )
        return
      }

      onDeleted(result)

      if (failed > 0) {
        toast.warning(
          `Deleted ${formatNumber(deleted)} of ${formatNumber(total)} photos`,
          { description: `${formatNumber(failed)} could not be deleted.` }
        )
      } else {
        toast.success(
          isSingle ? "Photo removed" : `Deleted ${formatNumber(deleted)} photos`
        )
      }
      handleOpenChange(false)
    } catch {
      // Unexpected errors are rendered inside the dialog from the mutation error.
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {isSingle
              ? "Remove this photo?"
              : `Delete ${formatNumber(total)} photos?`}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {isSingle
              ? "This photo and its preview will be removed from the gallery. This cannot be undone."
              : `These photos and their previews will be removed from the gallery. This cannot be undone.`}
          </AlertDialogDescription>
        </AlertDialogHeader>

        {publishedCount > 0 ? (
          <Alert>
            <Trash2 aria-hidden="true" />
            <AlertTitle>Published photos selected</AlertTitle>
            <AlertDescription>
              {publishedCount === 1
                ? "1 of these photos is published and will also disappear from the public gallery."
                : `${formatNumber(publishedCount)} of these photos are published and will also disappear from the public gallery.`}
            </AlertDescription>
          </Alert>
        ) : null}

        {isDeleting && progress ? (
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground" aria-live="polite">
              Deleting {formatNumber(progress.completed)} of{" "}
              {formatNumber(progress.total)}…
            </p>
            <Progress value={percent} aria-label="Delete progress" />
          </div>
        ) : null}

        {errorMessage ? (
          <Alert variant="destructive">
            <AlertTitle>Could not delete photos</AlertTitle>
            <AlertDescription>{errorMessage}</AlertDescription>
          </Alert>
        ) : null}

        <AlertDialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => handleOpenChange(false)}
            disabled={isDeleting}
          >
            Keep photos
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={() => void handleDelete()}
            disabled={isDeleting || total === 0}
          >
            {isDeleting ? (
              <Loader2
                className="animate-spin motion-reduce:animate-none"
                aria-hidden="true"
              />
            ) : (
              <Trash2 aria-hidden="true" />
            )}
            {isDeleting
              ? "Deleting…"
              : isSingle
                ? "Remove photo"
                : `Delete ${formatNumber(total)} photos`}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
