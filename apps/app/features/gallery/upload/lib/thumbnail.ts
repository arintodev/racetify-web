const THUMBNAIL_SIZE = 96
const THUMBNAIL_QUALITY = 0.72

/**
 * Small data-URL thumbnails keyed by upload client id. They survive the queue releasing the
 * original file/prepared body on completion, so finished rows keep their preview.
 */
const thumbnails = new Map<string, string>()

export function cachedThumbnail(clientId: string): string | null {
  return thumbnails.get(clientId) ?? null
}

async function renderThumbnail(source: Blob): Promise<string | null> {
  try {
    const bitmap = await createImageBitmap(source)
    const size = THUMBNAIL_SIZE
    const canvas = document.createElement("canvas")
    canvas.width = size
    canvas.height = size
    const context = canvas.getContext("2d")
    if (!context) {
      bitmap.close()
      return null
    }

    // Cover-crop into the square so the preview is not distorted.
    const scale = Math.max(size / bitmap.width, size / bitmap.height)
    const width = bitmap.width * scale
    const height = bitmap.height * scale
    context.drawImage(
      bitmap,
      (size - width) / 2,
      (size - height) / 2,
      width,
      height
    )
    bitmap.close()
    return canvas.toDataURL("image/jpeg", THUMBNAIL_QUALITY)
  } catch {
    return null
  }
}

/** Returns the cached thumbnail, rendering and caching one if this item has no preview yet. */
export async function thumbnailFor(
  clientId: string,
  source: Blob
): Promise<string | null> {
  const cached = thumbnails.get(clientId)
  if (cached) return cached

  const thumbnail = await renderThumbnail(source)
  if (thumbnail) thumbnails.set(clientId, thumbnail)
  return thumbnail
}
