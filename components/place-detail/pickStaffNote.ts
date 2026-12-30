import { CommunityNote } from "@/lib/types"

function staffIdSet(staffUserId: string | Iterable<string> | null | undefined) {
  if (!staffUserId) return new Set<string>()
  if (typeof staffUserId === "string") return new Set([staffUserId])
  return new Set(staffUserId)
}

export function pickStaffNote(
  transformedNotes: CommunityNote[],
  staffUserId: string | Iterable<string> | null
): { staffNote: CommunityNote | null; communityNotes: CommunityNote[] } {
  const ids = staffIdSet(staffUserId)
  if (ids.size === 0) {
    return { staffNote: null, communityNotes: transformedNotes }
  }

  const matching = transformedNotes.filter(
    (note) => !note.anonymous && note.user_id && ids.has(note.user_id) && note.text?.trim()
  )
  if (matching.length === 0) {
    return { staffNote: null, communityNotes: transformedNotes }
  }

  const staffNote = matching.reduce((latest, note) =>
    Date.parse(note.submitted_at) > Date.parse(latest.submitted_at) ? note : latest
  )

  return {
    staffNote,
    communityNotes: transformedNotes.filter((note) => note.id !== staffNote.id),
  }
}
