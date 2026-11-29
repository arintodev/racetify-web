import Image from "next/image"
import Link from "next/link"

import { cn } from "@workspace/ui/lib/utils"

export function Brand({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      className={cn("flex items-center gap-2.5", className)}
      aria-label="Racetify home"
    >
      <Image
        src="/logo.png"
        alt=""
        width={200}
        height={200}
        className="size-8"
      />
      <span className="text-lg font-semibold tracking-tight">Racetify</span>
    </Link>
  )
}
