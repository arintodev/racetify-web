import { ApiError } from "@workspace/api-client"

export function deleteErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 403) {
      return "You no longer have permission to delete photos."
    }
    if (error.status === 404) {
      return "The event no longer exists."
    }
    return (
      error.detail ??
      error.issues[0]?.message ??
      "The photos could not be deleted."
    )
  }

  if (error instanceof TypeError) {
    return "Check your connection and try again."
  }

  return "The photos could not be deleted. Try again."
}
