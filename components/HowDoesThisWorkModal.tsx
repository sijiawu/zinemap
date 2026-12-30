"use client"

import { useState } from "react"
import { HelpCircle } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
interface HowDoesThisWorkModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title?: string
  paragraphs?: string[]
}

export const HOW_DOES_THIS_WORK_TITLE = "How does this work?"

const DROP_A_PIN_CONTENT = `ZineMap is a community-maintained map of spaces and events connected to zines and independent publishing.

The goal is to help people discover and connect with independent publishing communities around the world. Anyone is welcome to contribute.

If you know of a shop that carries zines, a library or archive with a zine collection, or an event that celebrates zines or small-press work, you can add it to the map. This includes spaces or events you run, places you’ve visited, or those identified through reliable public sources.

All listings can be updated, corrected, or removed upon request. Information on ZineMap is improved over time through community contributions, ongoing updates, and shared responsibility for accuracy.
`

export const SUGGEST_EDIT_HELP_PARAGRAPHS = [
  "ZineMap is community maintained. Anyone can suggest an edit, even if they didn’t originally add the listing.",
  "If something is missing, inaccurate or out of date, you can suggest changes based on your own experience or reliable public information.",
]

function HowDoesThisWorkBody({ paragraphs }: { paragraphs: string[] }) {
  return (
    <div className="text-stone-700 text-[15px] leading-[1.75] space-y-5 max-h-[70vh] overflow-y-auto pr-1 text-left">
      {paragraphs.map((para, i) => (
        <p key={i}>{para}</p>
      ))}
    </div>
  )
}

export function HowDoesThisWorkModal({
  open,
  onOpenChange,
  title = HOW_DOES_THIS_WORK_TITLE,
  paragraphs,
}: HowDoesThisWorkModalProps) {
  const body = paragraphs ?? DROP_A_PIN_CONTENT.split("\n\n").filter(Boolean)
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl font-sans">
        <DialogHeader>
          <DialogTitle className="font-semibold text-lg tracking-tight text-stone-800">{title}</DialogTitle>
        </DialogHeader>
        <HowDoesThisWorkBody paragraphs={body} />
      </DialogContent>
    </Dialog>
  )
}

/** Circled ? used beside Suggest an edit — same click-to-open modal as shop/library type. */
export function HowDoesThisWorkHelp({
  title = HOW_DOES_THIS_WORK_TITLE,
  paragraphs,
}: {
  title?: string
  paragraphs: string[]
}) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button
        type="button"
        aria-label={`Open ${title}`}
        onClick={() => setOpen(true)}
        className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-stone-300 text-stone-500 hover:bg-stone-100 hover:text-stone-700 transition-colors"
      >
        <HelpCircle className="h-3.5 w-3.5" />
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
          </DialogHeader>
          <div className="max-h-[70vh] space-y-4 overflow-y-auto pr-1">
            {paragraphs.map((para, i) => (
              <p key={i} className="text-sm leading-relaxed text-stone-600">
                {para}
              </p>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}

/** Link + modal combo to place under "Drop a pin" / add buttons */
export function HowDoesThisWorkLink({ className }: { className?: string }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`inline-flex items-center gap-1.5 text-sm font-medium text-stone-700 hover:text-stone-900 px-3 py-1.5 rounded-md hover:bg-stone-100 transition-colors border border-transparent hover:border-stone-200 ${className ?? ""}`}
      >
        <HelpCircle className="h-4 w-4 text-stone-500" />
        How does this work?
      </button>
      <HowDoesThisWorkModal open={open} onOpenChange={setOpen} />
    </>
  )
}
