export {
  TemplateStorageError,
  summarizeDraft,
  toDraft,
  type DraftRecord,
  type DraftSummary,
  type SaveOptions,
  type TemplateDraft,
  type TemplateRepository,
} from "./template-repository"
export { apiTemplateRepository } from "./api-repository"
export { indexedDbTemplateRepository } from "./indexeddb-repository"
export { inMemoryTemplateRepository } from "./in-memory-repository"

import { apiTemplateRepository } from "./api-repository"
import { indexedDbTemplateRepository } from "./indexeddb-repository"
import { inMemoryTemplateRepository } from "./in-memory-repository"
import type { TemplateRepository } from "./template-repository"

export type RepositoryKind = "api" | "indexeddb" | "memory"

let active: { repository: TemplateRepository; kind: RepositoryKind } | null =
  null

/**
 * Studio templates are saved to the API by default. The local repositories remain available behind
 * `NEXT_PUBLIC_TEMPLATE_STUDIO_LOCAL=1` for development and for exporting drafts created before
 * server persistence existed; they are never used as a silent fallback.
 */
export function getTemplateRepository(): {
  repository: TemplateRepository
  kind: RepositoryKind
} {
  if (active) return active

  if (process.env.NEXT_PUBLIC_TEMPLATE_STUDIO_LOCAL === "1") {
    const kind: RepositoryKind =
      typeof indexedDB === "undefined" ? "memory" : "indexeddb"
    active = {
      repository:
        kind === "indexeddb"
          ? indexedDbTemplateRepository
          : inMemoryTemplateRepository,
      kind,
    }
  } else {
    active = { repository: apiTemplateRepository, kind: "api" }
  }
  return active
}
