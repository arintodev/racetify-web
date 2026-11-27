"use client"

import { Controller, useFormContext } from "react-hook-form"

import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { Checkbox } from "@workspace/ui/components/checkbox"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"

import { formatCurrency } from "@/lib/format"

import { CONSENT_STATEMENTS } from "./constants"
import {
  OrderQuoteBreakdown,
  OrderSummaryLines,
  OrderTotal,
  QuotePending,
} from "./order-summary"
import type { OrderQuoteState } from "./use-order-quote"
import type { OrderLine, RegistrationValues } from "./types"

function ConsentField({
  name,
  label,
  description,
}: {
  name: "terms" | "medical" | "privacy"
  label: string
  description: string
}) {
  const {
    control,
    formState: { errors },
  } = useFormContext<RegistrationValues>()
  const error = errors.consents?.[name]

  return (
    <Controller
      control={control}
      name={`consents.${name}`}
      render={({ field }) => (
        <Field orientation="horizontal" data-invalid={error ? true : undefined}>
          <Checkbox
            id={`consent-${name}`}
            checked={field.value}
            onCheckedChange={(checked) => field.onChange(Boolean(checked))}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `consent-${name}-error` : undefined}
          />
          <FieldContent>
            <FieldLabel
              htmlFor={`consent-${name}`}
              className="leading-snug font-normal"
            >
              {label}
            </FieldLabel>
            <FieldDescription>{description}</FieldDescription>
            <FieldError id={`consent-${name}-error`} errors={[error]} />
          </FieldContent>
        </Field>
      )}
    />
  )
}

export function CheckoutStep({
  quote,
  lines,
  promoCode,
  appliedPromo,
  onPromoCodeChange,
  onApplyPromo,
  onClearPromo,
  onEditParticipant,
  onContinue,
}: {
  quote: OrderQuoteState
  lines: OrderLine[]
  promoCode: string
  appliedPromo: string | null
  onPromoCodeChange: (value: string) => void
  onApplyPromo: () => void
  onClearPromo: () => void
  onEditParticipant: (index: number) => void
  onContinue: () => void
}) {
  const {
    control,
    register,
    formState: { errors },
  } = useFormContext<RegistrationValues>()

  const total = lines.reduce((sum, line) => sum + line.fee, 0)
  const promoInvalid = Boolean(quote.data?.promo && !quote.data.promo.valid)
  const appliedDiscount = quote.data?.promo?.valid
    ? (quote.data.promo.discountAmount ?? 0)
    : 0

  return (
    <div className="flex flex-col gap-4">
      <Card size="sm">
        <CardHeader>
          <CardTitle>Your order</CardTitle>
          <CardDescription>
            {lines.length} {lines.length === 1 ? "participant" : "participants"}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <OrderSummaryLines lines={lines} onEdit={onEditParticipant} />
          {quote.isLoading ? (
            <QuotePending />
          ) : quote.data ? (
            <OrderQuoteBreakdown quote={quote.data} />
          ) : (
            <OrderTotal
              total={total}
              isEstimate
              note="The final total, including fees and any discount, is confirmed when you create the order."
            />
          )}
        </CardContent>
      </Card>

      <Card size="sm">
        <CardHeader>
          <CardTitle>Promo code</CardTitle>
          <CardDescription>
            Apply a code before paying. One code per order.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          <div className="flex gap-2">
            <Input
              value={promoCode}
              onChange={(event) =>
                onPromoCodeChange(event.target.value.toUpperCase())
              }
              placeholder="EARLY10"
              maxLength={64}
              className="h-11 sm:h-8"
              aria-label="Promo code"
            />
            <Button
              type="button"
              variant="outline"
              className="h-11 sm:h-8"
              onClick={onApplyPromo}
              disabled={!promoCode.trim()}
            >
              Apply
            </Button>
            {appliedPromo ? (
              <Button
                type="button"
                variant="ghost"
                className="h-11 sm:h-8"
                onClick={onClearPromo}
              >
                Clear
              </Button>
            ) : null}
          </div>
          {quote.isLoading && appliedPromo ? (
            <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
              Checking code…
            </p>
          ) : null}
          {!quote.isLoading && promoInvalid ? (
            <p className="text-sm text-destructive">
              {quote.data?.promo?.message ?? "This code cannot be used."}
            </p>
          ) : null}
          {!quote.isLoading && appliedPromo && appliedDiscount > 0 ? (
            <p className="text-sm text-emerald-600">
              Code {appliedPromo} applied — saving{" "}
              {formatCurrency(appliedDiscount)}.
            </p>
          ) : null}
          {quote.error ? (
            <p className="text-sm text-destructive">{quote.error}</p>
          ) : null}
        </CardContent>
      </Card>

      <Card size="sm">
        <CardHeader>
          <CardTitle>Contact details</CardTitle>
          <CardDescription>
            We'll use this for the confirmation and race-day updates.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <FieldGroup>
            <Field data-invalid={errors.contact?.email ? true : undefined}>
              <FieldLabel htmlFor="contact-email">Email</FieldLabel>
              <Input
                id="contact-email"
                className="h-11 scroll-mb-32 sm:h-8"
                type="email"
                maxLength={254}
                autoComplete="email"
                aria-invalid={Boolean(errors.contact?.email)}
                aria-describedby={
                  errors.contact?.email ? "contact-email-error" : undefined
                }
                {...register("contact.email")}
              />
              <FieldError
                id="contact-email-error"
                errors={[errors.contact?.email]}
              />
            </Field>

            <Field data-invalid={errors.contact?.phone ? true : undefined}>
              <FieldLabel htmlFor="contact-phone">Phone</FieldLabel>
              <Input
                id="contact-phone"
                className="h-11 scroll-mb-32 sm:h-8"
                type="tel"
                inputMode="tel"
                maxLength={30}
                autoComplete="tel"
                aria-invalid={Boolean(errors.contact?.phone)}
                aria-describedby={
                  errors.contact?.phone ? "contact-phone-error" : undefined
                }
                {...register("contact.phone")}
              />
              <FieldDescription>Include your country code.</FieldDescription>
              <FieldError
                id="contact-phone-error"
                errors={[errors.contact?.phone]}
              />
            </Field>
          </FieldGroup>
        </CardContent>
      </Card>

      <Card size="sm">
        <CardHeader>
          <CardTitle>Consent</CardTitle>
          <CardDescription>
            Everyone in this order is covered by these confirmations.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <FieldGroup>
            {CONSENT_STATEMENTS.map((statement) => (
              <ConsentField
                key={statement.name}
                name={statement.name}
                label={statement.label}
                description={statement.description}
              />
            ))}

            <Controller
              control={control}
              name="consents.updates"
              render={({ field }) => (
                <Field orientation="horizontal">
                  <Checkbox
                    id="consent-updates"
                    checked={field.value}
                    onCheckedChange={(checked) =>
                      field.onChange(Boolean(checked))
                    }
                  />
                  <FieldContent>
                    <FieldLabel
                      htmlFor="consent-updates"
                      className="leading-snug font-normal"
                    >
                      Send me event updates and photos (optional).
                    </FieldLabel>
                  </FieldContent>
                </Field>
              )}
            />
          </FieldGroup>
        </CardContent>
      </Card>

      <Button
        type="button"
        className="h-11 w-full"
        onClick={onContinue}
        disabled={quote.isLoading || promoInvalid}
      >
        Continue to payment
      </Button>
      <p className="text-center text-xs text-muted-foreground">
        You'll review the payment step next. The final total is confirmed by the
        server when you create the order.
      </p>
    </div>
  )
}
