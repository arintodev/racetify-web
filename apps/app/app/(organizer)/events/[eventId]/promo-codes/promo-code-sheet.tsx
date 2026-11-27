"use client"

import * as React from "react"
import { toast } from "sonner"

import { ApiError, type Schemas } from "@workspace/api-client"
import { Button } from "@workspace/ui/components/button"
import { Checkbox } from "@workspace/ui/components/checkbox"
import {
  Field,
  FieldDescription,
  FieldLabel,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@workspace/ui/components/sheet"
import { Textarea } from "@workspace/ui/components/textarea"

import { getBrowserApi } from "@/lib/api/browser"
import { toDateTimeInput } from "@/lib/format"

type PromoCode = Schemas["PromoCodeDto"]
type Race = Schemas["RaceDto"]
type DiscountType = "percentage" | "fixed"

function describeError(error: unknown): string {
  if (error instanceof ApiError) {
    return error.detail ?? error.issues[0]?.message ?? "Try again."
  }
  return error instanceof Error ? error.message : "Try again."
}

export function PromoCodeSheet({
  eventId,
  promo,
  races,
  open,
  onOpenChange,
  onSaved,
}: {
  eventId: string
  promo: PromoCode | null
  races: Race[]
  open: boolean
  onOpenChange: (open: boolean) => void
  onSaved: () => void
}) {
  const [code, setCode] = React.useState("")
  const [description, setDescription] = React.useState("")
  const [discountType, setDiscountType] =
    React.useState<DiscountType>("percentage")
  const [percentOff, setPercentOff] = React.useState("")
  const [amountOff, setAmountOff] = React.useState("")
  const [maxDiscount, setMaxDiscount] = React.useState("")
  const [minItems, setMinItems] = React.useState("")
  const [minSubtotal, setMinSubtotal] = React.useState("")
  const [startsAt, setStartsAt] = React.useState("")
  const [endsAt, setEndsAt] = React.useState("")
  const [maxRedemptions, setMaxRedemptions] = React.useState("")
  const [active, setActive] = React.useState(true)
  const [raceIds, setRaceIds] = React.useState<string[]>([])
  const [categoryIds, setCategoryIds] = React.useState<string[]>([])
  const [saving, setSaving] = React.useState(false)

  React.useEffect(() => {
    if (!open) return
    setCode(promo?.code ?? "")
    setDescription(promo?.description ?? "")
    setDiscountType(
      promo?.discountType === "fixed" ? "fixed" : "percentage"
    )
    setPercentOff(promo?.percentOff != null ? String(promo.percentOff) : "")
    setAmountOff(promo?.amountOff != null ? String(promo.amountOff) : "")
    setMaxDiscount(
      promo?.maxDiscount != null ? String(promo.maxDiscount) : ""
    )
    setMinItems(promo?.minItems ? String(promo.minItems) : "")
    setMinSubtotal(
      promo?.minSubtotal ? String(promo.minSubtotal) : ""
    )
    setStartsAt(promo?.startsAt ? toDateTimeInput(promo.startsAt) : "")
    setEndsAt(promo?.endsAt ? toDateTimeInput(promo.endsAt) : "")
    setMaxRedemptions(
      promo?.maxRedemptions != null ? String(promo.maxRedemptions) : ""
    )
    setActive(promo?.active ?? true)
    setRaceIds(promo?.raceIds ?? [])
    setCategoryIds(promo?.categoryIds ?? [])
  }, [open, promo])

  function toggleRace(raceId: string, checked: boolean) {
    setRaceIds((current) =>
      checked
        ? [...current, raceId]
        : current.filter((value) => value !== raceId)
    )
    if (!checked) {
      const categories = races
        .find((race) => race.id === raceId)
        ?.categories.map((category) => category.id)
      setCategoryIds((current) =>
        current.filter((value) => !(categories ?? []).includes(value))
      )
    }
  }

  function toggleCategory(categoryId: string, checked: boolean) {
    setCategoryIds((current) =>
      checked
        ? [...current, categoryId]
        : current.filter((value) => value !== categoryId)
    )
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    const body = {
      code: code.trim().toUpperCase(),
      description: description.trim() || null,
      discountType,
      percentOff: discountType === "percentage" ? Number(percentOff) : null,
      amountOff: discountType === "fixed" ? Number(amountOff) : null,
      maxDiscount:
        discountType === "percentage" && maxDiscount
          ? Number(maxDiscount)
          : null,
      minItems: minItems ? Number(minItems) : 0,
      minSubtotal: minSubtotal ? Number(minSubtotal) : 0,
      startsAt: startsAt ? new Date(startsAt).toISOString() : null,
      endsAt: endsAt ? new Date(endsAt).toISOString() : null,
      maxRedemptions: maxRedemptions ? Number(maxRedemptions) : null,
      active,
      raceIds,
      categoryIds,
    }

    setSaving(true)
    try {
      if (promo) {
        await getBrowserApi().request(
          `/v1/events/${eventId}/promo-codes/${promo.id}`,
          {
            method: "PATCH",
            body: body satisfies Schemas["UpdatePromoCodeRequest"],
          }
        )
      } else {
        await getBrowserApi().request(`/v1/events/${eventId}/promo-codes`, {
          method: "POST",
          body: body satisfies Schemas["CreatePromoCodeRequest"],
        })
      }
      toast.success(promo ? "Promo code updated" : "Promo code created")
      onSaved()
      onOpenChange(false)
    } catch (error) {
      toast.error(promo ? "Could not update the code" : "Could not create the code", {
        description: describeError(error),
      })
    } finally {
      setSaving(false)
    }
  }

  const availableCategories = races
    .filter((race) => raceIds.length === 0 || raceIds.includes(race.id))
    .flatMap((race) =>
      race.categories.map((category) => ({
        race,
        category,
      }))
    )

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="sm:max-w-xl">
        <SheetHeader>
          <SheetTitle>
            {promo ? `Edit ${promo.code}` : "New promo code"}
          </SheetTitle>
          <SheetDescription>
            One code per order. Minimum items and minimum amount both apply when
            both are set.
          </SheetDescription>
        </SheetHeader>
        <form
          className="flex flex-1 flex-col gap-4 overflow-y-auto px-4"
          noValidate
          onSubmit={submit}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="promo-code">Code</FieldLabel>
              <Input
                id="promo-code"
                value={code}
                maxLength={64}
                placeholder="EARLY10"
                onChange={(event) => setCode(event.target.value.toUpperCase())}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="promo-type">Discount type</FieldLabel>
              <Select
                items={[
                  { value: "percentage", label: "Percentage" },
                  { value: "fixed", label: "Fixed amount" },
                ]}
                value={discountType}
                onValueChange={(value) => {
                  if (value === "percentage" || value === "fixed") {
                    setDiscountType(value)
                  }
                }}
              >
                <SelectTrigger id="promo-type" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="percentage">Percentage</SelectItem>
                  <SelectItem value="fixed">Fixed amount</SelectItem>
                </SelectContent>
              </Select>
            </Field>
          </div>

          <Field>
            <FieldLabel htmlFor="promo-description">Description</FieldLabel>
            <Textarea
              id="promo-description"
              value={description}
              maxLength={500}
              onChange={(event) => setDescription(event.target.value)}
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            {discountType === "percentage" ? (
              <Field>
                <FieldLabel htmlFor="promo-percent">
                  Percent off (1–100)
                </FieldLabel>
                <Input
                  id="promo-percent"
                  type="number"
                  min={1}
                  max={100}
                  value={percentOff}
                  onChange={(event) => setPercentOff(event.target.value)}
                />
              </Field>
            ) : (
              <Field>
                <FieldLabel htmlFor="promo-amount">Amount off (IDR)</FieldLabel>
                <Input
                  id="promo-amount"
                  type="number"
                  min={1}
                  value={amountOff}
                  onChange={(event) => setAmountOff(event.target.value)}
                />
              </Field>
            )}
            <Field>
              <FieldLabel htmlFor="promo-cap">
                Maximum discount (IDR)
              </FieldLabel>
              <Input
                id="promo-cap"
                type="number"
                min={1}
                value={maxDiscount}
                disabled={discountType !== "percentage"}
                onChange={(event) => setMaxDiscount(event.target.value)}
              />
              <FieldDescription>
                Optional cap for percentage codes.
              </FieldDescription>
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="promo-min-items">
                Minimum items
              </FieldLabel>
              <Input
                id="promo-min-items"
                type="number"
                min={0}
                value={minItems}
                onChange={(event) => setMinItems(event.target.value)}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="promo-min-subtotal">
                Minimum amount (IDR)
              </FieldLabel>
              <Input
                id="promo-min-subtotal"
                type="number"
                min={0}
                value={minSubtotal}
                onChange={(event) => setMinSubtotal(event.target.value)}
              />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="promo-start">Starts</FieldLabel>
              <Input
                id="promo-start"
                type="datetime-local"
                value={startsAt}
                onChange={(event) => setStartsAt(event.target.value)}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="promo-end">Ends</FieldLabel>
              <Input
                id="promo-end"
                type="datetime-local"
                value={endsAt}
                onChange={(event) => setEndsAt(event.target.value)}
              />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="promo-max-redemptions">
                Maximum redemptions
              </FieldLabel>
              <Input
                id="promo-max-redemptions"
                type="number"
                min={1}
                value={maxRedemptions}
                onChange={(event) => setMaxRedemptions(event.target.value)}
              />
            </Field>
            <Field orientation="horizontal">
              <Checkbox
                id="promo-active"
                checked={active}
                onCheckedChange={(checked) => setActive(Boolean(checked))}
              />
              <FieldLabel htmlFor="promo-active">
                Available at checkout
              </FieldLabel>
            </Field>
          </div>

          <div className="flex flex-col gap-3 border-t pt-4">
            <p className="text-sm font-medium">Race restrictions</p>
            <p className="text-xs text-muted-foreground">
              Leave every box unchecked to apply the code to all races.
            </p>
            {races.map((race) => (
              <label
                key={race.id}
                className="flex items-center gap-2 text-sm"
              >
                <Checkbox
                  checked={raceIds.includes(race.id)}
                  onCheckedChange={(checked) =>
                    toggleRace(race.id, Boolean(checked))
                  }
                />
                {race.name}
              </label>
            ))}
          </div>

          {availableCategories.length > 0 ? (
            <div className="flex flex-col gap-3 border-t pt-4">
              <p className="text-sm font-medium">Category restrictions</p>
              <p className="text-xs text-muted-foreground">
                Leave every box unchecked to apply to every category. A
                restricted category must belong to a restricted race.
              </p>
              {availableCategories.map(({ race, category }) => (
                <label
                  key={category.id}
                  className="flex items-center gap-2 text-sm"
                >
                  <Checkbox
                    checked={categoryIds.includes(category.id)}
                    onCheckedChange={(checked) =>
                      toggleCategory(category.id, Boolean(checked))
                    }
                  />
                  {race.name} · {category.name}
                </label>
              ))}
            </div>
          ) : null}

          <SheetFooter className="px-0">
            <Button type="submit" disabled={saving}>
              {saving ? "Saving…" : promo ? "Save code" : "Create code"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  )
}
