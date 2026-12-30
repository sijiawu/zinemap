"use client"

import type { ReactNode } from "react"
import Link from "next/link"
import { Edit, Trash2, User } from "lucide-react"
import { Button } from "@/components/ui/button"
import { CommunityNote } from "@/lib/types"
import { cn } from "@/lib/utils"
import { usePlaceTheme } from "@/components/place-detail/placeTheme"

export function CommunityNoteCard({
  note,
  badge,
  canManage,
  onEdit,
  onDelete,
}: {
  note: CommunityNote
  badge?: ReactNode
  canManage?: boolean
  onEdit?: () => void
  onDelete?: () => void
}) {
  const theme = usePlaceTheme()
  const named = !note.anonymous && note.user
  const profileHref = named
    ? `/profile/${note.user?.permalink || note.user?.id}`
    : null

  return (
    <article className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
      <header className="mb-3 flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-3">
          <span className={cn("flex h-8 w-8 shrink-0 overflow-hidden rounded-full bg-gradient-to-br", theme.avatar)}>
            {named && note.user?.profile_image && profileHref ? (
              <Link href={profileHref} className="block h-full w-full hover:opacity-80">
                <img
                  src={note.user.profile_image}
                  alt=""
                  className="h-full w-full object-cover"
                />
              </Link>
            ) : (
              <span className="flex h-full w-full items-center justify-center">
                <User className="h-4 w-4" />
              </span>
            )}
          </span>
          <div className="flex min-w-0 flex-wrap items-center gap-2 text-sm text-stone-600">
            {named ? (
              <span className="font-medium text-stone-800">
                {note.user?.permalink ? (
                  <Link
                    href={`/profile/${note.user.permalink}`}
                    className={cn("hover:underline", theme.hoverText)}
                  >
                    {note.user.display_name || "Anonymous"}
                  </Link>
                ) : (
                  note.user?.display_name || "Anonymous"
                )}
              </span>
            ) : (
              <span className="font-medium text-stone-600">Anonymous</span>
            )}
            <span className="text-stone-400" aria-hidden="true">
              |
            </span>
            <time className="rounded-full bg-stone-100 px-2 py-1 font-sans text-xs text-stone-600">
              {new Date(note.submitted_at).toLocaleDateString()}
            </time>
            {badge}
          </div>
        </div>
        {canManage ? (
          <div className="flex shrink-0 gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={onEdit}
              className={cn("text-stone-500", theme.editHover)}
            >
              <Edit className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={onDelete}
              className="text-red-500 hover:bg-red-50 hover:text-red-700"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ) : null}
      </header>
      <div className="min-w-0 pl-11">
        <p className="whitespace-pre-wrap leading-relaxed text-stone-700 [overflow-wrap:anywhere]">
          {note.text}
        </p>
      </div>
    </article>
  )
}
