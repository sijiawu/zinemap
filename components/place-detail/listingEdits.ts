import { supabase } from "@/lib/supabaseClient"
import { LIBRARY_TYPE_TAG_DETAILS, SHOP_TYPE_TAG_DETAILS } from "@/lib/utils"

export type ListingKind = "store" | "library" | "event"

const SHOP_TYPE_LABELS = new Set(SHOP_TYPE_TAG_DETAILS.map((tag) => tag.label.toLowerCase()))
const LIBRARY_TYPE_LABELS = new Set(LIBRARY_TYPE_TAG_DETAILS.map((tag) => tag.label.toLowerCase()))

function joinActions(parts: string[]) {
  if (!parts.length) return "updated this listing"
  if (parts.length === 1) return `updated ${parts[0]}`
  if (parts.length === 2) return `updated ${parts[0]} and ${parts[1]}`
  return `updated ${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`
}

function tagLabelsFromSummary(summary: string) {
  return [...summary.matchAll(/[+-]tags:\s*(.+)/gi)].flatMap((match) =>
    match[1].split(",").map((label) => label.trim().toLowerCase()).filter(Boolean)
  )
}

/** Short “updated X” line — field groups only, never the old/new dump. */
export function summarizeEditAction(summary: string | null | undefined, kind: ListingKind = "store") {
  if (!summary) return "updated this listing"
  const text = summary.toLowerCase()
  const parts: string[] = []

  if (/old name:|new name:/.test(text)) parts.push("name")
  if (/old venue name:|new venue name:/.test(text)) parts.push("venue")
  if (
    /old city:|new city:|old state:|new state:|old country:|new country:|old address:|new address:/.test(
      text
    )
  ) {
    parts.push("address")
  }
  if (/old email:|new email:|old website:|new website:|old social:|new social:/.test(text)) {
    parts.push("contact information")
  }
  if (/[+-]tags:/.test(text)) {
    if (kind === "event") {
      parts.push("tags")
    } else {
      const tagLabels = tagLabelsFromSummary(summary)
      if (kind === "library") {
        const hasType = tagLabels.some((label) => LIBRARY_TYPE_LABELS.has(label))
        const hasOther = tagLabels.some((label) => !LIBRARY_TYPE_LABELS.has(label))
        if (hasType) parts.push("library type")
        if (hasOther) parts.push("services")
        if (!hasType && !hasOther) parts.push("tags")
      } else {
        const hasType = tagLabels.some((label) => SHOP_TYPE_LABELS.has(label))
        const hasStocking = tagLabels.some((label) => !SHOP_TYPE_LABELS.has(label))
        if (hasType) parts.push("shop type")
        if (hasStocking) parts.push("stocking terms")
        if (!hasType && !hasStocking) parts.push("stocking terms")
      }
    }
  }
  if (/old notes:|new notes:/.test(text)) parts.push("notes")
  if (/old category:|new category:/.test(text)) parts.push("category")
  if (
    /old start date:|new start date:|old end date:|new end date:|old start time:|new start time:|old end time:|new end time:|old occurrence dates:|new occurrence dates:/.test(
      text
    )
  ) {
    parts.push("dates")
  }
  if (/old application deadline:|new application deadline:/.test(text)) {
    parts.push("application deadline")
  }
  if (/poster image/.test(text)) parts.push("poster")

  return joinActions(parts)
}

export type ListingEdit = {
  id: string
  created_at: string
  edit_summary: string | null
  user: { display_name: string | null; permalink: string | null } | null
}

export async function fetchListingEdits(filter: {
  column: "store_id" | "library_id" | "event_id"
  id: string
}): Promise<ListingEdit[]> {
  const { data, error } = await supabase
    .from("locale_edits")
    .select("id, user_id, created_at, edit_summary")
    .eq(filter.column, filter.id)
    .in("status", ["approved", "addressed"])
    .order("created_at", { ascending: false })

  if (error || !data?.length) {
    if (error) console.error("Failed to fetch listing edits:", error)
    return []
  }

  const userIds = [...new Set(data.map((row) => row.user_id).filter(Boolean))]
  let profiles: Record<string, { display_name: string | null; permalink: string | null }> = {}
  if (userIds.length > 0) {
    const { data: profileRows } = await supabase
      .from("profiles")
      .select("id, display_name, permalink")
      .in("id", userIds)
    if (profileRows) {
      profiles = Object.fromEntries(
        profileRows.map((profile) => [
          profile.id,
          { display_name: profile.display_name, permalink: profile.permalink },
        ])
      )
    }
  }

  return data.map((row) => ({
    id: row.id,
    created_at: row.created_at,
    edit_summary: row.edit_summary ?? null,
    user: row.user_id ? profiles[row.user_id] ?? null : null,
  }))
}
