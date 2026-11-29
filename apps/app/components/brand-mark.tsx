import Image from "next/image"

import { cn } from "@workspace/ui/lib/utils"

export function BrandMark({
  className,
  showSubtitle = false,
}: {
  className?: string
  showSubtitle?: boolean
}) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <Image
        src="/logo.png"
        alt=""
        width={200}
        height={200}
        className="size-9"
        priority
      />
      <div className="leading-tight">
        <span className="text-lg font-semibold tracking-tight">Racetify</span>
        {showSubtitle ? (
          <span className="block text-xs text-muted-foreground">
            Race operations
          </span>
        ) : null}
      </div>
    </div>
  )
}
