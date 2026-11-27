"use client"

import { CalendarClock, Check, CircleAlert, Minus, Plus, Sparkles } from "lucide-react"

import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@workspace/ui/components/alert"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Card, CardContent } from "@workspace/ui/components/card"

import type { PublicRaceConfig } from "./types"

import {
  formatCount,
  formatCurrency,
  formatDateTime,
  formatDistance,
  formatRaceStart,
  timeZoneLabel,
} from "@/lib/format"

import {
  getAvailableCategories,
  isRaceUnavailable,
  raceCapacityRemaining,
  racePhaseSaving,
  raceStartingPrice,
  shouldShowPhaseQuota,
} from "./schema"

function nextPhaseCopy(
  nextPhase: PublicRaceConfig["nextPhase"],
  currentPrice: number,
  timeZone: string
): string | null {
  if (!nextPhase || nextPhase.soldOut) return null

  const startsAt = `${formatDateTime(nextPhase.startsAt, timeZone)} ${timeZoneLabel(timeZone)}`
  if (nextPhase.price > currentPrice) {
    return `Price rises to ${formatCurrency(nextPhase.price)} on ${startsAt}`
  }
  if (nextPhase.price < currentPrice) {
    return `Price drops to ${formatCurrency(nextPhase.price)} on ${startsAt}`
  }
  return `Next phase starts ${startsAt}`
}

