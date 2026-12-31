"use client"

import { createContext, useContext, type ReactNode } from "react"
import type { ListingKind } from "@/components/place-detail/listingEdits"

const PLACE_THEME = {
  store: {
    link: "text-rose-600 underline underline-offset-2 hover:text-rose-700",
    crumb: "font-normal text-rose-600 no-underline underline-offset-2 hover:underline focus-visible:underline rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600",
    hoverText: "hover:text-rose-600",
    saveHover: "hover:bg-rose-50 hover:text-rose-600",
    button: "bg-rose-500 text-white hover:bg-rose-600",
    avatar: "from-rose-100 to-pink-100 text-rose-600",
    editHover: "hover:bg-rose-50 hover:text-rose-600",
  },
  library: {
    link: "text-blue-600 underline underline-offset-2 hover:text-blue-700",
    crumb: "font-normal text-blue-600 no-underline underline-offset-2 hover:underline focus-visible:underline rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600",
    hoverText: "hover:text-blue-600",
    saveHover: "hover:bg-blue-50 hover:text-blue-600",
    button: "bg-blue-500 text-white hover:bg-blue-600",
    avatar: "from-blue-100 to-sky-100 text-blue-600",
    editHover: "hover:bg-blue-50 hover:text-blue-600",
  },
  event: {
    link: "text-[#009035] underline underline-offset-2 hover:text-[#007a2a]",
    crumb: "font-normal text-[#009035] no-underline underline-offset-2 hover:underline focus-visible:underline rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#009035]",
    hoverText: "hover:text-[#009035]",
    saveHover: "hover:bg-green-50 hover:text-[#009035]",
    button: "bg-[#009035] text-white hover:bg-[#007a2a]",
    avatar: "from-green-100 to-emerald-100 text-[#009035]",
    editHover: "hover:bg-green-50 hover:text-[#009035]",
  },
} as const

type PlaceTheme = (typeof PLACE_THEME)[ListingKind]

const PlaceThemeContext = createContext<PlaceTheme>(PLACE_THEME.store)

export function PlaceThemeProvider({
  kind,
  children,
}: {
  kind: ListingKind
  children: ReactNode
}) {
  return <PlaceThemeContext.Provider value={PLACE_THEME[kind]}>{children}</PlaceThemeContext.Provider>
}

export function usePlaceTheme() {
  return useContext(PlaceThemeContext)
}
