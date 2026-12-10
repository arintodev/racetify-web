export type MoveDestination =
  | { kind: "collection"; collectionId: string; collectionName: string }
  | { kind: "none" }

/** The small snapshot the move dialog needs; full summary DTOs stay in the page. */
export type MoveItemRef = {
  id: string
  name: string
  currentCollectionId: string | null
  status: string
}

export type BulkMoveResult = {
  destination: MoveDestination
  updatedIds: string[]
  missingIds: string[]
}

export type BulkDeleteProgress = {
  completed: number
  total: number
}

export type BulkDeleteResult = {
  /** Ids that are gone from this event: deleted now, or already deleted. */
  deletedIds: string[]
  /** Ids whose delete request failed; they are still in the gallery. */
  failedIds: string[]
}
