/** Conversion helpers for moving template assets between data URLs and upload blobs. */

export function dataUrlToBlob(dataUrl: string): Blob {
  const separator = dataUrl.indexOf(",")
  if (!dataUrl.startsWith("data:") || separator < 0) {
    throw new Error("The asset is not a valid data URL.")
  }

  const header = dataUrl.slice(5, separator)
  const payload = dataUrl.slice(separator + 1)
  const [mimeType, encoding] = header.split(";")
  if (encoding !== "base64") {
    throw new Error("Only base64 data URLs are supported.")
  }

  const binary = atob(payload)
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index)
  }
  return new Blob([bytes], { type: mimeType || "application/octet-stream" })
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result)
      } else {
        reject(new Error("The asset could not be read."))
      }
    }
    reader.onerror = () => reject(new Error("The asset could not be read."))
    reader.readAsDataURL(blob)
  })
}
