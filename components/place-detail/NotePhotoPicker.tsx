"use client"

import { useState } from "react"
import { ImageIcon, X } from "lucide-react"
import {
  MAX_NOTE_PHOTOS,
  notePhotoThumbUrl,
  storageImageUrl,
  validateNotePhotoFile,
  type NotePhotoDraft,
} from "@/lib/communityNoteImages"

export function NotePhotoPicker({
  photos,
  onChange,
  disabled,
  error,
}: {
  photos: NotePhotoDraft[]
  onChange: (photos: NotePhotoDraft[]) => void
  disabled?: boolean
  error?: string | null
}) {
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
      <p className="mb-2 text-sm font-medium text-stone-700">
        Photos <span className="font-normal text-stone-500">(optional, up to {MAX_NOTE_PHOTOS})</span>
      </p>
      <div className="flex flex-wrap gap-2">
        {photos.map((photo, index) => {
          const src =
            photo.kind === "local"
              ? photo.previewUrl
              : notePhotoThumbUrl(photo.storage_path)
          return (
            <div key={photo.key} className="relative h-20 w-20 overflow-hidden rounded-lg border border-stone-200">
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
                className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-white/90 text-stone-700 hover:bg-white"
                aria-label="Remove photo"
                disabled={disabled}
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          )
        })}
        {canAdd ? (
          <label className="flex h-20 w-20 cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-stone-300 text-stone-500 hover:border-stone-400 hover:text-stone-700">
            <ImageIcon className="h-5 w-5" />
            <span className="mt-1 text-[10px] leading-none">Add</span>
            <input
              type="file"
              accept="image/jpeg,image/png"
              multiple
              className="hidden"
              onChange={(event) => {
                addFiles(event.target.files)
                event.target.value = ""
              }}
            />
          </label>
        ) : null}
      </div>
      {error || localError ? (
        <p className="mt-2 text-sm text-red-600">{error || localError}</p>
      ) : null}
    </div>
  )
}
