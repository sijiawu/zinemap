import { Tag } from "@/lib/types"
import { getTagCategoryDisplay } from "@/lib/utils"
import { PlaceTagPills } from "@/components/place-detail/PlaceTagPills"

export function PlaceTermsList({
  title,
  groups,
}: {
  title: string
  groups: { category: string; tags: Tag[] }[]
}) {
  if (!groups.length) return null

  return (
    <section className="mb-5">
      <h2 className="mb-3 text-xl font-semibold text-stone-800">{title}</h2>
      <dl className="grid grid-cols-[9.5em_minmax(0,1fr)] items-center gap-x-3.5 gap-y-1.5">
        {groups.map((group) => (
          <div key={group.category} className="contents">
            <dt className="text-sm text-stone-500">{getTagCategoryDisplay(group.category)}</dt>
            <dd>
              <PlaceTagPills tags={group.tags} />
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
