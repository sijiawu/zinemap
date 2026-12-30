"use client"

import { useEffect, useRef, useState } from "react"
import { Minus, Plus } from "lucide-react"
import "mapbox-gl/dist/mapbox-gl.css"
import { createPinMarker, PIN_COLORS, type LocationPinType } from "@/lib/mapPins"

export function PlaceMap({
  latitude,
  longitude,
  name,
  pinType,
  zoom = 14,
}: {
  latitude: number
  longitude: number
  name: string
  pinType: LocationPinType
  zoom?: number
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<import("mapbox-gl").Map | null>(null)
  const [mapReady, setMapReady] = useState(false)

  useEffect(() => {
    if (!containerRef.current) return
    let cancelled = false
    let marker: import("mapbox-gl").Marker | null = null

    const init = async () => {
      const mapboxgl = await import("mapbox-gl")
      if (cancelled || !containerRef.current) return

      const map = new mapboxgl.Map({
        container: containerRef.current,
        accessToken: process.env.NEXT_PUBLIC_MAPBOX_TOKEN,
        style: "mapbox://styles/mapbox/light-v11",
        center: [longitude, latitude],
        zoom,
        attributionControl: false,
        scrollZoom: false,
        boxZoom: false,
        dragRotate: false,
        pitchWithRotate: false,
        touchPitch: false,
        cooperativeGestures: true,
        renderWorldCopies: false,
      })
      map.addControl(new mapboxgl.AttributionControl({ compact: true }), "bottom-right")
      map.getContainer().classList.add("zinemap-compact-attribution")
      map.touchZoomRotate.disableRotation()
      map.scrollZoom.disable()

      const pin = document.createElement("div")
      pin.innerHTML = createPinMarker(PIN_COLORS[pinType], pinType, false)
      marker = new mapboxgl.Marker({ element: pin, anchor: "center" })
        .setLngLat([longitude, latitude])
        .addTo(map)

      map.on("load", () => {
        map.resize()
        map.setPitch(0)
        map.setBearing(0)
        if (!cancelled) setMapReady(true)
      })

      mapRef.current = map
    }

    void init()

    return () => {
      cancelled = true
      setMapReady(false)
      marker?.remove()
      mapRef.current?.remove()
      mapRef.current = null
    }
  }, [latitude, longitude, pinType, zoom])

  const zoomIn = () => {
    mapRef.current?.zoomIn({ duration: 300 })
  }

  const zoomOut = () => {
    mapRef.current?.zoomOut({ duration: 300 })
  }

  return (
    <div className="zinemap-place-map relative mb-3 overflow-hidden rounded-lg border border-stone-200 bg-white shadow-sm">
      <div
        ref={containerRef}
        className="relative h-[220px] w-full bg-stone-200"
        role="img"
        aria-label={`Map showing ${name}`}
      />
      <div className="absolute right-2 top-2 z-10 overflow-hidden rounded-lg border border-stone-200 bg-white shadow-md">
        <div className="flex flex-col divide-y divide-stone-200">
          <button
            type="button"
            onClick={zoomIn}
            disabled={!mapReady}
            className="cursor-pointer p-2 transition-colors hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-50"
            title="Zoom in"
            aria-label="Zoom in"
          >
            <Plus className="h-4 w-4 text-stone-700" />
          </button>
          <button
            type="button"
            onClick={zoomOut}
            disabled={!mapReady}
            className="cursor-pointer p-2 transition-colors hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-50"
            title="Zoom out"
            aria-label="Zoom out"
          >
            <Minus className="h-4 w-4 text-stone-700" />
          </button>
        </div>
      </div>
    </div>
  )
}