export function RaceOptionCard({
  raceConfig,
  count,
  single,
  maxReached,
  timeZone,
  onAdd,
  onRemove,
}: {
  raceConfig: PublicRaceConfig
  count: number
  single: boolean
  maxReached: boolean
  timeZone: string
  onAdd: () => void
  onRemove: () => void
}) {
  const { race, categories, fee, baseFee, activePhase, nextPhase } = raceConfig
  const availableCategories = getAvailableCategories(raceConfig)
  const capacityRemaining = raceCapacityRemaining(raceConfig)
  const unavailable = isRaceUnavailable(raceConfig)
  const remainingForOrder =
    capacityRemaining === null ? Number.POSITIVE_INFINITY : capacityRemaining

  // Only claim a saving when the active phase really supplies every selectable price.
  const savings = racePhaseSaving(raceConfig)
  const canClaimSavings = savings > 0

  const lowestAvailablePrice = raceStartingPrice(raceConfig)
  const priceVaries = availableCategories.some(
    (category) => category.price !== fee
  )
  const displayPrice =
    priceVaries && lowestAvailablePrice !== null ? lowestAvailablePrice : fee

  const capacityCopy = unavailable
    ? "Full"
    : capacityRemaining !== null
      ? `${formatCount(capacityRemaining)} spots left`
      : null

  const phaseRemaining = activePhase?.remaining ?? null
  // Only show the phase quota when it is both low and tighter than the race's own capacity;
  // otherwise the "spots left" line above already tells the real constraint.
  const quotaRemaining =
    activePhase !== null &&
    phaseRemaining !== null &&
    shouldShowPhaseQuota(activePhase) &&
    (capacityRemaining === null || phaseRemaining < capacityRemaining)
      ? phaseRemaining
      : null
  const quotaCopy =
    quotaRemaining !== null
      ? `Only ${formatCount(quotaRemaining)} left at this price`
      : null

  const phaseEnd = activePhase
    ? `${formatDateTime(activePhase.endsAt, timeZone)} ${timeZoneLabel(timeZone)}`
    : null

  const nextPhaseLabel = nextPhaseCopy(nextPhase, fee, timeZone)

  const addDisabled =
    unavailable ||
    count >= remainingForOrder ||
    (maxReached && count === 0)

  return (
    <Card size="sm" className="gap-0 py-0">
      <CardContent className="flex flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-medium">{race.name}</p>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {formatDistance(race.distanceKm)} ·{" "}
              {formatRaceStart(race.startTime, timeZone)}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {categories.length}{" "}
              {categories.length === 1 ? "category" : "categories"}
              {capacityCopy ? ` · ${capacityCopy}` : ""}
            </p>
          </div>

          <div className="shrink-0 text-right">
            {canClaimSavings ? (
              <>
                <p className="text-xs text-muted-foreground line-through tabular-nums">
                  {formatCurrency(baseFee)}
                </p>
                <p className="font-semibold tabular-nums">
                  {formatCurrency(fee)}
                </p>
              </>
            ) : (
              <>
                {priceVaries ? (
                  <p className="text-xs text-muted-foreground">From</p>
                ) : null}
                <p className="font-semibold tabular-nums">
                  {formatCurrency(displayPrice)}
                </p>
              </>
            )}
          </div>
        </div>

        {unavailable ? (
          <Alert role="note" className="border-dashed bg-muted/40">
            <CircleAlert aria-hidden="true" className="text-muted-foreground" />
            <AlertTitle>Registration is full</AlertTitle>
            <AlertDescription>
              No entries are available for this race right now.
            </AlertDescription>
          </Alert>
        ) : activePhase ? (
          <Alert
            role="note"
            className={
              activePhase.soldOut
                ? "border-dashed bg-muted/40"
                : "border-primary/40 bg-primary/10"
            }
          >
            {activePhase.soldOut ? (
              <CircleAlert
                aria-hidden="true"
                className="text-muted-foreground"
              />
            ) : (
              <Sparkles aria-hidden="true" className="text-primary" />
            )}
            <AlertTitle>
              {activePhase.name}
              {activePhase.soldOut ? " price sold out" : " pricing"}
            </AlertTitle>
            <AlertDescription className="flex flex-col gap-0.5">
              {activePhase.soldOut ? (
                <span>
                  The {formatCurrency(activePhase.price)} price is no longer
                  available. Current price: {formatCurrency(fee)}.
                </span>
              ) : (
                <span>
                  {canClaimSavings ? (
                    <>
                      <span className="font-medium text-emerald-600 dark:text-emerald-400">
                        Save {formatCurrency(savings)}
                      </span>{" "}
                      ·{" "}
                    </>
                  ) : null}
                  {phaseEnd ? <>Ends {phaseEnd}.</> : null}
                </span>
              )}
              {quotaCopy ? (
                <span className="tabular-nums">{quotaCopy}.</span>
              ) : null}
              {nextPhaseLabel ? <span>{nextPhaseLabel}.</span> : null}
            </AlertDescription>
          </Alert>
        ) : nextPhaseLabel ? (
          <Alert role="note" className="border-dashed bg-muted/30">
            <CalendarClock aria-hidden="true" className="text-muted-foreground" />
            <AlertTitle>Next price phase</AlertTitle>
            <AlertDescription>{nextPhaseLabel}.</AlertDescription>
          </Alert>
        ) : null}

        <div className="border-t border-dashed" />

        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            {unavailable
              ? "Registration is full"
              : single
                ? "Participant entry"
                : "Participants in this race"}
          </p>

          {single ? (
            count === 0 ? (
              <Button
                type="button"
                className="h-11 sm:h-9"
                aria-label={`Choose ${race.name}`}
                onClick={onAdd}
                disabled={addDisabled}
              >
                {unavailable ? "Full" : "Choose race"}
              </Button>
            ) : (
              <div className="flex items-center gap-1">
                <Badge variant="secondary">
                  <Check />
                  Selected
                </Badge>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label={`Remove the participant from ${race.name}`}
                  onClick={onRemove}
                >
                  Remove
                </Button>
              </div>
            )
          ) : (
            <div
              role="group"
              aria-label={`Participants in ${race.name}`}
              className="flex items-center gap-2"
            >
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="size-11 sm:size-9"
                aria-label={`Remove a participant from ${race.name}`}
                onClick={onRemove}
                disabled={count === 0}
              >
                <Minus />
              </Button>
              <output
                aria-live="polite"
                className="w-6 text-center text-base font-medium tabular-nums"
              >
                {count}
              </output>
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="size-11 sm:size-9"
                aria-label={`Add a participant to ${race.name}`}
                onClick={onAdd}
                disabled={maxReached || unavailable || count >= remainingForOrder}
              >
                <Plus />
              </Button>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
