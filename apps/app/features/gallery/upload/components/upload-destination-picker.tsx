"use client"

import type { Schemas } from "@workspace/api-client"
import { Folder } from "lucide-react"
import Link from "next/link"

import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@workspace/ui/components/alert"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { Skeleton } from "@workspace/ui/components/skeleton"

import { CollectionCombobox } from "@/features/gallery/components/collection-combobox"

type UploadDestinationPickerProps = {
  eventId: string
  collections: Schemas["GalleryCollectionDto"][] | undefined
  loading: boolean
  failed: boolean
  value: string | null
  onChange: (collectionId: string | null) => void
  onRetry: () => void
}

/**
 * Destination collection; the selected collection is snapshotted by each batch. Uploading is
 * disabled until a collection is chosen.
 */
export function UploadDestinationPicker({
  eventId,
  collections,
  loading,
  failed,
  value,
  onChange,
  onRetry,
}: UploadDestinationPickerProps) {
  const collectionCount = collections?.length ?? 0

  return (
    <Card>
      <CardHeader>
        <CardTitle>Collection</CardTitle>
        <CardDescription>
          Choose a collection before uploading. Changes apply to the next batch;
          photos already uploading keep theirs.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {loading ? (
          <Skeleton className="h-8 w-full rounded-lg" />
        ) : (
          <CollectionCombobox
            collections={collections}
            value={value}
            onChange={onChange}
            placeholder="Select a collection"
            searchPlaceholder="Search collections…"
            ariaLabel="Destination collection"
            className="w-full"
          />
        )}

        {failed ? (
          <Alert>
            <Folder aria-hidden="true" />
            <AlertTitle>Collections couldn&apos;t be loaded</AlertTitle>
            <AlertDescription className="space-y-2">
              <p>Uploading is disabled until collections load.</p>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={onRetry}
              >
                Try again
              </Button>
            </AlertDescription>
          </Alert>
        ) : null}

        {!loading && !failed && collectionCount === 0 ? (
          <p className="text-xs text-muted-foreground">
            No collections yet.{" "}
            <Link
              className="underline underline-offset-4"
              href={`/events/${eventId}/gallery/collections`}
            >
              Create a collection
            </Link>{" "}
            before uploading.
          </p>
        ) : null}
      </CardContent>
    </Card>
  )
}
