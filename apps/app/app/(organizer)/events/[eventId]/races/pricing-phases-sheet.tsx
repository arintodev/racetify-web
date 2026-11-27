"use client"

import * as React from "react"
import { Trash2 } from "lucide-react"
import { toast } from "sonner"

import { ApiError, type Schemas } from "@workspace/api-client"
import { Button } from "@workspace/ui/components/button"
import { Field, FieldLabel } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@workspace/ui/components/sheet"

import { getBrowserApi } from "@/lib/api/browser"
import { formatCurrency, formatDateTime } from "@/lib/format"

type Race = Schemas["RaceDto"]

function describeError(error: unknown): string {
  if (error instanceof ApiError) {
    return error.detail ?? error.issues[0]?.message ?? "Try again."
  }
  return error instanceof Error ? error.message : "Try again."
}

export function PricingPhasesSheet({
  eventId,
  race,
  open,
  onOpenChange,
  onChanged,
}: {
  eventId: string
  race: Race | undefined
  open: boolean
  onOpenChange: (open: boolean) => void
  onChanged: () => void
}) {
  const [name, setName] = React.useState("")
  const [price, setPrice] = React.useState("")
  const [startsAt, setStartsAt] = React.useState("")
  const [endsAt, setEndsAt] = React.useState("")
  const [quota, setQuota] = React.useState("")
  const [saving, setSaving] = React.useState(false)
  const [deleting, setDeleting] = React.useState<string | null>(null)

  React.useEffect(() => {
    if (open) {
      setName("")
      setPrice("")
      setStartsAt("")
      setEndsAt("")
      setQuota("")
    }
  }, [open])

  async function addPhase(event: React.FormEvent) {
    event.preventDefault()
    if (!race) return
    if (!name.trim() || !price || !startsAt || !endsAt) {
      toast.error("Fill in the phase name, price, and window.")
      return
    }

    setSaving(true)
    try {
      await getBrowserApi().request(
        `/v1/events/${eventId}/races/${race.id}/pricing-phases`,
        {
          method: "POST",
          body: {
            name: name.trim(),
            price: Number(price),
            startsAt: new Date(startsAt).toISOString(),
            endsAt: new Date(endsAt).toISOString(),
            quota: quota ? Number(quota) : 0,
          } satisfies Schemas["CreateRacePricePhaseRequest"],
        }
      )
      toast.success("Pricing phase added")
      onChanged()
      setName("")
      setPrice("")
      setStartsAt("")
      setEndsAt("")
      setQuota("")
    } catch (error) {
      toast.error("Could not add the pricing phase", {
        description: describeError(error),
      })
    } finally {
      setSaving(false)
    }
  }

  async function removePhase(phaseId: string) {
    if (!race) return
    setDeleting(phaseId)
    try {
      await getBrowserApi().request(
        `/v1/events/${eventId}/races/${race.id}/pricing-phases/${phaseId}`,
        { method: "DELETE" }
      )
      toast.success("Pricing phase removed")
      onChanged()
    } catch (error) {
      toast.error("Could not remove the pricing phase", {
        description: describeError(error),
      })
    } finally {
      setDeleting(null)
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>Pricing phases · {race?.name ?? "Race"}</SheetTitle>
          <SheetDescription>
            A phase replaces the base fee inside its start and end time. Gaps
            and times outside every phase use the base fee.
          </SheetDescription>
        </SheetHeader>
        <div className="flex flex-1 flex-col gap-6 overflow-y-auto px-4">
          <div className="flex flex-col gap-2">
            <div className="rounded-lg border p-3 text-sm">
              <p className="font-medium">Base fee</p>
              <p className="text-muted-foreground">
                {formatCurrency(race?.fee ?? 0)}
              </p>
            </div>
            {(race?.pricingPhases ?? []).map((phase) => (
              <div
                key={phase.id}
                className="flex items-center gap-3 rounded-lg border p-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{phase.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatCurrency(phase.price)} ·{" "}
                    {formatDateTime(phase.startsAt)} →{" "}
                    {formatDateTime(phase.endsAt)} ·{" "}
                    {phase.quota > 0
                      ? `${phase.quota} slots`
                      : "unlimited"}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Remove ${phase.name}`}
                  onClick={() => void removePhase(phase.id)}
                  disabled={deleting === phase.id}
                >
                  <Trash2 />
                </Button>
              </div>
            ))}
            {(race?.pricingPhases ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No phases yet. The base fee applies all the time.
              </p>
            ) : null}
          </div>

          <form
            className="flex flex-col gap-4 border-t pt-4"
            noValidate
            onSubmit={addPhase}
          >
            <Field>
              <FieldLabel htmlFor="phase-name">Name</FieldLabel>
              <Input
                id="phase-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Early bird"
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="phase-price">Price (IDR)</FieldLabel>
              <Input
                id="phase-price"
                type="number"
                min={0}
                value={price}
                onChange={(event) => setPrice(event.target.value)}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="phase-quota">Quota</FieldLabel>
              <Input
                id="phase-quota"
                type="number"
                min={0}
                value={quota}
                placeholder="0 = unlimited"
                onChange={(event) => setQuota(event.target.value)}
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="phase-start">Starts</FieldLabel>
                <Input
                  id="phase-start"
                  type="datetime-local"
                  value={startsAt}
                  onChange={(event) => setStartsAt(event.target.value)}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="phase-end">Ends</FieldLabel>
                <Input
                  id="phase-end"
                  type="datetime-local"
                  value={endsAt}
                  onChange={(event) => setEndsAt(event.target.value)}
                />
              </Field>
            </div>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving…" : "Add phase"}
            </Button>
          </form>
        </div>
      </SheetContent>
    </Sheet>
  )
}
