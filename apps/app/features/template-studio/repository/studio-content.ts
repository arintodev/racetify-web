import { blobToDataUrl } from "../lib/data-url"
import { MAX_STUDIO_CONTENT_BYTES } from "../lib/constants"
import type {
  CanvasSpec,
  TemplateDocument,
  TemplateObject,
  TemplateScope,
} from "../model/template-document"

import { TemplateStorageError } from "./template-repository"

/**
 * Server wire format for a studio document. Unlike the editor document, assets and fonts carry
 * object-storage references instead of base64 `dataUrl` values.
 */
export type StudioAssetRef = {
  id: string
  kind: "image"
  name: string
  mimeType: "image/png" | "image/jpeg" | "image/webp"
  widthPx: number
  heightPx: number
  bytes: number
  createdAt: string
}

export type StudioFontRef = {
  id: string
  kind: "font"
  family: string
  fileName: string
  format: "woff2" | "woff" | "ttf" | "otf"
  weight: number
  style: "normal" | "italic"
  bytes: number
  createdAt: string
}

export type StudioContentWire = {
  schemaVersion: 1
  canvas: CanvasSpec
  objects: TemplateObject[]
  exampleData: Record<string, string>
  assets: StudioAssetRef[]
  fonts: StudioFontRef[]
}

export type StudioTemplateRow = {
  id: string
  name: string
  scope: TemplateScope
  eventId: string
  content: StudioContentWire
  createdAt: string
  updatedAt: string
}

export function dehydrateDocument(document: TemplateDocument): StudioContentWire {
  return {
    schemaVersion: 1,
    canvas: document.canvas,
    objects: document.objects,
    exampleData: document.exampleData as Record<string, string>,
    assets: document.assets.map((asset) => ({
      id: asset.id,
      kind: asset.kind,
      name: asset.name,
      mimeType: asset.mimeType,
      widthPx: asset.widthPx,
      heightPx: asset.heightPx,
      bytes: asset.bytes,
      createdAt: asset.createdAt,
    })),
    fonts: document.fonts.map((font) => ({
      id: font.id,
      kind: font.kind,
      family: font.family,
      fileName: font.fileName,
      format: font.format,
      weight: font.weight,
      style: font.style,
      bytes: font.bytes,
      createdAt: font.createdAt,
    })),
  }
}

export function serializeStudioContent(document: TemplateDocument): string {
  const content = JSON.stringify(dehydrateDocument(document))
  if (new TextEncoder().encode(content).length > MAX_STUDIO_CONTENT_BYTES) {
    throw new TemplateStorageError(
      "The template is larger than 2 MB and cannot be saved."
    )
  }
  return content
}

export function parseStudioContent(content: string): StudioContentWire {
  let parsed: unknown
  try {
    parsed = JSON.parse(content)
  } catch {
    throw new TemplateStorageError("The template content is not valid JSON.")
  }
  if (!isStudioContentWire(parsed)) {
    throw new TemplateStorageError(
      "The template content does not use a supported studio schema."
    )
  }
  return parsed
}

export async function hydrateDocument(
  row: StudioTemplateRow,
  assetUrls: Map<string, string>,
  fetchBlob: (url: string) => Promise<Blob>
): Promise<TemplateDocument> {
  const assets = await Promise.all(
    row.content.assets.map(async (asset) => {
      const url = assetUrls.get(asset.id)
      if (!url) {
        throw new TemplateStorageError(
          "A template image is missing from the server."
        )
      }
      const dataUrl = await blobToDataUrl(await fetchBlob(url))
      return { ...asset, dataUrl }
    })
  )
  const fonts = await Promise.all(
    row.content.fonts.map(async (font) => {
      const url = assetUrls.get(font.id)
      if (!url) {
        throw new TemplateStorageError(
          "A template font is missing from the server."
        )
      }
      const dataUrl = await blobToDataUrl(await fetchBlob(url))
      return { ...font, dataUrl }
    })
  )

  return {
    schemaVersion: 1,
    id: row.id,
    name: row.name,
    scope: row.scope,
    eventId: row.eventId,
    canvas: row.content.canvas,
    objects: row.content.objects,
    exampleData: row.content.exampleData as TemplateDocument["exampleData"],
    assets,
    fonts,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

function isStudioContentWire(value: unknown): value is StudioContentWire {
  if (typeof value !== "object" || value === null) return false
  const candidate = value as Record<string, unknown>
  return (
    candidate.schemaVersion === 1 &&
    typeof candidate.canvas === "object" &&
    candidate.canvas !== null &&
    Array.isArray(candidate.objects) &&
    Array.isArray(candidate.assets) &&
    Array.isArray(candidate.fonts) &&
    typeof candidate.exampleData === "object" &&
    candidate.exampleData !== null
  )
}
