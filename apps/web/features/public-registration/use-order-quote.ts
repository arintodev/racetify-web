"use client"

import * as React from "react"

import type { Schemas } from "@workspace/api-client"

import { getBrowserApi } from "@/lib/api/browser"

export type OrderQuoteState = {
  data: Schemas["OrderQuoteDto"] | null
  isLoading: boolean
  error: string | null
}

export type QuoteItemSelection = {
  raceId: string
  categoryId: string
}

/**
 * Prices the current participant selection on the server. The quote is advisory: order creation
 * always recomputes the totals under locks.
 */
export function useOrderQuote(
  eventSlug: string,
  items: QuoteItemSelection[],
  promoCode: string | null
): OrderQuoteState {
  const [state, setState] = React.useState<OrderQuoteState>({
    data: null,
    isLoading: false,
    error: null,
  })
  const requestKey = JSON.stringify({
    items: items.map((item) => ({
      raceId: item.raceId,
      categoryId: item.categoryId || null,
    })),
    promoCode: promoCode ?? null,
  })

  React.useEffect(() => {
    const parsed = JSON.parse(requestKey) as {
      items: { raceId: string; categoryId: string | null }[]
      promoCode: string | null
    }
    if (parsed.items.length === 0 || parsed.items.some((item) => !item.raceId)) {
      setState({ data: null, isLoading: false, error: null })
      return
    }

    let cancelled = false
    // Never keep a quote for a different participant or promo selection: the price is part of
    // what the buyer is agreeing to.
    setState({ data: null, isLoading: true, error: null })
    const timer = window.setTimeout(() => {
      void getBrowserApi()
        .request<Schemas["OrderQuoteDto"]>(
          `/v1/public/events/${eventSlug}/order-quote`,
          {
            method: "POST",
            body: {
              items: parsed.items,
              promoCode: parsed.promoCode ?? undefined,
            },
          }
        )
        .then((data) => {
          if (!cancelled) setState({ data, isLoading: false, error: null })
        })
        .catch((error: unknown) => {
          if (!cancelled) {
            setState({
              data: null,
              isLoading: false,
              error:
                error instanceof Error
                  ? error.message
                  : "Could not price the order.",
            })
          }
        })
    }, 250)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [eventSlug, requestKey])

  return state
}
