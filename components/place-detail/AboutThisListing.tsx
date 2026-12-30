"use client"

import Link from "next/link"
import { HowDoesThisWorkHelp, SUGGEST_EDIT_HELP_PARAGRAPHS } from "@/components/HowDoesThisWorkModal"
import { PlacePill } from "@/components/place-detail/PlaceTagPills"
import {
  summarizeEditAction,
  type ListingEdit,
  type ListingKind,
} from "@/components/place-detail/listingEdits"
import { usePlaceTheme } from "@/components/place-detail/placeTheme"

function formatListingDate(value: string) {
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return value
  return parsed.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  })
}

function PersonLink({
  name,
  href,
}: {
  name: string
  href?: string | null
}) {
  const theme = usePlaceTheme()
  if (href) {
    return (
      <Link href={href} className={theme.link}>
        {name}
      </Link>
    )
  }
  return <>{name}</>
}

function EditRow({
  edit,
  kind,
}: {
  edit: ListingEdit
  kind: ListingKind
}) {
  return (
    <div>
      <p className="text-stone-500">{formatListingDate(edit.created_at)}</p>
      <p className="text-stone-800 [overflow-wrap:anywhere]">
        {edit.user?.display_name ? (
          <>
            <PersonLink
              name={edit.user.display_name}
              href={edit.user.permalink ? `/profile/${edit.user.permalink}` : null}
            />{" "}
          </>
        ) : null}
        {summarizeEditAction(edit.edit_summary, kind)}
      </p>
    </div>
  )
}

export function AboutThisListing({
  kind,
  status,
  createdAt,
  updatedAt,
  addedBy,
  edits,
  suggestHref,
}: {
  kind: ListingKind
  status?: string | null
  createdAt?: string | null
  updatedAt?: string | null
  addedBy?: { display_name: string | null; permalink: string | null } | null
  edits?: ListingEdit[]
  suggestHref: string
}) {
  const theme = usePlaceTheme()
  const created = createdAt ? formatListingDate(createdAt) : null
  const updated = updatedAt ? formatListingDate(updatedAt) : created
  const showCreated = Boolean(created && updated && created !== updated)
  const shown = (edits || []).slice(0, 3)
  const rest = (edits || []).slice(3)

  return (
    <section className="mt-5 border-t border-stone-200 pt-4 text-sm text-stone-600">
      <h2 className="mb-2 text-xl font-semibold text-stone-800">About this listing</h2>
      {status ? (
        <div className="mb-3">
          <PlacePill>{status}</PlacePill>
        </div>
      ) : null}
      <dl className="grid grid-cols-[9.5em_minmax(0,1fr)] items-baseline gap-x-3.5 gap-y-1">
        {updated ? (
          <>
            <dt className="text-stone-500">Last updated</dt>
            <dd className="text-stone-800">{updated}</dd>
          </>
        ) : null}
        {showCreated ? (
          <>
            <dt className="text-stone-500">Created</dt>
            <dd className="text-stone-800">{created}</dd>
          </>
        ) : null}
        {addedBy?.display_name ? (
          <>
            <dt className="text-stone-500">Added by</dt>
            <dd className="text-stone-800">
              <PersonLink
                name={addedBy.display_name}
                href={addedBy.permalink ? `/profile/${addedBy.permalink}` : null}
              />
            </dd>
          </>
        ) : null}
      </dl>
      {shown.length > 0 ? (
        <div className="mt-3 space-y-3">
          {shown.map((edit) => (
            <EditRow key={edit.id} edit={edit} kind={kind} />
          ))}
          {rest.length > 0 ? (
            <details>
              <summary className={`cursor-pointer ${theme.link}`}>
                View all edits
              </summary>
              <div className="mt-3 space-y-3">
                {rest.map((edit) => (
                  <EditRow key={edit.id} edit={edit} kind={kind} />
                ))}
              </div>
            </details>
          ) : null}
        </div>
      ) : null}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Link
          href={suggestHref}
          className="inline-flex items-center justify-center rounded-md border border-stone-300 bg-white px-3 py-1.5 text-sm font-medium text-stone-700 no-underline hover:bg-stone-50 hover:text-stone-800"
        >
          Suggest an edit
        </Link>
        <HowDoesThisWorkHelp paragraphs={SUGGEST_EDIT_HELP_PARAGRAPHS} />
      </div>
    </section>
  )
}
