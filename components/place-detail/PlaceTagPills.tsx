import type { ReactNode } from "react"
import { Tag } from "@/lib/types"
import { cn } from "@/lib/utils"

const pillClass =
  "inline-flex items-center rounded-full border border-stone-200 bg-stone-50 px-2.5 py-[0.125rem] text-xs font-semibold leading-tight text-stone-700"

export function PlaceTagPills({
  tags,
  className,
}: {
  tags: Pick<Tag, "id" | "label">[]
  className?: string
}) {
  if (!tags.length) return null

  return (
    <div className={cn("flex flex-wrap gap-1", className)}>
      {tags.map((tag) => (
        <span key={tag.id} className={pillClass}>
          {tag.label}
        </span>
      ))}
    </div>
  )
}

export function PlacePill({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return <span className={cn(pillClass, className)}>{children}</span>
}
