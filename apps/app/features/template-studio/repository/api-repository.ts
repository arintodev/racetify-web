import {
  ApiError,
  uploadToPresignedUrl,
  type ApiClient,
  type Schemas,
} from "@workspace/api-client"

import { getBrowserApi } from "@/lib/api/browser"

import { dataUrlToBlob } from "../lib/data-url"
import {
  DEFAULT_TEMPLATE_FILE_NAME,
  KEEPALIVE_CONTENT_BYTES,
} from "../lib/constants"
import { createId } from "../lib/id"
import type { CanvasUnit } from "../model/canvas-presets"
import type {
  FontAsset,
  ImageAsset,
  TemplateDocument,
  TemplateScope,
} from "../model/template-document"

import {
  parseStudioContent,
  serializeStudioContent,
  hydrateDocument,
  type StudioContentWire,
} from "./studio-content"
import {
  TemplateStorageError,
  type DraftSummary,
  type SaveOptions,
  type TemplateDraft,
  type TemplateRepository,
} from "./template-repository"

export type ApiTemplateRepositoryDeps = {
  request: ApiClient["request"]
  upload: typeof uploadToPresignedUrl
  fetchBlob: (url: string) => Promise<Blob>
}

type SummaryLike = {
  id: string
  eventId: string
  name: string
  scope: string
  width: number
  height: number
  unit: string
  dpi: number
  objectCount: number
  updatedAt: string
  thumbnailUrl?: string | null
}

type Asset = ImageAsset | FontAsset

const THUMBNAIL_FILE_NAME = `${DEFAULT_TEMPLATE_FILE_NAME}-thumbnail.webp`

