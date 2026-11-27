"use client"

import { Loader2 } from "lucide-react"

import type { Schemas } from "@workspace/api-client"
import { Button } from "@workspace/ui/components/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@workspace/ui/components/sheet"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { cn } from "@workspace/ui/lib/utils"

import { formatCurrency } from "@/lib/format"

import type { OrderLine } from "./types"

export function OrderSummaryLines({
  lines,
  onEdit,
}: {
  lines: OrderLine[]
  onEdit?: (index: number) => void
}) {
  return (
    <ul className="flex flex-col">
      {lines.map((line, index) => (
        <li
          key={line.participantNumber}
          className="flex items-start justify-between gap-3 border-b py-3 first:pt-0 last:border-b-0 last:pb-0"
        >
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{line.name}</p>
            <p className="truncate text-xs text-muted-foreground">
              {line.raceName} · {line.categoryName}
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1">
            <span className="text-sm font-medium tabular-nums">
              {formatCurrency(line.fee)}
            </span>
            {onEdit ? (
              <Button
                type="button"
                variant="ghost"
                size="xs"
                className="h-11 sm:h-6"
                aria-label={`Edit ${line.name}`}
                onClick={() => onEdit(index)}
              >
                Edit
              </Button>
            ) : null}
          </div>
        </li>
      ))}
    </ul>
  )
}

export function OrderTotal({
  total,
  isEstimate = false,
  note,
}: {
  total: number
  isEstimate?: boolean
  note?: string
}) {
  return (
    <div className="flex flex-col gap-1 border-t pt-3 text-sm">
      <div className="flex items-center justify-between gap-3">
        <span className="text-muted-foreground">
          {isEstimate ? "Estimated total" : "Order total"}
        </span>
        <span className="text-base font-semibold tabular-nums">
          {formatCurrency(total)}
        </span>
      </div>
      {isEstimate && note ? (
        <p className="text-xs text-muted-foreground">{note}</p>
      ) : null}
    </div>
  )
}

/** Placeholder while the server prices the current selection. */
export function QuotePending({
  label = "Updating price…",
}: {
  label?: string
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col gap-2 border-t pt-3 text-sm"
    >
      <div className="flex items-center justify-between gap-3 text-muted-foreground">
        <span>{label}</span>
        <Loader2 className="size-4 animate-spin" />
      </div>
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-2/3" />
    </div>
  )
}

export function OrderQuoteBreakdown({
  quote,
}: {
  quote: Schemas["OrderQuoteDto"]
}) {
  const discount = quote.discountAmount ?? 0
  const platformFee = quote.platformFee ?? 0
  const savings = quote.savings ?? 0
  const subtotal = quote.subtotal ?? 0
  const baseSubtotal = quote.baseSubtotal ?? subtotal + savings

  return (
    <div className="flex flex-col gap-1.5 border-t pt-3 text-sm">
      <div className="flex items-center justify-between gap-3">
        <span className="text-muted-foreground">Subtotal</span>
        <span className="flex items-baseline gap-2">
          {savings > 0 ? (
            <span className="text-xs text-muted-foreground line-through tabular-nums">
              {formatCurrency(baseSubtotal)}
            </span>
          ) : null}
          <span className="tabular-nums">{formatCurrency(subtotal)}</span>
        </span>
      </div>
      {savings > 0 ? (
        <p className="text-xs font-medium text-emerald-600 tabular-nums">
          You save {formatCurrency(savings)} with the current prices.
        </p>
      ) : null}
      {discount > 0 ? (
        <div className="flex items-center justify-between gap-3 text-emerald-600">
          <span>
            Discount{quote.promo?.code ? ` · ${quote.promo.code}` : ""}
          </span>
          <span className="tabular-nums">−{formatCurrency(discount)}</span>
        </div>
      ) : null}
      {platformFee > 0 ? (
        <div className="flex items-center justify-between gap-3">
          <span className="text-muted-foreground">Platform fee</span>
          <span className="tabular-nums">{formatCurrency(platformFee)}</span>
        </div>
      ) : null}
      <div className="flex items-center justify-between gap-3 border-t pt-2 text-base font-semibold">
        <span>Order total</span>
        <span className="tabular-nums">
          {formatCurrency(quote.totalAmount ?? 0)}
        </span>
      </div>
    </div>
  )
}

export function StickyOrderBar({
  participantCount,
  total,
  savings = 0,
  isPricePending = false,
  ctaLabel,
  ctaType,
  onCta,
  ctaDisabled,
  isSubmitting,
  showViewOrder,
  onViewOrder,
}: {
  participantCount: number
  total: number
  savings?: number
  isPricePending?: boolean
  ctaLabel: string
  ctaType: "button" | "submit"
  onCta?: () => void
  ctaDisabled?: boolean
  isSubmitting?: boolean
  showViewOrder?: boolean
  onViewOrder?: () => void
}) {
  const disabled = Boolean(ctaDisabled) || Boolean(isSubmitting)

  const ctaClassName = "h-11 flex-1 text-sm sm:h-9 sm:flex-none sm:px-4"

  return (
    <div
      role="region"
      aria-label="Order summary"
      className="sticky bottom-0 z-30 -mx-4 mt-6 border-t bg-background/95 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur sm:mx-0 sm:rounded-xl sm:border sm:pb-3"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-end justify-between gap-2 sm:block">
          <div>
            <p className="text-xs text-muted-foreground">
              {participantCount}{" "}
              {participantCount === 1 ? "participant" : "participants"}
              {participantCount === 0 ? " · choose a race" : ""}
            </p>
            {isPricePending ? (
              <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <Loader2 className="size-3.5 animate-spin" />
                Updating price…
              </p>
            ) : (
              <>
                <p className="text-lg font-semibold tabular-nums">
                  {formatCurrency(total)}
                </p>
                {savings > 0 ? (
                  <p className="text-xs font-medium text-emerald-600 tabular-nums">
                    You save {formatCurrency(savings)}
                  </p>
                ) : null}
              </>
            )}
          </div>

          {showViewOrder ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-11 sm:hidden"
              onClick={onViewOrder}
            >
              View order
            </Button>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          {showViewOrder ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="hidden sm:inline-flex"
              onClick={onViewOrder}
            >
              View order
            </Button>
          ) : null}

          {ctaType === "submit" ? (
            <Button
              type="submit"
              className={cn(ctaClassName)}
              disabled={disabled}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="animate-spin" />
                  Completing…
                </>
              ) : (
                ctaLabel
              )}
            </Button>
          ) : (
            <Button
              type="button"
              className={cn(ctaClassName)}
              onClick={onCta}
              disabled={disabled}
            >
              {ctaLabel}
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}

export function OrderSummarySheet({
  open,
  onOpenChange,
  lines,
  total,
  isPricePending = false,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  lines: OrderLine[]
  total: number
  isPricePending?: boolean
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="max-h-[85svh] overflow-y-auto pb-[calc(1rem+env(safe-area-inset-bottom))]"
      >
        <SheetHeader>
          <SheetTitle>Your order</SheetTitle>
          <SheetDescription>
            {lines.length} {lines.length === 1 ? "participant" : "participants"}{" "}
            · {isPricePending ? "Updating price…" : formatCurrency(total)}
          </SheetDescription>
        </SheetHeader>

        <div className="px-4">
          <OrderSummaryLines lines={lines} />
        </div>

        <SheetFooter>
          {isPricePending ? (
            <QuotePending />
          ) : (
            <OrderTotal total={total} />
          )}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
