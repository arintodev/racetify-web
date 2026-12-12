"use client"

import { FolderInput, Trash2 } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

import { formatNumber } from "@/lib/format"

type GallerySelectionBarProps = {
  selectedCount: number
  shownSelectedCount: number
  shownCount: number
  onMove: () => void
  onDelete: () => void
  onSelectAll: () => void
  onDeselectAll: () => void
  onClear: () => void
  onDone: () => void
}

export function GallerySelectionBar({
  selectedCount,
  shownSelectedCount,
  shownCount,
  onMove,
  onDelete,
  onSelectAll,
  onDeselectAll,
  onClear,
  onDone,
}: GallerySelectionBarProps) {
  const allShownSelected = shownCount > 0 && shownSelectedCount === shownCount

  return (
    <div
      role="region"
      aria-label="Photo selection"
      className="flex flex-wrap items-center gap-2 rounded-xl border bg-muted/30 px-3 py-2"
    >
      <span className="text-sm font-medium" aria-live="polite">
        {formatNumber(selectedCount)} selected
      </span>

      <div className="ml-auto flex flex-wrap items-center gap-2">
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={allShownSelected ? onDeselectAll : onSelectAll}
          disabled={shownCount === 0}
        >
          {allShownSelected ? "Deselect all" : "Select all"}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={onClear}
          disabled={selectedCount === 0}
        >
          Clear
        </Button>
        <Button
          type="button"
          size="sm"
          onClick={onMove}
          disabled={selectedCount === 0}
        >
          <FolderInput aria-hidden="true" />
          Move to collection…
        </Button>
        <Button
          type="button"
          size="sm"
          variant="destructive"
          onClick={onDelete}
          disabled={selectedCount === 0}
        >
          <Trash2 aria-hidden="true" />
          Delete…
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={onDone}>
          Done
        </Button>
      </div>
    </div>
  )
}
