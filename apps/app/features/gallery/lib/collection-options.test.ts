import type { Schemas } from "@workspace/api-client"
import { describe, expect, it } from "vitest"

import {
  ALL_COLLECTIONS,
  NO_COLLECTION,
  buildCollectionOptions,
} from "./collection-options"

function collection(
  overrides: Partial<Schemas["GalleryCollectionDto"]> = {}
): Schemas["GalleryCollectionDto"] {
  return {
    createdAt: "2026-01-01T00:00:00Z",
    eventId: "event-1",
    id: "collection-1",
    isPublic: true,
    itemCount: 12,
    name: "Race day",
    slug: "race-day",
    sortOrder: 0,
    updatedAt: "2026-01-01T00:00:00Z",
    ...overrides,
  }
}

describe("buildCollectionOptions", () => {
  it("puts the sentinels first and keeps the collection total", () => {
    const options = buildCollectionOptions([collection()], {
      includeAll: true,
      includeNone: true,
    })

    expect(options.map((option) => option.value)).toEqual([
      ALL_COLLECTIONS,
      NO_COLLECTION,
      "collection-1",
    ])
    expect(options[2]).toMatchObject({
      label: "Race day",
      itemCount: 12,
      isPublic: true,
      kind: "collection",
    })
  })

  it("omits the sentinels by default", () => {
    const options = buildCollectionOptions([collection()])

    expect(options).toHaveLength(1)
    expect(options[0]?.kind).toBe("collection")
  })

  it("treats an empty description as absent", () => {
    const options = buildCollectionOptions([collection({ description: "" })])

    expect(options[0]?.description).toBeUndefined()
  })

  it("returns an empty list when collections are unavailable", () => {
    expect(buildCollectionOptions(undefined)).toEqual([])
  })

  it("does not attach a total to the sentinels", () => {
    const options = buildCollectionOptions(undefined, {
      includeAll: true,
      includeNone: true,
    })

    expect(options).toHaveLength(2)
    expect(options[0]).toMatchObject({ value: ALL_COLLECTIONS, kind: "all" })
    expect(options[1]).toMatchObject({ value: NO_COLLECTION, kind: "none" })
    expect(options[0]?.itemCount).toBeUndefined()
    expect(options[1]?.itemCount).toBeUndefined()
  })
})
