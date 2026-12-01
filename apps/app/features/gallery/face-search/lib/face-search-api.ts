import { ApiError, type Schemas } from "@workspace/api-client"

import { getBrowserApi } from "@/lib/api/browser"

export const FACE_SEARCH_MAX_BYTES = 10 * 1024 * 1024
export const FACE_SEARCH_ACCEPT = "image/jpeg,image/png,image/webp"

const MIME_BY_EXTENSION: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
}

function extensionOf(name: string): string {
  const dot = name.lastIndexOf(".")
  return dot === -1 ? "" : name.slice(dot + 1).toLowerCase()
}

/** Browsers sometimes report an empty type or `image/jpg`; mirror the upload fallback. */
export function normalizeImageMime(file: File): string | null {
  const type = file.type.toLowerCase()
  if (type === "image/jpg" || type === "image/pjpeg") return "image/jpeg"
  if (type === "image/jpeg" || type === "image/png" || type === "image/webp") {
    return type
  }
  if (type === "") return MIME_BY_EXTENSION[extensionOf(file.name)] ?? null
  return null
}

export function validateSelfie(file: File): string | null {
  if (file.size === 0) return "This file is empty."
  if (file.size > FACE_SEARCH_MAX_BYTES) {
    return "Choose an image under 10 MB."
  }
  if (!normalizeImageMime(file)) {
    return "Use a JPEG, PNG, or WebP image."
  }
  return null
}

/**
 * Synchronous organizer face search. Returns the matched gallery items directly; unlike the public
 * flow there is no job to poll.
 */
export function searchFacesBySelfie(
  eventId: string,
  file: File
): Promise<Schemas["FaceSearchResultDto"]> {
  const body = new FormData()
  body.set("image", file)

  return getBrowserApi().request<Schemas["FaceSearchResultDto"]>(
    `/v1/events/${eventId}/gallery/face-searches/selfie`,
    { method: "POST", body }
  )
}

/** Maps organizer face-search failures to organizer-facing copy. */
export function faceSearchErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    switch (error.code) {
      case "face_search_no_face":
        return "No face was found. Use a clear, front-facing selfie."
      case "face_search_multiple_faces":
        return "Use a photo with exactly one face."
      case "unsupported_media_type":
        return "Use a JPEG, PNG, or WebP image."
      case "face_search_invalid_image":
      case "face_search_invalid_embedding":
        return "That image couldn't be processed. Try another photo."
      case "face_search_image_too_large":
        return "The image is larger than 10 MB."
      case "face_search_unavailable":
        return "Face search is unavailable for this event. Check that face indexing is enabled."
      case "insufficient_scope":
        return "You don't have permission to search faces for this event."
      case "event_not_found":
        return "This event could not be found."
      default:
        return (
          error.detail ??
          error.issues[0]?.message ??
          "Face search could not be completed. Try again."
        )
    }
  }

  if (error instanceof TypeError) {
    return "Check your connection and try again."
  }

  return "Face search could not be completed. Try again."
}
