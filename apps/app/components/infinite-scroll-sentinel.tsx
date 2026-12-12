"use client"

import * as React from "react"
import { Loader2 } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

type InfiniteScrollSentinelProps = {
  /** Whether another cursor page exists. */
  hasMore: boolean
  /** A next page is currently being fetched. */
  loading: boolean
  /** The last next-page fetch failed. */
  error?: boolean
  onLoadMore: () => void
  onRetry?: () => void
}

/**
 * Loads the next cursor page when the end of the list scrolls into view.
 *
 * The observer is re-created after every completed fetch, so pages keep loading until the
 * viewport is full or the list is exhausted. A failed fetch disables auto-loading, leaving the
 * explicit "Try again" action in control of retries.
 */
export function InfiniteScrollSentinel({
  hasMore,
  loading,
  error,
  onLoadMore,
  onRetry,
}: InfiniteScrollSentinelProps) {
  const sentinelRef = React.useRef<HTMLDivElement | null>(null)

  React.useEffect(() => {
    if (!hasMore || loading || error) return
    const node = sentinelRef.current
    if (!node || typeof IntersectionObserver === "undefined") return

    let triggered = false
    const observer = new IntersectionObserver(
      (entries) => {
        if (triggered) return
        if (entries.some((entry) => entry.isIntersecting)) {
          triggered = true
          observer.disconnect()
          onLoadMore()
        }
      },
      // Start loading well before the sentinel is visible so scrolling stays smooth.
      { rootMargin: "800px 0px" }
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [error, hasMore, loading, onLoadMore])

  if (error) {
    return (
      <div
        role="status"
        className="flex flex-col items-center gap-2 py-4 text-sm text-muted-foreground"
      >
        <span>Could not load more photos.</span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onRetry ?? onLoadMore}
        >
          Try again
        </Button>
      </div>
    )
  }

  if (!hasMore) return null

  return (
    <div
      ref={sentinelRef}
      aria-live="polite"
      className="flex justify-center py-4"
    >
      {loading ? (
        <span className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          Loading more photos…
        </span>
      ) : (
        // Fallback for browsers without IntersectionObserver, and a reachable control for
        // keyboard users who reach the end before another scroll event fires.
        <Button type="button" variant="outline" size="sm" onClick={onLoadMore}>
          Load more photos
        </Button>
      )}
    </div>
  )
}
