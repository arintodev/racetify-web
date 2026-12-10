import type { Schemas } from "@workspace/api-client"

/** Sentinels that cannot collide with a collection UUID. */
export const ALL_COLLECTIONS = "all"
export const NO_COLLECTION = "none"

export type CollectionOption = {
  value: string
  label: string
  description?: string
  itemCount?: number
  isPublic?: boolean
  kind: "all" | "none" | "collection"
}

type BuildCollectionOptionsInput = {
  includeAll?: boolean
  includeNone?: boolean
}

/**
 * Builds the combobox options from the API collection list. "All photos" and "No collection" are
 * sentinels; only real collections carry an `itemCount` (the total photos in that collection).
 */
export function buildCollectionOptions(
  collections: Schemas["GalleryCollectionDto"][] | undefined,
  { includeAll = false, includeNone = false }: BuildCollectionOptionsInput = {}
): CollectionOption[] {
  const options: CollectionOption[] = []

  if (includeAll) {
    options.push({
      value: ALL_COLLECTIONS,
      label: "All photos",
      kind: "all",
    })
  }

  if (includeNone) {
    options.push({
      value: NO_COLLECTION,
      label: "No collection",
      description: "Uncategorized",
      kind: "none",
    })
  }

  for (const collection of collections ?? []) {
    options.push({
      value: collection.id,
      label: collection.name,
      description: collection.description || undefined,
      itemCount: collection.itemCount,
      isPublic: collection.isPublic,
      kind: "collection",
    })
  }

  return options
}
