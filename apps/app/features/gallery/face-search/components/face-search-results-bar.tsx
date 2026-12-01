"use client"

import { ScanFace } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

import { formatNumber } from "@/lib/format"

type FaceSearchResultsBarProps = {
  matchCount: number
  onSearchAgain: () => void
  onClear: () => void
}

export function FaceSearchResultsBar({
  matchCount,
  onSearchAgain,
  onClear,
}: FaceSearchResultsBarProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-wrap items-center gap-2 rounded-xl border bg-muted/30 px-3 py-2"
    >
      <ScanFace className="size-4 text-muted-foreground" aria-hidden="true" />
      <span className="text-sm font-medium">
        {matchCount === 1
          ? "1 photo matches this face"
          : `${formatNumber(matchCount)} photos match this face`}
      </span>
      <div className="ml-auto flex flex-wrap items-center gap-2">
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={onSearchAgain}
        >
          Search again
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={onClear}>
          Show all photos
        </Button>
      </div>
    </div>
  )
}
