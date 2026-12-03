"use client"

import * as React from "react"

import { Button } from "@workspace/ui/components/button"

/**
 * Tracks the opaque cursor history that the API does not expose a "previous" cursor for.
 * Push the current cursor before moving forward, and pop it to go back.
 */
export function useCursorPagination() {
  const [cursor, setCursor] = React.useState<string | undefined>(undefined)
  const [history, setHistory] = React.useState<Array<string | undefined>>([])

  const page = history.length + 1
  const canGoPrevious = history.length > 0
  const previousCursor = history[history.length - 1]

  const next = React.useCallback(
    (nextCursor: string | null | undefined) => {
      if (!nextCursor) return
      setHistory((current) => [...current, cursor])
      setCursor(nextCursor)
    },
    [cursor]
  )

  const previous = React.useCallback(() => {
    if (history.length === 0) return
    setHistory((current) => current.slice(0, -1))
    setCursor(previousCursor)
  }, [history.length, previousCursor])

  const reset = React.useCallback(() => {
    setHistory([])
    setCursor(undefined)
  }, [])

  return { cursor, page, canGoPrevious, next, previous, reset }
}

export function CursorPagination({
  page,
  hasMore,
  canGoPrevious,
  onPrevious,
  onNext,
}: {
  page: number
  hasMore: boolean
  canGoPrevious: boolean
  onPrevious: () => void
  onNext: () => void
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-muted-foreground">Page {page}</p>
      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={onPrevious}
          disabled={!canGoPrevious}
        >
          Previous
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={onNext}
          disabled={!hasMore}
        >
          Next
        </Button>
      </div>
    </div>
  )
}
