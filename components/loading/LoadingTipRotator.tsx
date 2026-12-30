"use client"

import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"

interface LoadingTipRotatorProps {
  tips: string[]
  className?: string
}

export function LoadingTipRotator({ tips, className }: LoadingTipRotatorProps) {
  const [tipIndex, setTipIndex] = useState(0)

  useEffect(() => {
    if (tips.length > 1) {
      setTipIndex(Math.floor(Math.random() * tips.length))
    }
  }, [tips])

  if (!tips.length) return null

  return (
    <div className={cn("w-full max-w-2xl", className)}>
      <p className="text-sm leading-relaxed text-stone-700 md:text-base">{tips[tipIndex]}</p>
    </div>
  )
}
