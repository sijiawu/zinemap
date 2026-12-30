"use client"

import Link from "next/link"
import { usePlaceTheme } from "@/components/place-detail/placeTheme"

export function SuggestEditCta({ suggestHref }: { suggestHref: string }) {
  const theme = usePlaceTheme()
  return (
    <p className="mb-0 border-b border-stone-200 pb-5 text-sm text-stone-600">
      Is anything outdated, incorrect, or missing? You can{" "}
      <Link href={suggestHref} className={theme.link}>
        suggest an edit
      </Link>{" "}
      to this listing.
    </p>
  )
}
