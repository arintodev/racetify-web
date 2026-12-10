"use client"

import type { Schemas } from "@workspace/api-client"
import { Folder, Globe, Images, Lock } from "lucide-react"
import * as React from "react"

import { Button } from "@workspace/ui/components/button"
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
  ComboboxValue,
} from "@workspace/ui/components/combobox"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
} from "@workspace/ui/components/item"
import { cn } from "cn"

import {
  buildCollectionOptions,
  type CollectionOption,
} from "@/features/gallery/lib/collection-options"
import { formatNumber } from "@/lib/format"

export {
  ALL_COLLECTIONS,
  NO_COLLECTION,
  buildCollectionOptions,
  type CollectionOption,
} from "@/features/gallery/lib/collection-options"

type CollectionComboboxProps = {
  collections: Schemas["GalleryCollectionDto"][] | undefined
  value: string | null
  onChange: (value: string) => void
  includeAll?: boolean
  includeNone?: boolean
  showDescription?: boolean
  showCount?: boolean
  placeholder?: string
  searchPlaceholder?: string
  ariaLabel?: string
  className?: string
  disabled?: boolean
  id?: string
}

/**
 * Collection picker with a custom, two-line item: name, public/private state, and the total
 * photos in the collection. The trigger mirrors the selected collection and its total.
 */
export function CollectionCombobox({
  collections,
  value,
  onChange,
  includeAll = false,
  includeNone = false,
  showDescription = true,
  showCount = true,
  placeholder = "Select a collection",
  searchPlaceholder = "Search collections…",
  ariaLabel = "Collection",
  className,
  disabled = false,
  id,
}: CollectionComboboxProps) {
  const options = React.useMemo(
    () => buildCollectionOptions(collections, { includeAll, includeNone }),
    [collections, includeAll, includeNone]
  )
  const selected = value
    ? (options.find((option) => option.value === value) ?? null)
    : null

  return (
    <Combobox
      items={options}
      value={selected}
      onValueChange={(option) => {
        if (option) onChange(option.value)
      }}
      itemToStringLabel={(option) => option.label}
      itemToStringValue={(option) => option.value}
      isItemEqualToValue={(left, right) => left.value === right.value}
      disabled={disabled}
    >
      <ComboboxTrigger
        id={id}
        render={
          <Button
            type="button"
            variant="outline"
            className={cn("justify-between font-normal", className)}
          />
        }
        aria-label={ariaLabel}
      >
        <ComboboxValue
          placeholder={
            <span className="text-muted-foreground">{placeholder}</span>
          }
        >
          {(option: CollectionOption | null) =>
            option ? (
              <CollectionSummary option={option} showCount={showCount} />
            ) : (
              <span className="text-muted-foreground">{placeholder}</span>
            )
          }
        </ComboboxValue>
      </ComboboxTrigger>

      <ComboboxContent
        align="start"
        sideOffset={4}
        className="w-(--anchor-width) min-w-(--anchor-width)"
        style={{ minWidth: "var(--anchor-width)" }}
      >
        <ComboboxInput
          placeholder={searchPlaceholder}
          aria-label={searchPlaceholder}
          showTrigger={false}
        />
        <ComboboxEmpty>No collections found.</ComboboxEmpty>
        <ComboboxList>
          {(option: CollectionOption) => (
            <ComboboxItem key={option.value} value={option} className="py-1.5">
              <CollectionRow
                option={option}
                showDescription={showDescription}
                showCount={showCount}
              />
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}

function CollectionSummary({
  option,
  showCount,
}: {
  option: CollectionOption
  showCount: boolean
}) {
  return (
    <span className="flex min-w-0 flex-1 items-center gap-2 text-left">
      <CollectionIcon option={option} />
      <span
        className="block min-w-0 flex-1 truncate font-medium"
        title={option.label}
      >
        {option.label}
      </span>
      {showCount && option.itemCount !== undefined ? (
        <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
          {formatNumber(option.itemCount)} photos
        </span>
      ) : null}
    </span>
  )
}

function CollectionRow({
  option,
  showDescription,
  showCount,
}: {
  option: CollectionOption
  showDescription: boolean
  showCount: boolean
}) {
  return (
    <Item size="xs" className="w-full flex-nowrap p-0">
      <ItemMedia variant="icon">
        <CollectionIcon option={option} />
      </ItemMedia>
      <ItemContent className="min-w-0">
        <div className="flex min-w-0 items-start gap-2">
          <span className="min-w-0 flex-1 text-sm leading-snug font-medium wrap-break-word whitespace-normal">
            {option.label}
          </span>
          {option.kind === "collection" ? (
            <span className="sr-only">
              {option.isPublic ? "Public collection" : "Private collection"}
            </span>
          ) : null}
        </div>
        {showDescription && option.description ? (
          <ItemDescription className="line-clamp-none wrap-break-word">
            {option.description}
          </ItemDescription>
        ) : null}
      </ItemContent>
      {showCount && option.itemCount !== undefined ? (
        <ItemActions className="shrink-0">
          <span className="text-xs text-muted-foreground tabular-nums">
            {formatNumber(option.itemCount)} photos
          </span>
        </ItemActions>
      ) : null}
    </Item>
  )
}

function CollectionIcon({ option }: { option: CollectionOption }) {
  const className = "mt-0.5 size-4 shrink-0 text-muted-foreground"

  if (option.kind === "all") {
    return <Images className={className} aria-hidden="true" />
  }
  if (option.kind === "none") {
    return <Folder className={className} aria-hidden="true" />
  }
  return option.isPublic ? (
    <Globe className={className} aria-hidden="true" />
  ) : (
    <Lock className={className} aria-hidden="true" />
  )
}
