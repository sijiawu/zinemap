"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import Link from "next/link"
import { Edit, Trash2, User } from "lucide-react"
import { Button } from "@/components/ui/button"
import { PhotoLightbox } from "@/components/PhotoLightbox"
import { CommunityNote, CommunityNoteImage } from "@/lib/types"
import {
  notePhotoLightboxUrl,
  notePhotoThumbUrl,
  storageImageUrl,
} from "@/lib/communityNoteImages"
import { autoLinkText, cn, formatDateReadable } from "@/lib/utils"
import { usePlaceTheme } from "@/components/place-detail/placeTheme"

const PHOTO_GAP = 6
const PHOTO_TARGET = 250
const PHOTO_SINGLE_MAX = 300
const PHOTO_MIN = 140

function justifyHeight(
  photos: { width: number; height: number }[],
  containerWidth: number,
  gap: number,
  target: number
) {
  if (!photos.length || containerWidth <= 0) return target
  const gaps = gap * Math.max(0, photos.length - 1)
  const sumAr = photos.reduce((sum, photo) => sum + photo.width / photo.height, 0)
  const fitHeight = Math.max(1, (containerWidth - gaps) / sumAr)
  let height = Math.min(fitHeight, target)
  if (photos.length === 1) {
    const ar = photos[0].width / photos[0].height
    height = Math.min(containerWidth / ar, PHOTO_SINGLE_MAX)
  }
  return Math.round(Math.min(Math.max(height, Math.min(PHOTO_MIN, fitHeight)), fitHeight))
}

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
  const images = note.images
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null)
  const lightboxImages = images.map((image) => ({
    src: notePhotoLightboxUrl(image.storage_path),
    alt: "Community note photo",
  }))

  return (
    <article className="min-w-0 rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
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
                    className={cn("font-medium", theme.link)}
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
              {formatDateReadable(note.submitted_at)}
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
      <div className="min-w-0 overflow-hidden pl-11">
        <p className="whitespace-pre-wrap break-words leading-relaxed text-stone-700 [overflow-wrap:anywhere] [&_a]:break-all">
          {autoLinkText(note.text)}
        </p>
        {images.length > 0 ? (
          <NotePhotoRow images={images} onOpen={setLightboxIndex} />
        ) : null}
      </div>
      {lightboxIndex != null && lightboxImages[lightboxIndex] ? (
        <PhotoLightbox
          open
          onClose={() => setLightboxIndex(null)}
          images={lightboxImages}
          index={lightboxIndex}
          onIndexChange={setLightboxIndex}
        />
      ) : null}
    </article>
  )
}

function NotePhotoRow({
  images,
  onOpen,
}: {
  images: CommunityNoteImage[]
  onOpen: (index: number) => void
}) {
  const rowRef = useRef<HTMLDivElement>(null)
  const [dims, setDims] = useState<Record<string, { width: number; height: number }>>({})
  const [containerWidth, setContainerWidth] = useState(0)

  useEffect(() => {
    const row = rowRef.current
    if (!row || typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width ?? row.clientWidth
      setContainerWidth(width)
    })
    observer.observe(row)
    setContainerWidth(row.clientWidth)
    return () => observer.disconnect()
  }, [images.length])

  const photos = images
    .map((image) => dims[image.id])
    .filter((photo): photo is { width: number; height: number } => Boolean(photo))
  const rowH = justifyHeight(
    photos.length === images.length ? photos : [],
    containerWidth,
    PHOTO_GAP,
    PHOTO_TARGET
  )

  return (
    <div ref={rowRef} className="mt-3 flex w-full min-w-0 overflow-hidden" style={{ gap: PHOTO_GAP }}>
      {images.map((image, index) => {
        const size = dims[image.id]
        const ar = size ? size.width / size.height : 1
        return (
          <button
            key={image.id}
            type="button"
            onClick={() => onOpen(index)}
            className="block min-w-0 shrink-0 overflow-hidden rounded-lg border border-stone-200 bg-stone-50 hover:border-stone-400"
            style={{
              height: rowH,
              width: Math.min(rowH * ar, Math.max(0, containerWidth)),
              maxWidth: "100%",
              cursor: "zoom-in",
            }}
          >
            <img
              src={notePhotoThumbUrl(image.storage_path)}
              alt=""
              loading="lazy"
              decoding="async"
              className="pointer-events-none h-full w-full"
              style={{ objectFit: "fill" }}
              onLoad={(event) => {
                const img = event.currentTarget
                if (!img.naturalWidth || !img.naturalHeight) return
                setDims((prev) => {
                  const current = prev[image.id]
                  if (current?.width === img.naturalWidth && current?.height === img.naturalHeight) {
                    return prev
                  }
                  return {
                    ...prev,
                    [image.id]: { width: img.naturalWidth, height: img.naturalHeight },
                  }
                })
              }}
              onError={(event) => {
                event.currentTarget.onerror = null
                event.currentTarget.src = storageImageUrl(image.storage_path)
              }}
            />
          </button>
        )
      })}
    </div>
  )
}