export function createApiTemplateRepository(
  deps: ApiTemplateRepositoryDeps
): TemplateRepository {
  const { request, upload, fetchBlob } = deps
  // `${eventId}:${templateId}` -> asset IDs already uploaded to the server.
  const uploadedAssets = new Map<string, Set<string>>()

  function key(eventId: string, templateId: string): string {
    return `${eventId}:${templateId}`
  }

  function rememberAssets(
    eventId: string,
    templateId: string,
    content: StudioContentWire
  ): void {
    uploadedAssets.set(
      key(eventId, templateId),
      new Set([
        ...content.assets.map((asset) => asset.id),
        ...content.fonts.map((font) => font.id),
      ])
    )
  }

  async function uploadAsset(
    eventId: string,
    templateId: string,
    asset: Asset
  ): Promise<void> {
    const blob = dataUrlToBlob(asset.dataUrl)
    const isFont = asset.kind === "font"
    const mimeType = isFont ? fontMime(asset.format) : asset.mimeType
    const created = await request<Schemas["TemplateAssetUploadDto"]>(
      `/v1/events/${eventId}/generator-templates/${templateId}/assets`,
      {
        method: "POST",
        body: {
          kind: isFont ? "font" : "image",
          assetId: asset.id,
          fileName: isFont ? asset.fileName : asset.name,
          mimeType,
          size: blob.size,
          widthPx: isFont ? undefined : asset.widthPx,
          heightPx: isFont ? undefined : asset.heightPx,
          fontFamily: isFont ? asset.family : undefined,
          fontWeight: isFont ? asset.weight : undefined,
          fontStyle: isFont ? asset.style : undefined,
          fontFormat: isFont ? asset.format : undefined,
        } satisfies Schemas["CreateTemplateAssetRequest"],
      }
    )

    await upload({
      upload: {
        uploadUrl: created.uploadUrl,
        method: created.method,
        headers: created.headers,
        expiresAt: created.expiresAt,
      },
      body: blob,
    })

    await request<Schemas["TemplateAssetDto"]>(
      `/v1/events/${eventId}/generator-templates/${templateId}/assets/${asset.id}/complete`,
      { method: "POST" }
    )
  }

  async function uploadMissingAssets(
    eventId: string,
    templateId: string,
    document: TemplateDocument
  ): Promise<void> {
    const known = uploadedAssets.get(key(eventId, templateId)) ?? new Set()
    for (const asset of [...document.assets, ...document.fonts]) {
      if (known.has(asset.id)) continue
      await uploadAsset(eventId, templateId, asset)
      known.add(asset.id)
    }
    uploadedAssets.set(key(eventId, templateId), known)
  }

  async function uploadThumbnail(
    eventId: string,
    templateId: string,
    dataUrl: string
  ): Promise<void> {
    let blob: Blob
    try {
      blob = dataUrlToBlob(dataUrl)
    } catch {
      return
    }
    // Server-side thumbnails are WebP-only; older Fabric renditions may fall back to PNG.
    if (blob.type !== "image/webp") return

    const created = await request<Schemas["TemplateThumbnailUploadDto"]>(
      `/v1/events/${eventId}/generator-templates/${templateId}/thumbnail`,
      {
        method: "POST",
        body: {
          fileName: THUMBNAIL_FILE_NAME,
          mimeType: "image/webp",
          size: blob.size,
        } satisfies Schemas["CreateTemplateThumbnailRequest"],
      }
    )
    await upload({
      upload: {
        uploadUrl: created.uploadUrl,
        method: created.method,
        headers: created.headers,
        expiresAt: created.expiresAt,
      },
      body: blob,
    })
    await request(
      `/v1/events/${eventId}/generator-templates/${templateId}/thumbnail/complete`,
      { method: "POST" }
    )
  }

  async function removeThumbnail(
    eventId: string,
    templateId: string
  ): Promise<void> {
    await request(
      `/v1/events/${eventId}/generator-templates/${templateId}/thumbnail`,
      { method: "DELETE" }
    )
  }

  async function create(
    eventId: string,
    document: TemplateDocument
  ): Promise<TemplateDraft> {
    const content = serializeStudioContent(document)
    const wire = JSON.parse(content) as StudioContentWire
    const hasAssets = wire.assets.length > 0 || wire.fonts.length > 0

    if (!hasAssets) {
      const created = await request<Schemas["GeneratorTemplateDto"]>(
        `/v1/events/${eventId}/generator-templates`,
        {
          method: "POST",
          body: createBody(document, content),
        }
      )
      rememberAssets(eventId, created.id, wire)
      return draftFrom(document, created)
    }

    // A skeleton keeps the canvas while assets upload; it is removed if the full save fails.
    const skeleton = JSON.stringify({
      ...wire,
      objects: [],
      assets: [],
      fonts: [],
    })
    const created = await request<Schemas["GeneratorTemplateDto"]>(
      `/v1/events/${eventId}/generator-templates`,
      {
        method: "POST",
        body: createBody(document, skeleton),
      }
    )

    try {
      for (const asset of [...document.assets, ...document.fonts]) {
        await uploadAsset(eventId, created.id, asset)
      }
      const saved = await request<Schemas["GeneratorTemplateDto"]>(
        `/v1/events/${eventId}/generator-templates/${created.id}`,
        {
          method: "PATCH",
          body: {
            name: document.name,
            content,
            width: document.canvas.widthMm,
            height: document.canvas.heightMm,
            unit: document.canvas.unit,
          } satisfies Schemas["UpdateTemplateRequest"],
        }
      )
      rememberAssets(eventId, created.id, wire)
      return draftFrom(document, saved)
    } catch (error) {
      await request(
        `/v1/events/${eventId}/generator-templates/${created.id}`,
        { method: "DELETE" }
      ).catch(() => undefined)
      throw toStorageError(error)
    }
  }

  async function list(eventId: string): Promise<DraftSummary[]> {
    try {
      const rows = await request<
        Schemas["GeneratorTemplateSummaryDto"][]
      >(`/v1/events/${eventId}/generator-templates/summaries`, {
        query: { format: "studio" },
      })
      return rows.map(summaryFrom)
    } catch (error) {
      throw toStorageError(error)
    }
  }

  async function getDraft(
    eventId: string,
    templateId: string
  ): Promise<TemplateDraft | null> {
    try {
      const dto = await request<Schemas["GeneratorTemplateDto"]>(
        `/v1/events/${eventId}/generator-templates/${templateId}`
      )
      if (dto.format !== "studio") {
        throw new TemplateStorageError(
          "This template is not a Template Studio template."
        )
      }
      const content = parseStudioContent(dto.content)
      const assetUrls = new Map(
        (dto.assets ?? []).map((asset) => [asset.id, asset.downloadUrl])
      )
      const document = await hydrateDocument(
        {
          id: dto.id,
          name: dto.name,
          scope: dto.scope as TemplateScope,
          eventId: dto.eventId,
          content,
          createdAt: dto.createdAt,
          updatedAt: dto.updatedAt,
        },
        assetUrls,
        fetchBlob
      )
      rememberAssets(eventId, dto.id, content)
      return { summary: summaryFrom(dto), document }
    } catch (error) {
      if (error instanceof ApiError && error.isNotFound) return null
      throw toStorageError(error)
    }
  }

  async function save(
    eventId: string,
    document: TemplateDocument,
    thumbnailDataUrl?: string | null,
    options?: SaveOptions
  ): Promise<TemplateDraft> {
    try {
      const content = serializeStudioContent(document)
      const wire = JSON.parse(content) as StudioContentWire
      await uploadMissingAssets(eventId, document.id, document)

      const previous = uploadedAssets.get(key(eventId, document.id)) ?? new Set()
      const saved = await request<Schemas["GeneratorTemplateDto"]>(
        `/v1/events/${eventId}/generator-templates/${document.id}`,
        {
          method: "PATCH",
          keepalive:
            Boolean(options?.keepalive) &&
            content.length < KEEPALIVE_CONTENT_BYTES,
          body: {
            name: document.name,
            content,
            width: document.canvas.widthMm,
            height: document.canvas.heightMm,
            unit: document.canvas.unit,
          } satisfies Schemas["UpdateTemplateRequest"],
        }
      )
      const current = new Set([
        ...wire.assets.map((asset) => asset.id),
        ...wire.fonts.map((font) => font.id),
      ])
      rememberAssets(eventId, saved.id, wire)
      for (const assetId of previous) {
        if (current.has(assetId)) continue
        await request(
          `/v1/events/${eventId}/generator-templates/${saved.id}/assets/${assetId}`,
          { method: "DELETE" }
        ).catch(() => undefined)
      }

      if (thumbnailDataUrl === null) {
        await removeThumbnail(eventId, saved.id).catch(() => undefined)
      } else if (typeof thumbnailDataUrl === "string") {
        await uploadThumbnail(eventId, saved.id, thumbnailDataUrl).catch(
          () => undefined
        )
      }

      return draftFrom(document, saved)
    } catch (error) {
      throw toStorageError(error)
    }
  }

  async function remove(
    eventId: string,
    templateId: string
  ): Promise<void> {
    try {
      await request(
        `/v1/events/${eventId}/generator-templates/${templateId}`,
        { method: "DELETE" }
      )
      uploadedAssets.delete(key(eventId, templateId))
    } catch (error) {
      throw toStorageError(error)
    }
  }

  async function duplicate(
    eventId: string,
    templateId: string
  ): Promise<TemplateDraft> {
    const source = await getDraft(eventId, templateId)
    if (!source) {
      throw new TemplateStorageError("The template could not be found.")
    }
    const now = new Date().toISOString()
    const copy: TemplateDocument = {
      ...structuredClone(source.document),
      id: createId(),
      name: `${source.document.name} copy`.slice(0, 120),
      createdAt: now,
      updatedAt: now,
    }
    return create(eventId, copy)
  }

  return { list, get: getDraft, create, save, delete: remove, duplicate }
}

