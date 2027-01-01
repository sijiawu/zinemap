"use client"

import type { ReactNode } from "react"
import { useState } from "react"
import { ImageIcon, X } from "lucide-react"
import { Textarea } from "@/components/ui/textarea"
import {
  MAX_NOTE_PHOTOS,
  notePhotoThumbUrl,
  storageImageUrl,
  validateNotePhotoFile,
  type NotePhotoDraft,
} from "@/lib/communityNoteImages"
import { cn } from "@/lib/utils"
import { usePlaceTheme } from "@/components/place-detail/placeTheme"

export function NoteComposer({
  id,
  text,
  onTextChange,
  photos,
  onPhotosChange,
  required = true,
  placeholder,
}: {
  id: string
  text: string
  onTextChange: (value: string) => void
  photos: NotePhotoDraft[]
  onPhotosChange: (photos: NotePhotoDraft[]) => void
  required?: boolean
  placeholder?: string
}) {
  return (
    <div className="overflow-hidden rounded-lg border border-stone-300 bg-white">
      <Textarea
        id={id}
        value={text}
        onChange={(event) => onTextChange(event.target.value)}
        className="min-h-[120px] resize-none rounded-none border-0 bg-transparent px-3 py-3 shadow-none focus-visible:ring-0 focus-visible:ring-offset-0"
        maxLength={1000}
        required={required}
        placeholder={placeholder}
      />
      <NotePhotoPicker
        photos={photos}
        onChange={onPhotosChange}
        toolbarEnd={
          <span className="tabular-nums text-xs text-stone-500">
            {text.length}/1000
          </span>
        }
      />
    </div>
  )
}

export function NotePhotoPicker({
  photos,
  onChange,
  disabled,
  error,
  toolbarEnd,
}: {
  photos: NotePhotoDraft[]
  onChange: (photos: NotePhotoDraft[]) => void
  disabled?: boolean
  error?: string | null
  toolbarEnd?: ReactNode
}) {
  const theme = usePlaceTheme()
  const [localError, setLocalError] = useState<string | null>(null)
  const canAdd = photos.length < MAX_NOTE_PHOTOS && !disabled

  const addFiles = (fileList: FileList | null) => {
    if (!fileList || !canAdd) return
    const remaining = MAX_NOTE_PHOTOS - photos.length
    const next = [...photos]
    let fileError: string | null = null
    for (const file of Array.from(fileList).slice(0, remaining)) {
      const invalid = validateNotePhotoFile(file)
      if (invalid) {
        fileError = invalid
        continue
      }
      next.push({
        key: `${file.name}-${file.lastModified}-${Math.random()}`,
        kind: "local",
        file,
        previewUrl: URL.createObjectURL(file),
      })
    }
    setLocalError(fileError)
    onChange(next)
  }

  const removeAt = (index: number) => {
    const draft = photos[index]
    if (draft?.kind === "local") URL.revokeObjectURL(draft.previewUrl)
    onChange(photos.filter((_, i) => i !== index))
  }

  return (
    <div>
      {photos.length > 0 ? (
        <div className="flex flex-wrap gap-2 px-3 pb-2">
          {photos.map((photo, index) => {
            const src =
              photo.kind === "local"
                ? photo.previewUrl
                : notePhotoThumbUrl(photo.storage_path)
            return (
              <div
                key={photo.key}
                className="relative h-16 w-16 overflow-hidden rounded-lg border border-stone-200"
              >
                <img
                  src={src}
                  alt=""
                  className="h-full w-full object-cover"
                  onError={(event) => {
                    if (photo.kind === "existing") {
                      event.currentTarget.onerror = null
                      event.currentTarget.src = storageImageUrl(photo.storage_path)
                    }
                  }}
                />
                <button
                  type="button"
                  onClick={() => removeAt(index)}
                  className="absolute right-0.5 top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-white/90 text-stone-700 hover:bg-white"
                  aria-label="Remove photo"
                  disabled={disabled}
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            )
          })}
        </div>
      ) : null}
      {error || localError ? (
        <p className="px-3 pb-2 text-sm text-red-600">{error || localError}</p>
      ) : null}
      <div className="flex items-center justify-between gap-3 border-t border-stone-200 px-3 py-2">
        <label
          className={cn(
            "inline-flex items-center gap-1.5 text-sm font-medium",
            canAdd ? cn("cursor-pointer", theme.accent) : "cursor-not-allowed text-stone-400"
          )}
        >
          <ImageIcon className="h-4 w-4" />
          Add photos
          <span className="font-normal text-stone-400">
            {photos.length}/{MAX_NOTE_PHOTOS}
          </span>
          <input
            type="file"
            accept="image/jpeg,image/png"
            multiple
            className="hidden"
            disabled={!canAdd}
            onChange={(event) => {
              addFiles(event.target.files)
              event.target.value = ""
            }}
          />
        </label>
        {toolbarEnd}
      </div>
    </div>
  )
}
