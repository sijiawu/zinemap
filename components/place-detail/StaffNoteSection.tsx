"use client"

import type { FormEvent } from "react"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { CommunityNote } from "@/lib/types"
import { CommunityNoteCard } from "@/components/place-detail/CommunityNoteCard"
import { NotePhotoPicker } from "@/components/place-detail/NotePhotoPicker"
import type { NotePhotoDraft } from "@/lib/communityNoteImages"
import { cn } from "@/lib/utils"
import { usePlaceTheme } from "@/components/place-detail/placeTheme"

export function StaffNoteSection({
  title,
  note,
  userId,
  editing,
  editText,
  editError,
  onEditTextChange,
  onUpdate,
  onCancelEdit,
  onEdit,
  onDelete,
  editPhotos,
  onEditPhotosChange,
}: {
  title: string
  note: CommunityNote
  userId?: string | null
  editing: boolean
  editText: string
  editError: string | null
  onEditTextChange: (value: string) => void
  onUpdate: (event: FormEvent) => void
  onCancelEdit: () => void
  onEdit: () => void
  onDelete: () => void
  editPhotos: NotePhotoDraft[]
  onEditPhotosChange: (photos: NotePhotoDraft[]) => void
}) {
  const theme = usePlaceTheme()
  return (
    <section className="mb-5">
      <h2 className="mb-3 text-xl font-semibold text-stone-800">{title}</h2>
      {editing ? (
        <article className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
          <form className="space-y-3" onSubmit={onUpdate}>
            <Label htmlFor="staff-note-edit" className="text-sm font-medium text-stone-700">
              Your Note *
            </Label>
            <Textarea
              id="staff-note-edit"
              value={editText}
              onChange={(event) => onEditTextChange(event.target.value)}
              className="mt-1 min-h-[120px]"
              maxLength={1000}
              required
            />
            <NotePhotoPicker photos={editPhotos} onChange={onEditPhotosChange} />
            {editError ? <p className="text-sm text-red-600">{editError}</p> : null}
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onCancelEdit}
                className="border-stone-300 text-stone-700 hover:bg-stone-50"
              >
                Cancel
              </Button>
              <Button type="submit" size="sm" className={cn("font-gloria text-white", theme.button)}>
                Save Changes
              </Button>
            </div>
          </form>
        </article>
      ) : (
        <CommunityNoteCard
          note={note}
          canManage={Boolean(userId && note.user_id === userId)}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      )}
    </section>
  )
}