function createBody(
  document: TemplateDocument,
  content: string
): Schemas["CreateTemplateRequest"] {
  return {
    name: document.name,
    scope: document.scope,
    format: "studio",
    content,
    width: document.canvas.widthMm,
    height: document.canvas.heightMm,
    unit: document.canvas.unit,
  }
}

function draftFrom(
  document: TemplateDocument,
  dto: Schemas["GeneratorTemplateDto"]
): TemplateDraft {
  const updated: TemplateDocument = {
    ...document,
    id: dto.id,
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
  }
  return { summary: summaryFrom(dto), document: updated }
}

function summaryFrom(dto: SummaryLike): DraftSummary {
  return {
    id: dto.id,
    eventId: dto.eventId,
    name: dto.name,
    scope: dto.scope as TemplateScope,
    widthMm: dto.width,
    heightMm: dto.height,
    unit: dto.unit as CanvasUnit,
    dpi: dto.dpi,
    objectCount: dto.objectCount,
    updatedAt: dto.updatedAt,
    thumbnailUrl: dto.thumbnailUrl ?? null,
  }
}

function fontMime(format: FontAsset["format"]): string {
  switch (format) {
    case "woff2":
      return "font/woff2"
    case "woff":
      return "font/woff"
    case "ttf":
      return "font/ttf"
    case "otf":
      return "font/otf"
  }
}

function toStorageError(error: unknown): TemplateStorageError {
  if (error instanceof TemplateStorageError) return error
  if (error instanceof ApiError) {
    if (error.code === "template_in_use") {
      return new TemplateStorageError(
        "This template has generated documents and cannot be deleted.",
        { status: error.status, code: error.code }
      )
    }
    return new TemplateStorageError(
      error.issues[0]?.message ??
        error.detail ??
        error.title ??
        "The template request failed.",
      {
        status: error.status,
        code: error.code,
        retryable: error.status === 429 || error.status >= 500,
      }
    )
  }
  return new TemplateStorageError(
    error instanceof Error ? error.message : "The template request failed.",
    { retryable: true }
  )
}

export const apiTemplateRepository = createApiTemplateRepository({
  request: ((path, options) =>
    getBrowserApi().request(path, options)) as ApiClient["request"],
  upload: uploadToPresignedUrl,
  fetchBlob: async (url) => {
    const response = await fetch(url)
    if (!response.ok) {
      throw new Error("Could not download a template asset.")
    }
    return response.blob()
  },
})
