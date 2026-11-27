"use client"

import * as React from "react"
import { useParams } from "next/navigation"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { BadgePercent, Plus } from "lucide-react"
import { toast } from "sonner"

import { queryKeys, type Schemas } from "@workspace/api-client"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"

import { EmptyState } from "@/components/empty-state"
import { PageHeader } from "@/components/page-header"
import { getBrowserApi } from "@/lib/api/browser"
import { RequirePermission } from "@/lib/auth/require-permission"
import { useCan } from "@/lib/auth/session-provider"
import { formatCurrency, formatDateTime } from "@/lib/format"

import { PromoCodeSheet } from "./promo-code-sheet"

type PromoCode = Schemas["PromoCodeDto"]
type Race = Schemas["RaceDto"]

function describe(promo: PromoCode): string {
  const parts: string[] = []
  parts.push(
    promo.discountType === "percentage"
      ? `${promo.percentOff ?? 0}% off`
      : `${formatCurrency(promo.amountOff ?? 0)} off`
  )
  if (promo.maxDiscount != null) {
    parts.push(`cap ${formatCurrency(promo.maxDiscount)}`)
  }
  if (promo.minItems > 0) parts.push(`min ${promo.minItems} items`)
  if (promo.minSubtotal > 0) {
    parts.push(`min ${formatCurrency(promo.minSubtotal)}`)
  }
  if (promo.startsAt) parts.push(`from ${formatDateTime(promo.startsAt)}`)
  if (promo.endsAt) parts.push(`until ${formatDateTime(promo.endsAt)}`)
  parts.push(
    `${promo.redemptionCount}${promo.maxRedemptions ? `/${promo.maxRedemptions}` : ""} used`
  )
  return parts.join(" · ")
}

export default function PromoCodesPage() {
  const params = useParams<{ eventId: string }>()
  const eventId = params.eventId
  const queryClient = useQueryClient()
  const canManage = useCan("event:orders:manage")
  const [sheetOpen, setSheetOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<PromoCode | null>(null)
  const [deactivating, setDeactivating] = React.useState<string | null>(null)

  const promos = useQuery({
    queryKey: ["event", eventId, "promo-codes"],
    queryFn: () =>
      getBrowserApi().request<PromoCode[]>(
        `/v1/events/${eventId}/promo-codes`
      ),
  })
  const races = useQuery({
    queryKey: queryKeys.eventRaces(eventId),
    queryFn: () =>
      getBrowserApi().request<Race[]>(`/v1/events/${eventId}/races`),
  })

  const rows = promos.data ?? []
  const raceRows = races.data ?? []

  function refresh() {
    void queryClient.invalidateQueries({
      queryKey: ["event", eventId, "promo-codes"],
    })
  }

  function openCreate() {
    setEditing(null)
    setSheetOpen(true)
  }

  function openEdit(promo: PromoCode) {
    setEditing(promo)
    setSheetOpen(true)
  }

  async function deactivate(promo: PromoCode) {
    setDeactivating(promo.id)
    try {
      await getBrowserApi().request(
        `/v1/events/${eventId}/promo-codes/${promo.id}`,
        { method: "DELETE" }
      )
      toast.success("Promo code deactivated")
      refresh()
    } catch (error) {
      toast.error("Could not deactivate the code", {
        description:
          error instanceof Error ? error.message : "Try again.",
      })
    } finally {
      setDeactivating(null)
    }
  }

  return (
    <RequirePermission permission="event:orders:view">
      <div className="flex flex-col gap-6">
        <PageHeader
          title="Promo codes"
          description="Discount codes for this event's checkout."
          actions={
            canManage ? (
              <Button onClick={openCreate}>
                <Plus />
                New promo code
              </Button>
            ) : null
          }
        />

        {promos.isError ? (
          <p className="text-sm text-destructive">
            Could not load promo codes. Check your connection and try again.
          </p>
        ) : null}

        {!promos.isPending && rows.length === 0 ? (
          <EmptyState
            icon={BadgePercent}
            title="No promo codes yet"
            description="Create a code to offer early-bird or group discounts."
            action={
              canManage ? (
                <Button onClick={openCreate}>
                  <Plus />
                  New promo code
                </Button>
              ) : undefined
            }
          />
        ) : null}

        <div className="flex flex-col gap-3">
          {rows.map((promo) => (
            <div
              key={promo.id}
              className="flex flex-wrap items-center gap-3 rounded-lg border p-3"
            >
              <div className="min-w-0 flex-1">
                <p className="font-mono text-sm font-medium">{promo.code}</p>
                <p className="text-xs text-muted-foreground">
                  {describe(promo)}
                </p>
                {promo.description ? (
                  <p className="text-xs text-muted-foreground">
                    {promo.description}
                  </p>
                ) : null}
              </div>
              <Badge variant={promo.active ? "default" : "outline"}>
                {promo.active ? "Active" : "Inactive"}
              </Badge>
              {canManage ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => openEdit(promo)}
                >
                  Edit
                </Button>
              ) : null}
              {canManage && promo.active ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => void deactivate(promo)}
                  disabled={deactivating === promo.id}
                >
                  Deactivate
                </Button>
              ) : null}
            </div>
          ))}
        </div>

        <PromoCodeSheet
          eventId={eventId}
          promo={editing}
          races={raceRows}
          open={sheetOpen}
          onOpenChange={setSheetOpen}
          onSaved={refresh}
        />
      </div>
    </RequirePermission>
  )
}
