"use client"

import type { FormEvent, ReactNode } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { CommunityNote } from "@/lib/types"
import { CommunityNoteCard } from "@/components/place-detail/CommunityNoteCard"
import { NotePhotoPicker } from "@/components/place-detail/NotePhotoPicker"
import type { NotePhotoDraft } from "@/lib/communityNoteImages"
import { cn } from "@/lib/utils"
import { usePlaceTheme } from "@/components/place-detail/placeTheme"

type NoteExtraField = {
  id: string
  label: string
  checked: boolean
  onCheckedChange: (checked: boolean) => void
}

export function CommunityNotesSection({
  notes,
  userId,
  loginHref,
  badgeForNote,
  extraCreate,
  extraEdit,
  showNoteForm,
  onShowNoteForm,
  noteText,
  onNoteTextChange,
  isAnonymous,
  onAnonymousChange,
  noteError,
  noteSubmitted,
  userHasNote,
  onSubmit,
  onCancelCreate,
  editingNote,
  editText,
  onEditTextChange,
  editAnonymous,
  onEditAnonymousChange,
  editError,
  onUpdate,
  onCancelEdit,
  onEdit,
  onDelete,
  createPhotos,
  onCreatePhotosChange,
  editPhotos,
  onEditPhotosChange,
}: {
  notes: CommunityNote[]
  userId?: string | null
  loginHref: string
  badgeForNote?: (note: CommunityNote) => ReactNode
  extraCreate?: NoteExtraField
  extraEdit?: NoteExtraField
  showNoteForm: boolean
  onShowNoteForm: () => void
  noteText: string
  onNoteTextChange: (value: string) => void
  isAnonymous: boolean
  onAnonymousChange: (value: boolean) => void
  noteError: string | null
  noteSubmitted: boolean
  userHasNote: boolean
  onSubmit: (event: FormEvent) => void
  onCancelCreate: () => void
  editingNote: CommunityNote | null
  editText: string
  onEditTextChange: (value: string) => void
  editAnonymous: boolean
  onEditAnonymousChange: (value: boolean) => void
  editError: string | null
  onUpdate: (event: FormEvent) => void
  onCancelEdit: () => void
  onEdit: (note: CommunityNote) => void
  onDelete: (note: CommunityNote) => void
  createPhotos: NotePhotoDraft[]
  onCreatePhotosChange: (photos: NotePhotoDraft[]) => void
  editPhotos: NotePhotoDraft[]
  onEditPhotosChange: (photos: NotePhotoDraft[]) => void
}) {
  return (
    <section>
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="m-0 text-xl font-semibold text-stone-800">Community notes</h2>
        {!noteSubmitted && !userHasNote && !showNoteForm ? (
          userId ? (
            <button
              type="button"
              onClick={onShowNoteForm}
              className="inline-flex items-center rounded-md border border-stone-300 bg-white px-3 py-1.5 text-sm font-medium text-stone-700 hover:bg-stone-50"
            >
              Add a note
            </button>
          ) : (
            <Link
              href={loginHref}
              className="inline-flex items-center rounded-md border border-stone-300 bg-white px-3 py-1.5 text-sm font-medium text-stone-700 no-underline hover:bg-stone-50 hover:text-stone-800"
            >
              Add a note
            </Link>
          )
        ) : null}
      </div>

      {notes.length > 0 ? (
        <div className="mb-6 space-y-4">
          {notes.map((note) =>
            editingNote?.id === note.id ? (
              <article key={note.id} className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
                <NoteForm
                  idPrefix="edit"
                  text={editText}
                  onTextChange={onEditTextChange}
                  anonymous={editAnonymous}
                  onAnonymousChange={onEditAnonymousChange}
                  extra={extraEdit}
                  error={editError}
                  photos={editPhotos}
                  onPhotosChange={onEditPhotosChange}
                  onSubmit={onUpdate}
                  onCancel={onCancelEdit}
                  submitLabel="Save Changes"
                />
              </article>
            ) : (
              <CommunityNoteCard
                key={note.id}
                note={note}
                badge={badgeForNote?.(note)}
                canManage={Boolean(userId && note.user_id === userId)}
                onEdit={() => onEdit(note)}
                onDelete={() => onDelete(note)}
              />
            )
          )}
        </div>
      ) : null}

      {noteSubmitted ? (
        <p className="text-sm text-stone-600">Thank you for sharing your experience.</p>
      ) : userHasNote ? (
        <p className="text-sm text-stone-600">
          You’ve already added a community note for this place. Feel free to edit it if anything’s changed.
        </p>
      ) : showNoteForm ? (
        <NoteForm
          idPrefix="create"
          text={noteText}
          onTextChange={onNoteTextChange}
          anonymous={isAnonymous}
          onAnonymousChange={onAnonymousChange}
          extra={extraCreate}
          error={noteError}
          photos={createPhotos}
          onPhotosChange={onCreatePhotosChange}
          onSubmit={onSubmit}
          onCancel={onCancelCreate}
          submitLabel="Save note"
          showLabel
        />
      ) : null}
    </section>
  )
}

function NoteForm({
  idPrefix,
  text,
  onTextChange,
  anonymous,
  onAnonymousChange,
  extra,
  error,
  photos,
  onPhotosChange,
  onSubmit,
  onCancel,
  submitLabel,
  showLabel,
}: {
  idPrefix: string
  text: string
  onTextChange: (value: string) => void
  anonymous: boolean
  onAnonymousChange: (value: boolean) => void
  extra?: NoteExtraField
  error: string | null
  photos: NotePhotoDraft[]
  onPhotosChange: (photos: NotePhotoDraft[]) => void
  onSubmit: (event: FormEvent) => void
  onCancel: () => void
  submitLabel: string
  showLabel?: boolean
}) {
  const theme = usePlaceTheme()
  return (
    <form className="space-y-3" onSubmit={onSubmit}>
      {showLabel ? (
        <Label htmlFor={`${idPrefix}-note-text`} className="text-sm font-medium text-stone-700">
          Write a community note
        </Label>
      ) : null}
      <Textarea
        id={`${idPrefix}-note-text`}
        value={text}
        onChange={(event) => onTextChange(event.target.value)}
        className="mt-1 min-h-[120px] bg-white"
        maxLength={1000}
        required
      />
      <div className="text-right text-xs text-stone-500">{text.length}/1000 characters</div>
      <NotePhotoPicker photos={photos} onChange={onPhotosChange} />
      <div className="flex flex-col items-end justify-end gap-3 sm:flex-row sm:flex-wrap">
        {extra ? (
          <div className="flex items-center space-x-2">
            <Checkbox
              id={extra.id}
              checked={extra.checked}
              onCheckedChange={(checked) => extra.onCheckedChange(Boolean(checked))}
            />
            <Label htmlFor={extra.id} className="text-sm text-stone-600">
              {extra.label}
            </Label>
          </div>
        ) : null}
        <div className="flex items-center space-x-2">
          <Checkbox
            id={`${idPrefix}-anonymous`}
            checked={anonymous}
            onCheckedChange={(checked) => onAnonymousChange(Boolean(checked))}
          />
          <Label htmlFor={`${idPrefix}-anonymous`} className="text-sm text-stone-600">
            Post anonymously
          </Label>
        </div>
      </div>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <div className="flex justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onCancel}
          className="border-stone-300 text-stone-700 hover:bg-stone-50"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          size="sm"
          className={cn("font-gloria text-white", theme.button)}
        >
          {submitLabel}
        </Button>
      </div>
    </form>
  )
}
