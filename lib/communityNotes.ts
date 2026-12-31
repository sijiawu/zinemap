import { supabase } from "@/lib/supabaseClient"
import { CommunityNote, CommunityNoteImage } from "@/lib/types"
import {
  removeCommunityNoteImages,
  saveNotePhotoDrafts,
  type NotePhotoDraft,
} from "@/lib/communityNoteImages"

export const COMMUNITY_NOTE_SELECT = `
  id,
  store_id,
  library_id,
  event_id,
  user_id,
  text,
  anonymous,
  has_stocked_here,
  submitted_at,
  community_note_images ( id, storage_path, position )
`

const COMMUNITY_NOTE_SELECT_FALLBACK = `
  id,
  store_id,
  library_id,
  event_id,
  user_id,
  text,
  anonymous,
  has_stocked_here,
  submitted_at
`

type NoteFilter = {
  store_id?: string
  library_id?: string
  event_id?: string
}

function sortImages(images: CommunityNoteImage[] | null | undefined): CommunityNoteImage[] {
  return [...(images ?? [])].sort((a, b) => a.position - b.position)
}

export async function hydrateCommunityNotes(notesData: any[] | null): Promise<CommunityNote[]> {
  if (!notesData?.length) return []

  const userIds = notesData
    .filter((note) => note.user_id && !note.anonymous)
    .map((note) => note.user_id as string)

  let userProfiles: Record<string, CommunityNote["user"]> = {}
  if (userIds.length > 0) {
    const { data: profilesData } = await supabase
      .from("profiles")
      .select("id, display_name, permalink, profile_image")
      .in("id", userIds)

    if (profilesData) {
      userProfiles = profilesData.reduce((acc: Record<string, CommunityNote["user"]>, profile: any) => {
        acc[profile.id] = profile
        return acc
      }, {})
    }
  }

  return notesData.map((note) => ({
    id: note.id,
    store_id: note.store_id,
    library_id: note.library_id,
    event_id: note.event_id,
    user_id: note.user_id,
    text: note.text,
    anonymous: note.anonymous,
    has_stocked_here: note.has_stocked_here || false,
    submitted_at: note.submitted_at,
    images: sortImages(note.community_note_images),
    user: note.user_id && !note.anonymous ? userProfiles[note.user_id] : undefined,
  }))
}

export async function fetchCommunityNotes(filter: NoteFilter): Promise<{
  notes: CommunityNote[]
  error: { message: string } | null
}> {
  if (!filter.store_id && !filter.library_id && !filter.event_id) {
    return { notes: [], error: { message: "Missing listing filter" } }
  }

  let query = supabase
    .from("community_notes")
    .select(COMMUNITY_NOTE_SELECT)
    .order("submitted_at", { ascending: false })

  if (filter.store_id) query = query.eq("store_id", filter.store_id)
  if (filter.library_id) query = query.eq("library_id", filter.library_id)
  if (filter.event_id) query = query.eq("event_id", filter.event_id)

  const { data, error } = await query
  if (!error) return { notes: await hydrateCommunityNotes(data), error: null }

  let fallback = supabase
    .from("community_notes")
    .select(COMMUNITY_NOTE_SELECT_FALLBACK)
    .order("submitted_at", { ascending: false })
  if (filter.store_id) fallback = fallback.eq("store_id", filter.store_id)
  if (filter.library_id) fallback = fallback.eq("library_id", filter.library_id)
  if (filter.event_id) fallback = fallback.eq("event_id", filter.event_id)

  const fallbackResult = await fallback
  if (fallbackResult.error) return { notes: [], error }
  return { notes: await hydrateCommunityNotes(fallbackResult.data), error: null }
}

export async function persistNotePhotos(
  noteId: string,
  userId: string | null | undefined,
  drafts: NotePhotoDraft[],
  previousPaths: string[] = []
) {
  if (!userId) return
  await saveNotePhotoDrafts(noteId, userId, drafts, previousPaths)
}

export async function deleteNoteAndPhotos(note: CommunityNote, userId: string | null | undefined) {
  const paths = note.images.map((image) => image.storage_path)
  const { error } = await supabase
    .from("community_notes")
    .delete()
    .eq("id", note.id)
    .eq("user_id", userId)
  if (error) throw new Error(error.message)
  await removeCommunityNoteImages(paths)
}
