"use client"

import { AtSign, Facebook, Globe, Instagram, Mail, Twitter } from "lucide-react"
import { usePlaceTheme } from "@/components/place-detail/placeTheme"

function displayUrl(url: string) {
  try {
    const parsed = new URL(url.startsWith("http") ? url : `https://${url}`)
    const host = parsed.hostname.replace(/^www\./, "")
    const rest = `${parsed.pathname}${parsed.search}${parsed.hash}`.replace(/\/+$/, "")
    return rest && rest !== "/" ? `${host}${rest}` : host
  } catch {
    return url.replace(/^https?:\/\//, "").replace(/^www\./, "")
  }
}

function socialLabel(social: string) {
  if (social.startsWith("@")) return social
  try {
    const parsed = new URL(social.startsWith("http") ? social : `https://${social}`)
    if (parsed.hostname.includes("instagram.com")) {
      const handle = parsed.pathname.replace(/\/+$/, "").split("/").filter(Boolean)[0]
      return handle ? `@${handle}` : displayUrl(social)
    }
    return displayUrl(social)
  } catch {
    return social
  }
}

function socialHref(social: string) {
  if (social.startsWith("@")) return `https://instagram.com/${social.slice(1)}`
  return social.startsWith("http") ? social : `https://${social}`
}

function socialHost(social: string) {
  try {
    return new URL(socialHref(social)).hostname.replace(/^www\./, "")
  } catch {
    return ""
  }
}

function SocialGlyph({ social }: { social: string }) {
  const iconClass = "mr-1.5 mt-0.5 h-4 w-4 shrink-0"
  const host = socialHost(social)
  if (social.startsWith("@") || host.includes("instagram.com")) {
    return <Instagram className={iconClass} />
  }
  if (host.includes("facebook.com") || host.includes("fb.com")) {
    return <Facebook className={iconClass} />
  }
  if (host.includes("twitter.com") || host.includes("x.com")) {
    return <Twitter className={iconClass} />
  }
  return <AtSign className={iconClass} />
}

export function VisitFacts({
  venue,
  address,
  city,
  state,
  country,
  website,
  email,
  social,
}: {
  venue?: string | null
  address?: string | null
  city?: string | null
  state?: string | null
  country?: string | null
  website?: string | null
  email?: string | null
  social?: string | null
}) {
  const theme = usePlaceTheme()
  const location = [city, state, country].filter(Boolean).join(", ")
  const destination = address
    ? [address, venue, location].filter(Boolean).join(", ")
    : ""
  const hasStreet = Boolean(address || venue)

  return (
    <div className="space-y-1 text-sm text-stone-600">
      {venue ? <p className="font-medium text-stone-800">{venue}</p> : null}
      {address ? (
        <p>
          {address}
          {location ? (
            <>
              <br />
              {location}
            </>
          ) : null}
        </p>
      ) : null}
      {hasStreet && destination ? (
        <p className="!mt-2 mb-3">
          <a
            href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`}
            className={theme.link}
            target="_blank"
            rel="noopener noreferrer"
          >
            Directions
          </a>
        </p>
      ) : null}
      {website ? (
        <p className="flex items-start">
          <Globe className="mr-1.5 mt-0.5 h-4 w-4 shrink-0" />
          <a
            href={website.startsWith("http") ? website : `https://${website}`}
            target="_blank"
            rel="noopener noreferrer"
            className={`${theme.link} [overflow-wrap:anywhere]`}
          >
            {displayUrl(website)}
          </a>
        </p>
      ) : null}
      {email ? (
        <p className="flex items-start">
          <Mail className="mr-1.5 mt-0.5 h-4 w-4 shrink-0" />
          <a
            href={`mailto:${email}`}
            className={`${theme.link} [overflow-wrap:anywhere]`}
          >
            {email}
          </a>
        </p>
      ) : null}
      {social ? (
        <p className="flex items-start">
          <SocialGlyph social={social} />
          <a
            href={socialHref(social)}
            target="_blank"
            rel="noopener noreferrer"
            className={`${theme.link} [overflow-wrap:anywhere]`}
          >
            {socialLabel(social)}
          </a>
        </p>
      ) : null}
    </div>
  )
}
