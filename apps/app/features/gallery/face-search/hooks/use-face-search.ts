"use client"

import type { Schemas } from "@workspace/api-client"
import { useMutation } from "@tanstack/react-query"

import { searchFacesBySelfie } from "../lib/face-search-api"

export function useFaceSearch(eventId: string) {
  return useMutation<Schemas["FaceSearchResultDto"], Error, { file: File }>({
    mutationFn: ({ file }) => searchFacesBySelfie(eventId, file),
  })
}
