"use client"

import { queryKeys, type Schemas } from "@workspace/api-client"
import {
  useInfiniteQuery,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"
import {
  CheckSquare,
  FolderOpen,
  Hash,
  Images,
  ScanFace,
  Search,
  Upload,
  X,
} from "lucide-react"
import Link from "next/link"
import { useParams } from "next/navigation"
import * as React from "react"
import { toast } from "sonner"

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@workspace/ui/components/alert-dialog"
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@workspace/ui/components/alert"
import { Button } from "@workspace/ui/components/button"
import {
  DateTimeRangePicker,
  type DateTimeRangeValue,
} from "@workspace/ui/components/date-time-range-picker"
import { Input } from "@workspace/ui/components/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { Skeleton } from "@workspace/ui/components/skeleton"

import { BackToTopButton } from "@/components/back-to-top-button"
import { EmptyState } from "@/components/empty-state"
import { GalleryLightbox } from "@/components/gallery/gallery-lightbox"
import { InfiniteScrollSentinel } from "@/components/infinite-scroll-sentinel"
import { PageHeader } from "@/components/page-header"
import { CollectionCombobox } from "@/features/gallery/components/collection-combobox"
import {
  DeleteGalleryItemsDialog,
  GallerySelectionBar,
  GalleryTile,
  MAX_MOVE_ITEMS,
  MoveToCollectionDialog,
  deleteGalleryItem,
  invalidateGalleryItemQueries,
  type BulkDeleteResult,
  type BulkMoveResult,
  type MoveItemRef,
} from "@/features/gallery/items"
import {
  FaceSearchDialog,
  FaceSearchResultsBar,
} from "@/features/gallery/face-search"
import { getBrowserApi } from "@/lib/api/browser"
import { RequirePermission } from "@/lib/auth/require-permission"
import { useCan } from "@/lib/auth/session-provider"
import { formatNumber, localDateTimeToIso } from "@/lib/format"

const PAGE_SIZE = 24

const bibPresenceItems = [
  { value: "all", label: "Any bib" },
  { value: "with", label: "Has bib" },
  { value: "without", label: "No bib" },
]

const facePresenceItems = [
  { value: "all", label: "Any faces" },
  { value: "with", label: "Has faces" },
  { value: "without", label: "No faces" },
]

type GalleryItem = Schemas["GalleryItemSummaryDto"]

export default function EventGalleryPage() {
  const params = useParams<{ eventId: string }>()
  const eventId = params.eventId
  const canUpload = useCan("event:gallery:upload")
  const canManage = useCan("event:gallery:manage")
  const queryClient = useQueryClient()

  const [fileNameInput, setFileNameInput] = React.useState("")
  const [bibInput, setBibInput] = React.useState("")
  const [capturedRangeInput, setCapturedRangeInput] = React.useState<
    DateTimeRangeValue | undefined
  >(undefined)
  // Filename, bib, and capture range only apply when the search button (or Enter) is used, so
  // typing does not fire a request per keystroke. The selects below apply immediately.
  const [appliedFilters, setAppliedFilters] = React.useState<{
    fileName: string
    bib: string
    capturedRange: DateTimeRangeValue | undefined
  }>({ fileName: "", bib: "", capturedRange: undefined })
  const [collectionFilter, setCollectionFilter] = React.useState("all")
  const [bibFilter, setBibFilter] = React.useState("all")
  const [faceFilter, setFaceFilter] = React.useState("all")
  const [faceSearchOpen, setFaceSearchOpen] = React.useState(false)
  const [faceMatches, setFaceMatches] = React.useState<
    Schemas["FaceSearchResultDto"] | null
  >(null)
  const [selectedItemId, setSelectedItemId] = React.useState<string | null>(
    null
  )
  const [deleteItemId, setDeleteItemId] = React.useState<string | null>(null)
  const [selectionMode, setSelectionMode] = React.useState(false)
  const [selectedItems, setSelectedItems] = React.useState<
    Map<string, MoveItemRef>
  >(new Map())
  const [moveOpen, setMoveOpen] = React.useState(false)
  const [moveItems, setMoveItems] = React.useState<MoveItemRef[]>([])
  const [deleteSelectionOpen, setDeleteSelectionOpen] = React.useState(false)
  const [deleteSelectionItems, setDeleteSelectionItems] = React.useState<
    MoveItemRef[]
  >([])

  const capturedFrom = appliedFilters.capturedRange?.from
    ? localDateTimeToIso(appliedFilters.capturedRange.from)
    : undefined
  const capturedTo = appliedFilters.capturedRange?.to
    ? localDateTimeToIso(appliedFilters.capturedRange.to, "end")
    : undefined

  React.useEffect(() => {
    setSelectionMode(false)
    setSelectedItems(new Map())
    setFaceMatches(null)
  }, [
    appliedFilters.fileName,
    appliedFilters.bib,
    collectionFilter,
    bibFilter,
    faceFilter,
    capturedFrom,
    capturedTo,
  ])

  const event = useQuery({
    queryKey: queryKeys.event(eventId),
    queryFn: () =>
      getBrowserApi().request<Schemas["EventDto"]>(`/v1/events/${eventId}`),
  })

  const collections = useQuery({
    queryKey: queryKeys.galleryCollections(eventId),
    queryFn: () =>
      getBrowserApi().request<Schemas["GalleryCollectionDto"][]>(
        `/v1/events/${eventId}/gallery/collections`
      ),
  })

  const items = useInfiniteQuery({
    queryKey: queryKeys.galleryItems(eventId, {
      q: appliedFilters.fileName || undefined,
      bib: appliedFilters.bib || undefined,
      collectionId: collectionFilter === "all" ? undefined : collectionFilter,
      hasBib: bibFilter === "all" ? undefined : bibFilter === "with",
      hasFace: faceFilter === "all" ? undefined : faceFilter === "with",
      capturedFrom,
      capturedTo,
    }),
    queryFn: ({ pageParam }) =>
      getBrowserApi().requestEnvelope<GalleryItem[]>(
        `/v1/events/${eventId}/gallery/items`,
        {
          query: {
            q: appliedFilters.fileName || undefined,
            bib: appliedFilters.bib || undefined,
            collectionId:
              collectionFilter === "all" ? undefined : collectionFilter,
            hasBib: bibFilter === "all" ? undefined : bibFilter === "with",
            hasFace: faceFilter === "all" ? undefined : faceFilter === "with",
            capturedFrom,
            capturedTo,
            limit: PAGE_SIZE,
            cursor: pageParam,
          },
        }
      ),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.meta.pagination?.hasMore
        ? (lastPage.meta.pagination.nextCursor ?? undefined)
        : undefined,
  })

  const rows = React.useMemo(
    () => items.data?.pages.flatMap((page) => page.data) ?? [],
    [items.data]
  )

  // Stable so the sentinel's IntersectionObserver is not re-created on every render.
  const loadNextPage = React.useCallback(() => {
    void items.fetchNextPage()
  }, [items.fetchNextPage])

  const displayedRows = faceMatches ? faceMatches.items : rows
  const selectedItem =
    displayedRows.find((item) => item.id === selectedItemId) ?? null
  const deleteItem = displayedRows.find((item) => item.id === deleteItemId)
  const hasFilters =
    Boolean(appliedFilters.fileName) ||
    Boolean(appliedFilters.bib) ||
    collectionFilter !== "all" ||
    bibFilter !== "all" ||
    faceFilter !== "all" ||
    Boolean(capturedFrom || capturedTo)

  function applyFilters(event?: React.FormEvent<HTMLFormElement>) {
    event?.preventDefault()

    const fileName = fileNameInput.trim()
    const bib = bibInput.trim()
    const range = capturedRangeInput
    const sameRange =
      appliedFilters.capturedRange?.from === range?.from &&
      appliedFilters.capturedRange?.to === range?.to

    if (
      fileName === appliedFilters.fileName &&
      bib === appliedFilters.bib &&
      sameRange
    ) {
      void items.refetch()
      return
    }

    setAppliedFilters({ fileName, bib, capturedRange: range })
  }

  function clearFileName() {
    setFileNameInput("")
    setAppliedFilters((current) =>
      current.fileName ? { ...current, fileName: "" } : current
    )
  }

  function clearBib() {
    setBibInput("")
    setAppliedFilters((current) =>
      current.bib ? { ...current, bib: "" } : current
    )
  }

  function resetFilters() {
    setFileNameInput("")
    setBibInput("")
    setCapturedRangeInput(undefined)
    setAppliedFilters({ fileName: "", bib: "", capturedRange: undefined })
    setCollectionFilter("all")
    setBibFilter("all")
    setFaceFilter("all")
  }

  function invalidate() {
    invalidateGalleryItemQueries(queryClient, eventId)
  }

  function toMoveItemRef(item: GalleryItem): MoveItemRef {
    return {
      id: item.id,
      name: item.originalName ?? "Photo",
      currentCollectionId: item.collection?.id ?? null,
      status: item.status,
    }
  }

  function toggleSelected(item: GalleryItem, next: boolean) {
    if (
      next &&
      !selectedItems.has(item.id) &&
      selectedItems.size >= MAX_MOVE_ITEMS
    ) {
      toast.error(`Select up to ${formatNumber(MAX_MOVE_ITEMS)} photos at once`)
      return
    }

    setSelectedItems((current) => {
      const map = new Map(current)
      if (next) map.set(item.id, toMoveItemRef(item))
      else map.delete(item.id)
      return map
    })
  }

  function selectAllShown() {
    const next = new Map(selectedItems)
    let capped = false
    for (const item of displayedRows) {
      if (next.has(item.id)) continue
      if (next.size >= MAX_MOVE_ITEMS) {
        capped = true
        break
      }
      next.set(item.id, toMoveItemRef(item))
    }
    if (capped) {
      toast.error(`Select up to ${formatNumber(MAX_MOVE_ITEMS)} photos at once`)
    }
    setSelectedItems(next)
  }

  function deselectAllShown() {
    const next = new Map(selectedItems)
    for (const item of displayedRows) next.delete(item.id)
    setSelectedItems(next)
  }

  function clearSelection() {
    setSelectedItems(new Map())
  }

  function exitSelectionMode() {
    setSelectionMode(false)
    clearSelection()
  }

  function openMoveForItems(refs: MoveItemRef[]) {
    if (refs.length === 0) return
    setMoveItems(refs)
    setMoveOpen(true)
  }

  function openMoveForItem(item: GalleryItem) {
    openMoveForItems([toMoveItemRef(item)])
  }

  function openMoveForSelected() {
    openMoveForItems([...selectedItems.values()])
  }

  function openDeleteForSelected() {
    if (selectedItems.size === 0) return
    setDeleteSelectionItems([...selectedItems.values()])
    setDeleteSelectionOpen(true)
  }

  function handleDeleted(result: BulkDeleteResult) {
    const deleted = new Set(result.deletedIds)
    if (deleted.size === 0) return

    const remaining = [...selectedItems.keys()].filter((id) => !deleted.has(id))
    setSelectedItems((current) => {
      const map = new Map(current)
      for (const id of deleted) map.delete(id)
      return map
    })
    if (selectionMode && remaining.length === 0) {
      setSelectionMode(false)
    }
    if (selectedItemId && deleted.has(selectedItemId)) {
      setSelectedItemId(null)
    }
    setFaceMatches((current) => {
      if (!current) return current
      const removedMatches = current.items.filter((item) =>
        deleted.has(item.id)
      ).length
      return {
        ...current,
        items: current.items.filter((item) => !deleted.has(item.id)),
        matchCount: Math.max(0, current.matchCount - removedMatches),
      }
    })
  }

  function openMoveFromLightbox(item: GalleryItem) {
    setSelectedItemId(null)
    openMoveForItems([toMoveItemRef(item)])
  }

  function handleMoved(result: BulkMoveResult) {
    const removed = new Set([...result.updatedIds, ...result.missingIds])
    if (removed.size === 0) return

    const remaining = [...selectedItems.keys()].filter((id) => !removed.has(id))
    setSelectedItems((current) => {
      const map = new Map(current)
      for (const id of removed) map.delete(id)
      return map
    })
    if (selectionMode && remaining.length === 0) {
      setSelectionMode(false)
    }
  }

  function toggleSelectionMode() {
    if (selectionMode) exitSelectionMode()
    else setSelectionMode(true)
  }

  async function openOriginal(item: GalleryItem) {
    try {
      const detail = await getBrowserApi().request<Schemas["GalleryItemDto"]>(
        `/v1/events/${eventId}/gallery/items/${item.id}`
      )
      window.open(detail.originalUrl, "_blank", "noopener,noreferrer")
    } catch {
      toast.error("Could not open the original image")
    }
  }

  async function deleteItemConfirmed() {
    if (!deleteItemId) return
    try {
      await deleteGalleryItem(eventId, deleteItemId)
      setSelectedItems((current) => {
        const map = new Map(current)
        map.delete(deleteItemId)
        return map
      })
      setFaceMatches((current) =>
        current
          ? {
              ...current,
              items: current.items.filter((item) => item.id !== deleteItemId),
              matchCount: Math.max(0, current.matchCount - 1),
            }
          : current
      )
      if (selectedItemId === deleteItemId) setSelectedItemId(null)
      toast.success("Photo removed")
      invalidate()
    } catch {
      toast.error("Could not remove the photo")
    } finally {
      setDeleteItemId(null)
    }
  }

  const collectionItems = collections.data ?? []

  return (
    <RequirePermission permission="event:gallery:view">
      <div className="flex flex-col gap-6">
        <PageHeader
          title="Gallery"
          description={`Race photos for ${event.data?.name ?? "this event"}.`}
          actions={
            <>
              {canManage ? (
                <Button
                  variant="outline"
                  nativeButton={false}
                  render={
                    <Link href={`/events/${eventId}/gallery/collections`} />
                  }
                >
                  <FolderOpen />
                  Collections
                </Button>
              ) : null}
              {canUpload ? (
                <Button
                  nativeButton={false}
                  render={<Link href={`/events/${eventId}/gallery/upload`} />}
                >
                  <Upload />
                  Upload photos
                </Button>
              ) : null}
            </>
          }
        />

        {event.isError || items.isError ? (
          <Alert variant="destructive">
            <AlertTitle>Could not load the gallery</AlertTitle>
            <AlertDescription>
              Check your connection and try again.
            </AlertDescription>
          </Alert>
        ) : null}

        <section
          aria-label="Gallery filters"
          className="rounded-xl border bg-card"
        >
          <div className="flex flex-col gap-2 border-b px-3 py-2.5 lg:flex-row lg:items-center">
            <div className="flex flex-1 flex-wrap items-center gap-1.5">
              <CollectionCombobox
                collections={collectionItems}
                value={collectionFilter}
                onChange={setCollectionFilter}
                includeAll
                includeNone
                showDescription={false}
                showCount={false}
                placeholder="All photos"
                searchPlaceholder="Search collections…"
                ariaLabel="Filter by collection"
                className="w-full sm:w-80"
              />
            </div>
            <p className="text-xs whitespace-nowrap text-muted-foreground lg:ml-auto">
              {collectionItems.length}{" "}
              {collectionItems.length === 1 ? "collection" : "collections"}
              {" · "}
              {faceMatches
                ? `${formatNumber(faceMatches.matchCount)} face matches`
                : `${formatNumber(rows.length)} photos shown`}
            </p>
          </div>

          <div className="flex flex-col gap-2 p-3 lg:flex-row lg:items-center">
            <form
              onSubmit={applyFilters}
              className="flex flex-1 flex-wrap items-center gap-2"
            >
              <div className="grid flex-1 gap-2 sm:grid-cols-2 lg:max-w-xl">
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={fileNameInput}
                    onChange={(changeEvent) =>
                      setFileNameInput(changeEvent.target.value)
                    }
                    placeholder="Search filename"
                    className="pr-9 pl-8"
                    aria-label="Search by filename"
                  />
                  {fileNameInput ? (
                    <button
                      type="button"
                      onClick={clearFileName}
                      aria-label="Clear filename search"
                      className="absolute top-1/2 right-1.5 flex size-6 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
                    >
                      <X className="size-3.5" aria-hidden="true" />
                    </button>
                  ) : null}
                </div>
                <div className="relative">
                  <Hash className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={bibInput}
                    onChange={(changeEvent) =>
                      setBibInput(changeEvent.target.value)
                    }
                    placeholder="Bib number or text"
                    className="pr-9 pl-8"
                    aria-label="Search by bib"
                  />
                  {bibInput ? (
                    <button
                      type="button"
                      onClick={clearBib}
                      aria-label="Clear bib search"
                      className="absolute top-1/2 right-1.5 flex size-6 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
                    >
                      <X className="size-3.5" aria-hidden="true" />
                    </button>
                  ) : null}
                </div>
              </div>
              <DateTimeRangePicker
                value={capturedRangeInput}
                onChange={setCapturedRangeInput}
                placeholder="Capture date & time"
                aria-label="Filter by capture date and time"
                className="w-full sm:w-[280px]"
              />
              <Button
                type="submit"
                variant="outline"
                size="icon"
                aria-label="Apply filters"
                title="Apply filters"
              >
                <Search aria-hidden="true" />
              </Button>
            </form>
            <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
              <Select
                items={bibPresenceItems}
                value={bibFilter}
                onValueChange={(value) => {
                  if (typeof value === "string") setBibFilter(value)
                }}
              >
                <SelectTrigger className="w-[140px]" aria-label="Filter by bib">
                  <SelectValue>
                    {(value) =>
                      bibPresenceItems.find((item) => item.value === value)
                        ?.label ?? "Any bib"
                    }
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {bibPresenceItems.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                items={facePresenceItems}
                value={faceFilter}
                onValueChange={(value) => {
                  if (typeof value === "string") setFaceFilter(value)
                }}
              >
                <SelectTrigger
                  className="w-[150px]"
                  aria-label="Filter by face"
                >
                  <SelectValue>
                    {(value) =>
                      facePresenceItems.find((item) => item.value === value)
                        ?.label ?? "Any faces"
                    }
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {facePresenceItems.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className="hidden h-8 w-px bg-border lg:block" />
              <Button
                type="button"
                variant="outline"
                onClick={() => setFaceSearchOpen(true)}
              >
                <ScanFace aria-hidden="true" />
                Find by face
              </Button>
              {canManage && (displayedRows.length > 0 || selectionMode) ? (
                <Button
                  type="button"
                  variant={selectionMode ? "secondary" : "outline"}
                  onClick={toggleSelectionMode}
                  aria-pressed={selectionMode}
                >
                  <CheckSquare aria-hidden="true" />
                  {selectionMode ? "Cancel" : "Select"}
                </Button>
              ) : null}
            </div>
          </div>
        </section>

        {faceMatches ? (
          <FaceSearchResultsBar
            matchCount={faceMatches.matchCount}
            onSearchAgain={() => setFaceSearchOpen(true)}
            onClear={() => setFaceMatches(null)}
          />
        ) : null}

        {selectionMode ? (
          <GallerySelectionBar
            selectedCount={selectedItems.size}
            shownSelectedCount={
              displayedRows.filter((item) => selectedItems.has(item.id)).length
            }
            shownCount={displayedRows.length}
            onMove={openMoveForSelected}
            onDelete={openDeleteForSelected}
            onSelectAll={selectAllShown}
            onDeselectAll={deselectAllShown}
            onClear={clearSelection}
            onDone={exitSelectionMode}
          />
        ) : null}

        {items.isPending && !faceMatches ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }, (_, index) => (
              <Skeleton
                key={index}
                className="aspect-[4/3] w-full rounded-xl"
              />
            ))}
          </div>
        ) : null}

        {faceMatches && displayedRows.length === 0 ? (
          <EmptyState
            icon={ScanFace}
            title="No photos match this face"
            description="Try a clearer, front-facing selfie, or show all photos again."
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Button onClick={() => setFaceSearchOpen(true)}>
                  <ScanFace aria-hidden="true" />
                  Try another selfie
                </Button>
                <Button variant="outline" onClick={() => setFaceMatches(null)}>
                  Show all photos
                </Button>
              </div>
            }
          />
        ) : null}

        {!faceMatches && !items.isPending && rows.length === 0 ? (
          <EmptyState
            icon={Images}
            title={
              hasFilters ? "No photos match these filters" : "No photos yet"
            }
            description={
              hasFilters
                ? "Try another collection, capture time, bib filter, or search term."
                : "Upload the first photos for this event."
            }
            action={
              hasFilters ? (
                <Button variant="outline" onClick={resetFilters}>
                  Reset filters
                </Button>
              ) : canUpload ? (
                <Button
                  nativeButton={false}
                  render={<Link href={`/events/${eventId}/gallery/upload`} />}
                >
                  <Upload />
                  Upload photos
                </Button>
              ) : undefined
            }
          />
        ) : null}

        {displayedRows.length > 0 ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {displayedRows.map((item) => (
              <GalleryTile
                key={item.id}
                item={item}
                selectionMode={selectionMode}
                selected={selectedItems.has(item.id)}
                canManage={canManage}
                onOpen={setSelectedItemId}
                onToggleSelected={toggleSelected}
                onMove={openMoveForItem}
                onDelete={setDeleteItemId}
              />
            ))}
          </div>
        ) : null}

        {!faceMatches && rows.length > 0 ? (
          <InfiniteScrollSentinel
            hasMore={Boolean(items.hasNextPage)}
            loading={items.isFetchingNextPage}
            error={items.isFetchNextPageError}
            onLoadMore={loadNextPage}
            onRetry={loadNextPage}
          />
        ) : null}

        <BackToTopButton />

        <GalleryLightbox
          item={selectedItem}
          items={displayedRows}
          onNavigate={setSelectedItemId}
          onClose={() => setSelectedItemId(null)}
          onDownloadOriginal={openOriginal}
          canManage={canManage}
          onMove={openMoveFromLightbox}
        />

        {faceSearchOpen ? (
          <FaceSearchDialog
            eventId={eventId}
            onClose={() => setFaceSearchOpen(false)}
            onResults={(result) => setFaceMatches(result)}
          />
        ) : null}

        <MoveToCollectionDialog
          eventId={eventId}
          open={moveOpen}
          onOpenChange={(open) => {
            setMoveOpen(open)
            if (!open) setMoveItems([])
          }}
          items={moveItems}
          collections={collections.data}
          collectionsLoading={collections.isPending}
          collectionsError={collections.isError}
          onRetryCollections={() => void collections.refetch()}
          onMoved={handleMoved}
        />

        <DeleteGalleryItemsDialog
          eventId={eventId}
          open={deleteSelectionOpen}
          onOpenChange={(open) => {
            setDeleteSelectionOpen(open)
            if (!open) setDeleteSelectionItems([])
          }}
          items={deleteSelectionItems}
          onDeleted={handleDeleted}
        />

        <AlertDialog
          open={Boolean(deleteItemId)}
          onOpenChange={(open) => {
            if (!open) setDeleteItemId(null)
          }}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Remove this photo?</AlertDialogTitle>
              <AlertDialogDescription>
                {deleteItem?.originalName ?? "This photo"} and its preview will
                be removed from the gallery. This cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Keep photo</AlertDialogCancel>
              <AlertDialogCancel
                variant="destructive"
                onClick={() => void deleteItemConfirmed()}
              >
                Remove photo
              </AlertDialogCancel>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </RequirePermission>
  )
}
