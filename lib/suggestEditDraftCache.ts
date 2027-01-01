"use client"

import { useEffect, useRef } from "react"

const drafts = new Map<string, unknown>()

export function suggestEditDraftKey(
  kind: "store" | "library" | "event",
  id: string
) {
  return `${kind}:${id}`
}

export function getSuggestEditDraft<T>(key: string): T | null {
  return (drafts.get(key) as T | undefined) ?? null
}

export function setSuggestEditDraft<T>(key: string, draft: T) {
  drafts.set(key, draft)
}

export function clearSuggestEditDraft(key: string) {
  drafts.delete(key)
}

export function usePersistSuggestEditDraft<T>(
  key: string,
  draft: T | null,
  shouldSave: boolean
) {
  const draftRef = useRef(draft)
  const shouldSaveRef = useRef(shouldSave)
  draftRef.current = draft
  shouldSaveRef.current = shouldSave

  useEffect(() => {
    if (shouldSave && draft) {
      setSuggestEditDraft(key, draft)
    }
  })

  useEffect(() => {
    return () => {
      if (shouldSaveRef.current && draftRef.current) {
        setSuggestEditDraft(key, draftRef.current)
      }
    }
  }, [key])
}
