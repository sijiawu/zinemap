"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import Link from "next/link"
import { Check, Link2, MapPin } from "lucide-react"
import { SaveButton } from "@/components/SaveButton"
import { Button } from "@/components/ui/button"
import { useToast } from "@/hooks/use-toast"
import { cn } from "@/lib/utils"
import type { ListingKind } from "@/components/place-detail/listingEdits"
import { PlaceThemeProvider, usePlaceTheme } from "@/components/place-detail/placeTheme"

export function PlaceDetailLayout({
  kind,
  crumb,
  ident,
  visit,
  children,
}: {
  kind: ListingKind
  crumb: ReactNode
  ident: ReactNode
  visit: ReactNode
  children: ReactNode
}) {
  return (
    <PlaceThemeProvider kind={kind}>
      <div className="min-h-screen bg-stone-50 font-serif">
        <div className="mx-auto max-w-[1100px] px-4 pb-14 pt-6">
          {crumb}
          <div className="grid items-start gap-y-5 md:grid-cols-[minmax(0,65fr)_minmax(0,35fr)] md:gap-x-12">
            <div className="min-w-0">
              {ident}
              <div className="mt-5">{children}</div>
            </div>
            <aside className="min-w-0 text-sm text-stone-600">{visit}</aside>
          </div>
        </div>
      </div>
    </PlaceThemeProvider>
  )
}

export function PlaceCrumb({
  href,
  label,
  name,
}: {
  href: string
  label: string
  name: string
}) {
  const theme = usePlaceTheme()
  return (
    <nav aria-label="Breadcrumb" className="mb-4 text-sm">
      <Link href="/map" className={theme.crumb}>
        Map
      </Link>
      <span className="px-1.5 text-stone-400">›</span>
      <Link href={href} className={theme.crumb}>
        {label}
      </Link>
      <span className="px-1.5 text-stone-400">›</span>
      <span className="text-stone-500" aria-current="page">
        {name}
      </span>
    </nav>
  )
}

export function PlaceIdent({
  name,
  location,
  typePills,
  save,
  poster,
  meta,
  actions,
}: {
  name: string
  location: string
  typePills?: ReactNode
  save: ReactNode
  poster?: ReactNode
  meta?: ReactNode
  actions?: ReactNode
}) {
  return (
    <div
      className={cn(
        "min-w-0",
        poster && "flex flex-col items-start gap-3.5 sm:flex-row sm:gap-6"
      )}
    >
      {poster ? <div className="w-40 shrink-0 sm:w-48">{poster}</div> : null}
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h1 className="mb-1 text-2xl font-semibold leading-tight text-stone-800">{name}</h1>
            <p className="mb-2 flex items-start gap-1.5 text-stone-600">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{location}</span>
            </p>
            {typePills}
            {meta}
          </div>
          <div className="flex shrink-0 items-center">
            {save}
            <PlaceCopyLinkButton />
          </div>
        </div>
        {actions ? <div className="mt-3">{actions}</div> : null}
      </div>
    </div>
  )
}

export function PlaceSaveButton({
  entityType,
  entityId,
}: {
  entityType: "store" | "library" | "event"
  entityId: string
}) {
  const theme = usePlaceTheme()
  return (
    <SaveButton
      entityType={entityType}
      entityId={entityId}
      variant="ghost"
      size="icon"
      showLabel={false}
      className={cn("h-8 w-8 shrink-0 text-stone-500", theme.saveHover)}
    />
  )
}

function PlaceCopyLinkButton() {
  const theme = usePlaceTheme()
  const { toast } = useToast()
  const [copied, setCopied] = useState(false)
  const resetTimer = useRef<number>()

  useEffect(() => {
    return () => {
      if (resetTimer.current) window.clearTimeout(resetTimer.current)
    }
  }, [])

  const handleClick = async () => {
    const url = `${window.location.origin}${window.location.pathname}`
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      toast({ title: "Link copied" })
      if (resetTimer.current) window.clearTimeout(resetTimer.current)
      resetTimer.current = window.setTimeout(() => setCopied(false), 2000)
    } catch {
      toast({
        title: "Couldn't copy link",
        variant: "destructive",
      })
    }
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label={copied ? "Link copied" : "Copy listing link"}
      onClick={handleClick}
      className={cn("h-8 w-8 shrink-0 text-stone-500", theme.saveHover)}
    >
      {copied ? <Check className="h-4 w-4" /> : <Link2 className="h-4 w-4" />}
    </Button>
  )
}
