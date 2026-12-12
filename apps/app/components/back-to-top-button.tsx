"use client"

import * as React from "react"
import { ArrowUp } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

/**
 * Floating "back to top" control for long pages. It stays out of the way until the page has
 * scrolled past `threshold`, then returns to the top with smooth scrolling (instant when the user
 * prefers reduced motion).
 */
export function BackToTopButton({ threshold = 600 }: { threshold?: number }) {
  const [visible, setVisible] = React.useState(false)

  React.useEffect(() => {
    const update = () => setVisible(window.scrollY > threshold)
    update()
    window.addEventListener("scroll", update, { passive: true })
    return () => window.removeEventListener("scroll", update)
  }, [threshold])

  if (!visible) return null

  function scrollToTop() {
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion ? "auto" : "smooth",
    })
  }

  return (
    <Button
      type="button"
      variant="secondary"
      size="icon"
      aria-label="Back to top"
      title="Back to top"
      className="fixed right-4 bottom-4 z-40 rounded-full shadow-lg sm:right-6 sm:bottom-6"
      onClick={scrollToTop}
    >
      <ArrowUp aria-hidden="true" />
    </Button>
  )
}
