"use client"

import * as React from "react"
import { toast } from "sonner"

import { useEngineRef } from "../engine/engine-context"
import {
  AUTOSAVE_DELAY_MS,
  THUMBNAIL_MIN_INTERVAL_MS,
} from "../lib/constants"
import { getTemplateRepository, TemplateStorageError } from "../repository"
import { useEditorStoreApi } from "../store/editor-store-context"

const MAX_SAVE_ATTEMPTS = 5
const MAX_RETRY_DELAY_MS = 30_000

/**
 * Saves the template shortly after every committed change. Saves are serialised; edits that arrive
 * while a save is in flight are queued for the next pass instead of being dropped. Transient
 * failures retry with backoff, while permission/validation failures stop until the next edit.
 */
export function useAutosave({ eventId }: { eventId: string }) {
  const store = useEditorStoreApi()
  const engineRef = useEngineRef()
  const { repository, kind } = getTemplateRepository()
  const lastThumbnailRef = React.useRef(0)
  const reportedErrorRef = React.useRef(false)

  React.useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null
    let stopped = false
    let inFlight = false
    let rerun = false
    let attempt = 0

    function schedule(delay = AUTOSAVE_DELAY_MS): void {
      if (timer) clearTimeout(timer)
      timer = setTimeout(() => {
        timer = null
        void drain()
      }, delay)
    }

    function handleError(error: unknown): void {
      const message =
        error instanceof Error
          ? error.message
          : "Could not save the template."

      if (error instanceof TemplateStorageError && !error.retryable) {
        stopped = true
        store.getState().markSaveError(message)
        toast.error("Could not save the template", { description: message })
        return
      }

      attempt += 1
      if (attempt > MAX_SAVE_ATTEMPTS) {
        store.getState().markSaveError(message)
        toast.error("Could not save the template", { description: message })
        return
      }

      store.getState().markOffline()
      schedule(Math.min(1000 * 2 ** (attempt - 1), MAX_RETRY_DELAY_MS))
      if (!reportedErrorRef.current) {
        reportedErrorRef.current = true
        toast.error("Saving paused", {
          description: "We will retry when the connection recovers.",
        })
      }
    }

    async function drain(options: { keepalive?: boolean } = {}): Promise<void> {
      if (stopped) return
      if (inFlight) {
        rerun = true
        return
      }

      const state = store.getState()
      if (state.revision === state.savedRevision) return

      inFlight = true
      const revision = state.revision
      const currentDocument = state.document
      store.getState().markSaving()

      try {
        const now = Date.now()
        let thumbnail: string | null | undefined
        if (now - lastThumbnailRef.current > THUMBNAIL_MIN_INTERVAL_MS) {
          lastThumbnailRef.current = now
          thumbnail = engineRef.current?.captureThumbnail() ?? null
        }
        const saved = await repository.save(
          eventId,
          currentDocument,
          thumbnail,
          { keepalive: options.keepalive }
        )
        attempt = 0
        reportedErrorRef.current = false
        store.getState().markSaved(revision, saved.summary.updatedAt)
      } catch (error) {
        handleError(error)
      } finally {
        inFlight = false
        const latest = store.getState()
        if (rerun) {
          rerun = false
          if (!stopped) schedule(0)
        } else if (
          !stopped &&
          latest.revision !== latest.savedRevision &&
          latest.saveState !== "offline" &&
          latest.saveState !== "error"
        ) {
          schedule()
        }
      }
    }

    const unsubscribe = store.subscribe((state, previous) => {
      if (state.revision === previous.revision) return
      if (state.revision === state.savedRevision) return
      if (stopped) return
      schedule()
    })

    function flush(): void {
      if (timer) {
        clearTimeout(timer)
        timer = null
      }
      void drain({ keepalive: true })
    }

    function onPageHide(): void {
      flush()
    }

    function onVisibilityChange(): void {
      if (document.visibilityState === "hidden") flush()
    }

    function onOnline(): void {
      if (stopped) return
      attempt = 0
      reportedErrorRef.current = false
      schedule(0)
    }

    function onOffline(): void {
      store.getState().markOffline()
    }

    window.addEventListener("pagehide", onPageHide)
    document.addEventListener("visibilitychange", onVisibilityChange)
    window.addEventListener("online", onOnline)
    window.addEventListener("offline", onOffline)

    return () => {
      unsubscribe()
      window.removeEventListener("pagehide", onPageHide)
      document.removeEventListener("visibilitychange", onVisibilityChange)
      window.removeEventListener("online", onOnline)
      window.removeEventListener("offline", onOffline)
      if (timer) clearTimeout(timer)
      void drain()
    }
  }, [engineRef, eventId, repository, store])

  return { persistent: kind !== "memory" }
}
