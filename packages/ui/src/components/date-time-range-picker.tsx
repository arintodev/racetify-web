"use client"

import * as React from "react"
import { format } from "date-fns"
import { CalendarIcon } from "lucide-react"
import type { DateRange } from "react-day-picker"
import { cn } from "cn"

import { Button } from "@workspace/ui/components/button"
import { Calendar } from "@workspace/ui/components/calendar"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@workspace/ui/components/popover"

/** A local date-time range as `YYYY-MM-DDTHH:mm` strings; either end may be omitted. */
export type DateTimeRangeValue = {
  from?: string
  to?: string
}

const DEFAULT_START_TIME = "00:00"
const DEFAULT_END_TIME = "23:59"

/** Parses the `YYYY-MM-DD` part of a value as a local date. */
function parseDateValue(value: string | undefined): Date | undefined {
  if (!value) return undefined

  const [year, month, day] = value.slice(0, 10).split("-").map(Number)
  if (!year || !month || !day) return undefined

  const date = new Date(year, month - 1, day)
  return Number.isNaN(date.getTime()) ? undefined : date
}

function formatDateValue(date: Date): string {
  return format(date, "yyyy-MM-dd")
}

/** The `HH:mm` part of a value, or the fallback when the value has no time. */
function timeValue(value: string | undefined, fallback: string): string {
  const match = /T(\d{2}:\d{2})/.exec(value ?? "")
  return match?.[1] ?? fallback
}

function joinDateTime(date: Date, time: string): string {
  return `${formatDateValue(date)}T${time}`
}

function formatDateTimeLabel(value: string): string {
  const date = parseDateValue(value)
  if (!date) return value
  return `${format(date, "d MMM yyyy")}, ${timeValue(value, DEFAULT_START_TIME)}`
}

function isOutsideRange(
  date: Date,
  fromDate: Date | undefined,
  toDate: Date | undefined
): boolean {
  if (fromDate && date < fromDate) return true
  if (toDate && date > toDate) return true
  return false
}

type DateTimeRangePickerProps = {
  id?: string
  className?: string
  disabled?: boolean
  placeholder?: string
  "aria-label"?: string
  "aria-invalid"?: boolean
  value?: DateTimeRangeValue
  onChange: (value: DateTimeRangeValue | undefined) => void
  /** Earliest selectable day, `YYYY-MM-DD`. */
  from?: string
  /** Latest selectable day, `YYYY-MM-DD`. */
  to?: string
}

/** shadcn Date Range Picker composition: Popover + range-mode Calendar + time fields. */
export function DateTimeRangePicker({
  id,
  className,
  disabled,
  placeholder = "Any date & time",
  "aria-label": ariaLabel,
  "aria-invalid": ariaInvalid,
  value,
  onChange,
  from,
  to,
}: DateTimeRangePickerProps) {
  const range = React.useMemo<DateRange | undefined>(() => {
    const start = parseDateValue(value?.from)
    const end = parseDateValue(value?.to)
    if (!start && !end) return undefined
    return { from: start, to: end }
  }, [value?.from, value?.to])

  const fromTime = timeValue(value?.from, DEFAULT_START_TIME)
  const toTime = timeValue(value?.to, DEFAULT_END_TIME)
  const fromTimeId = `${id ?? "date-time-range"}-from-time`
  const toTimeId = `${id ?? "date-time-range"}-to-time`

  const fromDate = parseDateValue(from)
  const toDate = parseDateValue(to)
  const hasBounds = Boolean(fromDate || toDate)

  function handleSelect(next: DateRange | undefined) {
    if (!next?.from) {
      onChange(undefined)
      return
    }
    onChange({
      from: joinDateTime(next.from, fromTime),
      to: next.to ? joinDateTime(next.to, toTime) : undefined,
    })
  }

  function handleTimeChange(edge: "from" | "to", time: string) {
    // Native time inputs emit "" while a segment is cleared; keep the last complete time.
    if (!time) return
    const current = edge === "from" ? value?.from : value?.to
    const date = parseDateValue(current)
    if (!date) return
    onChange({ ...value, [edge]: joinDateTime(date, time) })
  }

  const label = value?.from
    ? value.to
      ? `${formatDateTimeLabel(value.from)} – ${formatDateTimeLabel(value.to)}`
      : `From ${formatDateTimeLabel(value.from)}`
    : placeholder

  return (
    <Popover>
      <PopoverTrigger
        id={id}
        disabled={disabled}
        render={
          <Button
            type="button"
            variant="outline"
            data-empty={!value?.from}
            aria-label={ariaLabel}
            aria-invalid={ariaInvalid}
            className={cn(
              "w-full justify-start text-left font-normal data-[empty=true]:text-muted-foreground",
              className
            )}
          />
        }
      >
        <CalendarIcon />
        <span className="truncate">{label}</span>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-0">
        <Calendar
          mode="range"
          selected={range}
          defaultMonth={range?.from}
          numberOfMonths={2}
          onSelect={handleSelect}
          disabled={
            hasBounds
              ? (date) => isOutsideRange(date, fromDate, toDate)
              : undefined
          }
        />
        <div className="flex items-end gap-3 border-t p-2">
          <div className="grid flex-1 gap-1">
            <Label
              htmlFor={fromTimeId}
              className="text-xs font-normal text-muted-foreground"
            >
              From time
            </Label>
            <Input
              id={fromTimeId}
              type="time"
              value={fromTime}
              disabled={disabled || !value?.from}
              onChange={(changeEvent) =>
                handleTimeChange("from", changeEvent.target.value)
              }
            />
          </div>
          <div className="grid flex-1 gap-1">
            <Label
              htmlFor={toTimeId}
              className="text-xs font-normal text-muted-foreground"
            >
              To time
            </Label>
            <Input
              id={toTimeId}
              type="time"
              value={toTime}
              disabled={disabled || !value?.to}
              onChange={(changeEvent) =>
                handleTimeChange("to", changeEvent.target.value)
              }
            />
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={!value?.from}
            onClick={() => onChange(undefined)}
          >
            Clear
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}
