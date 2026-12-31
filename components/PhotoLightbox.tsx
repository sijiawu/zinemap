"use client"

import { useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"

const SWIPE_THRESHOLD = 40
const FOCUSABLE =
  'button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'

export type LightboxImage = { src: string; alt?: string }

export function PhotoLightbox({
  open,
  onClose,
  images,
  index = 0,
  onIndexChange,
}: {
  open: boolean
  onClose: () => void
  images: LightboxImage[]
  index?: number
  onIndexChange?: (index: number) => void
}) {
  const dialogRef = useRef<HTMLDivElement>(null)
  const closeBtnRef = useRef<HTMLButtonElement>(null)
  const restoreFocusRef = useRef<HTMLElement | null>(null)
  const [mounted, setMounted] = useState(false)

  const currentIndex = images.length
    ? Math.min(Math.max(index, 0), images.length - 1)
    : 0
  const current = images[currentIndex]
  const canNavigate = images.length > 1 && Boolean(onIndexChange)
  const pointerStart = useRef<{ x: number; y: number } | null>(null)
  const didSwipe = useRef(false)

  const go = (delta: number) => {
    if (!canNavigate || !onIndexChange) return
    onIndexChange((currentIndex + delta + images.length) % images.length)
  }

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!open || !mounted) return
    restoreFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const overflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    closeBtnRef.current?.focus()
    return () => {
      document.body.style.overflow = overflow
      restoreFocusRef.current?.focus()
    }
  }, [open, mounted])

  useEffect(() => {
    if (!open || !mounted) return

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault()
        onClose()
        return
      }
      if (event.key === "Tab") {
        const root = dialogRef.current
        if (!root) return
        const focusable = Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
          (el) => el.tabIndex !== -1
        )
        if (focusable.length === 0) {
          event.preventDefault()
          return
        }
        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        const active = document.activeElement
        if (event.shiftKey && (active === first || !root.contains(active))) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && (active === last || !root.contains(active))) {
          event.preventDefault()
          first.focus()
        }
        return
      }
      if (event.key === "ArrowRight") {
        if (!canNavigate) return
        event.preventDefault()
        onIndexChange?.((currentIndex + 1) % images.length)
      }
      if (event.key === "ArrowLeft") {
        if (!canNavigate) return
        event.preventDefault()
        onIndexChange?.((currentIndex - 1 + images.length) % images.length)
      }
    }

    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open, mounted, canNavigate, currentIndex, images.length, onClose, onIndexChange])

  if (!open || !current || !mounted) return null

  return createPortal(
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={current.alt || "Photograph"}
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
    >
      <div
        className="absolute inset-0 cursor-zoom-out bg-black/80"
        onClick={onClose}
        aria-hidden="true"
      />
      <button
        ref={closeBtnRef}
        onClick={onClose}
        className="absolute top-4 right-4 z-10 text-3xl font-bold leading-none text-white/80 hover:text-white"
        aria-label="Close"
      >
        ×
      </button>
      <img
        src={current.src}
        alt={current.alt ?? ""}
        draggable={false}
        className={`relative z-10 max-h-[90vh] max-w-full select-none rounded-lg object-contain shadow-2xl ${
          canNavigate ? "cursor-pointer" : "cursor-zoom-out"
        }`}
        onDragStart={(event) => event.preventDefault()}
        style={{ touchAction: canNavigate ? "none" : undefined }}
        onClick={(event) => {
          event.stopPropagation()
          if (!canNavigate) {
            onClose()
            return
          }
          if (didSwipe.current) {
            didSwipe.current = false
            return
          }
          const rect = event.currentTarget.getBoundingClientRect()
          go(event.clientX < rect.left + rect.width / 2 ? -1 : 1)
        }}
        onPointerDown={(event) => {
          if (!canNavigate) return
          didSwipe.current = false
          pointerStart.current = { x: event.clientX, y: event.clientY }
          event.currentTarget.setPointerCapture(event.pointerId)
        }}
        onPointerUp={(event) => {
          if (!canNavigate || !pointerStart.current) return
          const dx = event.clientX - pointerStart.current.x
          const dy = event.clientY - pointerStart.current.y
          pointerStart.current = null
          if (Math.abs(dx) >= SWIPE_THRESHOLD && Math.abs(dx) > Math.abs(dy)) {
            didSwipe.current = true
            go(dx < 0 ? 1 : -1)
          }
        }}
        onPointerCancel={() => {
          pointerStart.current = null
        }}
        onError={(event) => {
          const image = event.currentTarget
          if (image.src.includes("/render/image/public/")) {
            image.src = image.src
              .replace("/render/image/public/", "/object/public/")
              .replace(/\?.*$/, "")
          }
        }}
      />
    </div>,
    document.body
  )
}
