import { compressImage } from "@/lib/compressImage"
import { supabase } from "@/lib/supabaseClient"

export const COMMUNITY_NOTE_IMAGES_BUCKET = "community-note-images"
export const MAX_NOTE_PHOTOS = 3
export const NOTE_PHOTO_CACHE_CONTROL = "31536000"

const ALLOWED_TYPES = ["image/jpeg", "image/jpg", "image/png"]

export type NotePhotoDraft =
  | { key: string; kind: "existing"; id: string; storage_path: string }
  | { key: string; kind: "local"; file: File; previewUrl: string }

export function storageImageUrl(
  path: string,
  opts?: { width?: number; quality?: number }
): string {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "")
  if (!base || !path) return ""

  const encoded = path.split("/").filter(Boolean).map(encodeURIComponent).join("/")
  if (!opts?.width) {
    return `${base}/storage/v1/object/public/${COMMUNITY_NOTE_IMAGES_BUCKET}/${encoded}`
  }

  const url = new URL(
    `${base}/storage/v1/render/image/public/${COMMUNITY_NOTE_IMAGES_BUCKET}/${encoded}`
  )
  url.searchParams.set("width", String(opts.width))
  url.searchParams.set("quality", String(opts.quality ?? 70))
  url.searchParams.set("resize", "contain")
  return url.toString()
}

export function notePhotoThumbUrl(path: string) {
  return storageImageUrl(path, { width: 800, quality: 65 })
}

export function notePhotoLightboxUrl(path: string) {
  return storageImageUrl(path, { width: 1200, quality: 70 })
}

export function validateNotePhotoFile(file: File): string | null {
  if (file.size > 5 * 1024 * 1024) return "Images must be smaller than 5MB"
  if (!ALLOWED_TYPES.includes(file.type)) return "Please select a JPG or PNG file"
  return null
}

export function draftsFromImages(
  images?: { id: string; storage_path: string }[]
): NotePhotoDraft[] {
  return (images ?? []).map((image) => ({
    key: image.id,
    kind: "existing" as const,
    id: image.id,
    storage_path: image.storage_path,
  }))
}

export function revokePhotoDrafts(drafts: NotePhotoDraft[]) {
  for (const draft of drafts) {
    if (draft.kind === "local") URL.revokeObjectURL(draft.previewUrl)
  }
}

export async function uploadCommunityNoteImage(
  userId: string,
  file: File,
  index: number
): Promise<string> {
  const compressed = await compressImage(file)
  const fileName = `${userId}/${Date.now()}-${index}.jpg`
  const { error } = await supabase.storage
    .from(COMMUNITY_NOTE_IMAGES_BUCKET)
    .upload(fileName, compressed, {
      cacheControl: NOTE_PHOTO_CACHE_CONTROL,
      upsert: false,
      contentType: "image/jpeg",
    })
  if (error) throw new Error(error.message)
  return fileName
}

export async function removeCommunityNoteImages(paths: string[]) {
  const unique = [...new Set(paths.filter(Boolean))]
  if (unique.length === 0) return
  const { error } = await supabase.storage
    .from(COMMUNITY_NOTE_IMAGES_BUCKET)
    .remove(unique)
  if (error) {
    console.error("Failed to remove community note images:", error)
  }
}

export async function saveNotePhotoDrafts(
  noteId: string,
  userId: string,
  drafts: NotePhotoDraft[],
  previousPaths: string[] = []
) {
  const limited = drafts.slice(0, MAX_NOTE_PHOTOS)
  if (limited.length === 0 && previousPaths.length === 0) return

  const finalPaths: string[] = []

  for (let i = 0; i < limited.length; i++) {
    const draft = limited[i]
    if (draft.kind === "existing") {
      finalPaths.push(draft.storage_path)
    } else {
      finalPaths.push(await uploadCommunityNoteImage(userId, draft.file, i))
    }
  }

  if (finalPaths.length > 0) {
    const { error: upsertError } = await supabase.from("community_note_images").upsert(
      finalPaths.map((storage_path, position) => ({
        note_id: noteId,
        storage_path,
        position,
      })),
      { onConflict: "note_id,position" }
    )
    if (upsertError) throw new Error(upsertError.message)
  }

  let deleteQuery = supabase.from("community_note_images").delete().eq("note_id", noteId)
  if (finalPaths.length > 0) {
    deleteQuery = deleteQuery.gt("position", finalPaths.length - 1)
  }
  const { error: deleteError } = await deleteQuery
  if (deleteError) throw new Error(deleteError.message)

  await removeCommunityNoteImages(previousPaths.filter((path) => !finalPaths.includes(path)))
}
