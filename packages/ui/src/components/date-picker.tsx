"use client"

import * as React from "react"
import { format } from "date-fns"
import { CalendarIcon } from "lucide-react"
import { cn } from "cn"

import { Button } from "@workspace/ui/components/button"
import { Calendar } from "@workspace/ui/components/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@workspace/ui/components/popover"

/**
 * Parses a `YYYY-MM-DD` value, or the date part of a `YYYY-MM-DDTHH:mm` value, as a local date.
 * Avoids `new Date("YYYY-MM-DD")`, which is interpreted as UTC and can shift the day.
 */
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

function isOutsideRange(
  date: Date,
  fromDate: Date | undefined,
  toDate: Date | undefined
): boolean {
  if (fromDate && date < fromDate) return true
  if (toDate && date > toDate) return true
  return false
}

type DatePickerProps = {
  id?: string
  className?: string
  disabled?: boolean
  placeholder?: string
  "aria-invalid"?: boolean
  /** `YYYY-MM-DD`, or the date part of a `YYYY-MM-DDTHH:mm` value. */
  value?: string
  onChange: (value: string) => void
  /** Earliest selectable date, `YYYY-MM-DD` or `YYYY-MM-DDTHH:mm`. */
  from?: string
  /** Latest selectable date, `YYYY-MM-DD` or `YYYY-MM-DDTHH:mm`. */
  to?: string
}

/** shadcn Date Picker composition: Popover + Calendar. */
export function DatePicker({
  id,
  className,
  disabled,
  placeholder = "Pick a date",
  "aria-invalid": ariaInvalid,
  value,
  onChange,
  from,
  to,
}: DatePickerProps) {
  const selected = parseDateValue(value)
  const fromDate = parseDateValue(from)
  const toDate = parseDateValue(to)
  const hasRange = Boolean(fromDate || toDate)

  return (
    <Popover>
      <PopoverTrigger
        id={id}
        disabled={disabled}
        render={
          <Button
            type="button"
            variant="outline"
            data-empty={!selected}
            aria-invalid={ariaInvalid}
            className={cn(
              "w-full justify-start text-left font-normal data-[empty=true]:text-muted-foreground",
              className
            )}
          />
        }
      >
        <CalendarIcon />
        {selected ? (
          format(selected, "PPP")
        ) : (
          <span className="truncate">{placeholder}</span>
        )}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-0">
        <Calendar
          mode="single"
          selected={selected}
          defaultMonth={selected}
          onSelect={(date) => {
            if (date) onChange(formatDateValue(date))
          }}
          disabled={
            hasRange
              ? (date) => isOutsideRange(date, fromDate, toDate)
              : undefined
          }
        />
      </PopoverContent>
    </Popover>
  )
}
