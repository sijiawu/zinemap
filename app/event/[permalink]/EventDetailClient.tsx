"use client"

import { useEffect, useState, type ReactNode } from "react"
import { Calendar, Users, Repeat } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { useSupabaseUser } from "@/hooks/useSupabaseUser"
import { supabase } from "@/lib/supabaseClient"
import { Event, CommunityNote, EventAttendee } from "@/lib/types"
import { cn, formatDateReadable, formatDateWithWeekday, getEventCategoryDisplay, isPastEvent, formatRecurrenceDescription, getNextOccurrenceDate, formatTimeRange, isRecurringEvent, normalizeOccurrenceDates } from "@/lib/utils"
import { usePlaceTheme } from "@/components/place-detail/placeTheme"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import Link from "next/link"
import { PageLoader } from "@/components/loading/PageLoader"
import { EventPosterTile } from "@/components/EventPosterTile"
import { EventPosterModal } from "@/components/EventPosterModal"
import { SuggestEditCta } from "@/components/SuggestEditCta"
import {
  AboutThisListing,
  CommunityNotesSection,
  DeleteNoteDialog,
  PlaceCrumb,
  PlaceDetailLayout,
  PlaceIdent,
  PlaceMap,
  PlacePill,
  PlaceSaveButton,
  StaffNoteSection,
  VisitFacts,
  fetchListingEdits,
  pickStaffNote,
  type ListingEdit,
} from "@/components/place-detail"

function SeriesEventsSection({ title, events }: { title: string; events: Event[] }) {
  if (events.length === 0) return null

  return (
    <section>
      <h2 className="mb-3 text-xl font-semibold text-stone-800">{title}</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {events.map((seriesEvent) => (
          <EventPosterTile key={seriesEvent.id} event={seriesEvent} />
        ))}
      </div>
    </section>
  )
}

export default function EventDetailClient({ eventId }: { eventId: string }) {
  const { user } = useSupabaseUser()
  const [event, setEvent] = useState<Event | null>(null)
  const [series, setSeries] = useState<{ id: string; name: string } | null>(null)
  const [siblingEvents, setSiblingEvents] = useState<Event[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notes, setNotes] = useState<CommunityNote[]>([])
  const [attendees, setAttendees] = useState<EventAttendee[]>([])
  const [showNoteForm, setShowNoteForm] = useState(false)
  const [noteText, setNoteText] = useState("")
  const [isAnonymous, setIsAnonymous] = useState(false)
  const [noteError, setNoteError] = useState<string | null>(null)
  const [noteSubmitted, setNoteSubmitted] = useState(false)
  const [userHasNote, setUserHasNote] = useState(false)
  const [isAttending, setIsAttending] = useState(false)
  const [attendeeCount, setAttendeeCount] = useState(0)
  const [attendanceError, setAttendanceError] = useState<string | null>(null)
  const [isAttendanceLoading, setIsAttendanceLoading] = useState(false)
  const [listingEdits, setListingEdits] = useState<ListingEdit[]>([])
  const [eventSubmitter, setEventSubmitter] = useState<{ display_name: string | null; permalink: string | null } | null>(null)
  const [editingNote, setEditingNote] = useState<CommunityNote | null>(null)
  const [editText, setEditText] = useState("")
  const [editAnonymous, setEditAnonymous] = useState(false)
  const [editError, setEditError] = useState<string | null>(null)
  const [deletingNote, setDeletingNote] = useState<CommunityNote | null>(null)
  const [showPosterModal, setShowPosterModal] = useState(false)
  const [organizerNote, setOrganizerNote] = useState<CommunityNote | null>(null)
  const [organizerUserIds, setOrganizerUserIds] = useState<Set<string>>(() => new Set())

  const loadOrganizerUserIds = async (id: string) => {
    const { data, error: organizerError } = await supabase.rpc('event_contact_note_author_ids', {
      p_event_id: id,
    })
    if (organizerError) {
      console.error('Failed to load event organizer badges:', organizerError)
      const empty = new Set<string>()
      setOrganizerUserIds(empty)
      return empty
    }
    const ids = new Set(
      ((data || []) as { user_id: string }[])
        .map((row) => row.user_id)
        .filter(Boolean)
    )
    setOrganizerUserIds(ids)
    return ids
  }

  const splitOrganizerNotes = (processedNotes: CommunityNote[], authorIds: Set<string>) => {
    const split = pickStaffNote(processedNotes, authorIds)
    setOrganizerNote(split.staffNote)
    setNotes(split.communityNotes)
  }

  useEffect(() => {
    const fetchEvent = async () => {
      if (!eventId) {
        setError('No event identifier provided')
        setLoading(false)
        return
      }

      // Prevent duplicate fetches
      if (event && event.id === eventId) {
        return
      }

      try {
        // Fetch event details - try permalink first, then fallback to ID
        let eventData, eventError
        
        // First try to fetch by permalink
        const { data: eventByPermalink, error: permalinkError } = await supabase
          .from('events')
          .select('*')
          .eq('permalink', eventId)
          .eq('approved', true)
          .limit(1)
          .maybeSingle()
        
        if (eventByPermalink) {
          eventData = eventByPermalink
          eventError = null
        } else {
          // If not found by permalink, try by ID (for backwards compatibility)
          const { data: eventById, error: idError } = await supabase
            .from('events')
            .select('*')
            .eq('id', eventId)
            .eq('approved', true)
            .maybeSingle()
          
          eventData = eventById
          eventError = idError
        }

        if (eventError || !eventData) {
          console.error('Error fetching event:', eventError)
          console.error('Event data:', eventData)
          
          // Check if it's a permission issue
          if (eventError?.code === 'PGRST116') {
            setError(`Event not found: ${eventId}`)
          } else if (eventError?.message?.includes('permission') || eventError?.message?.includes('row-level security')) {
            setError('Access denied. This event may be private or you may not have permission to view it.')
          } else {
            setError(`Failed to load event: ${eventError?.message || 'Unknown error'}`)
          }
          return
        }

        // Fetch user profile for the submitter
        const { data: userProfile } = await supabase
          .from('profiles')
          .select('display_name, permalink')
          .eq('id', eventData.submitted_by)
          .single()

        const eventWithUser = {
          ...eventData,
          user_name: userProfile?.display_name || 'Unknown user',
          user_permalink: userProfile?.permalink,
        }

        setEvent(eventWithUser)
        setEventSubmitter({
          display_name: userProfile?.display_name || null,
          permalink: userProfile?.permalink ?? null,
        })
        setListingEdits(await fetchListingEdits({ column: "event_id", id: eventData.id }))

        if (eventData.series_id) {
          const [{ data: seriesData }, { data: relatedEvents }] = await Promise.all([
            supabase
              .from('event_series')
              .select('id, name')
              .eq('id', eventData.series_id)
              .maybeSingle(),
            supabase
              .from('events')
              .select('*')
              .eq('series_id', eventData.series_id)
              .eq('approved', true)
              .neq('id', eventData.id)
              .order('start_date', { ascending: true }),
          ])
          setSeries(seriesData)
          setSiblingEvents((relatedEvents || []) as Event[])
        } else {
          setSeries(null)
          setSiblingEvents([])
        }

        // Fetch community notes
        const [{ data: notesData, error: notesError }, organizerIds] = await Promise.all([
          supabase
            .from('community_notes')
            .select(`
              id,
              event_id,
              user_id,
              text,
              anonymous,
              has_stocked_here,
              submitted_at
            `)
            .eq('event_id', eventData.id)
            .order('submitted_at', { ascending: false }),
          loadOrganizerUserIds(eventData.id),
        ])

        if (notesError) {
          console.warn('Error fetching notes (table may not exist yet):', notesError)
          // Continue without notes if table doesn't exist
          setOrganizerNote(null)
          setNotes([])
        } else if (notesData) {
          // Fetch user profiles for notes that have user_id
          const userIds = notesData
            .filter((note: any) => note.user_id && !note.anonymous)
            .map((note: any) => note.user_id)
          
          let userProfiles: any = {}
          if (userIds.length > 0) {
            const { data: profilesData } = await supabase
              .from('profiles')
              .select('id, display_name, permalink, profile_image')
              .in('id', userIds)
            
            if (profilesData) {
              userProfiles = profilesData.reduce((acc: any, profile: any) => {
                acc[profile.id] = profile
                return acc
              }, {})
            }
          }
          
          const processedNotes = notesData.map((note: any) => ({
            id: note.id,
            event_id: note.event_id,
            user_id: note.user_id,
            text: note.text,
            anonymous: note.anonymous,
            has_stocked_here: note.has_stocked_here,
            submitted_at: note.submitted_at,
            user: note.user_id && !note.anonymous ? userProfiles[note.user_id] : null
          }))
          
          splitOrganizerNotes(processedNotes, organizerIds)

          // Check if current user has a note
          if (user) {
            setUserHasNote(processedNotes.some((note) => note.user_id === user.id))
          }
        } else {
          setOrganizerNote(null)
          setNotes([])
        }

        // Fetch attendees
        const { data: attendeesData, error: attendeesError } = await supabase
          .from('event_attendees')
          .select('id, event_id, user_id, created_at')
          .eq('event_id', eventData.id)
          .order('created_at', { ascending: false })

        if (attendeesError) {
          console.error('Error fetching attendees:', attendeesError)
        }

        if (attendeesData && attendeesData.length > 0) {
          // Fetch profiles for all attendees
          const userIds = attendeesData.map(attendee => attendee.user_id)
          const { data: profilesData } = await supabase
            .from('profiles')
            .select('id, display_name, permalink, profile_image')
            .in('id', userIds)

          // Create a map of user ID to profile data
          const profileMap = new Map()
          if (profilesData) {
            profilesData.forEach(profile => {
              profileMap.set(profile.id, profile)
            })
          }

          const processedAttendees = attendeesData.map((attendee: any) => {
            const profile = profileMap.get(attendee.user_id)
            return {
              id: attendee.id,
              event_id: attendee.event_id,
              user_id: attendee.user_id,
              created_at: attendee.created_at,
              user: {
                display_name: profile?.display_name || null,
                permalink: profile?.permalink || null,
                profile_image: profile?.profile_image || null
              }
            }
          })
          
          setAttendees(processedAttendees)
          setAttendeeCount(processedAttendees.length)

          // Check if current user is attending
          if (user) {
            const userAttending = processedAttendees.find(attendee => attendee.user_id === user.id)
            setIsAttending(!!userAttending)
          }
        } else {
          setAttendees([])
          setAttendeeCount(0)
        }

      } catch (error) {
        console.error('Error fetching event:', error)
        setError('Event not found')
      } finally {
        setLoading(false)
      }
    }

    fetchEvent()
  }, [eventId, user?.id])

  // Handle user changes separately to update attendance state
  useEffect(() => {
    if (event && user && attendees.length > 0) {
      const userAttending = attendees.find(attendee => attendee.user_id === user.id)
      const newIsAttending = !!userAttending
      if (newIsAttending !== isAttending) {
        setIsAttending(newIsAttending)
      }
    }
  }, [user?.id, event, attendees, isAttending])

  const handleAttendToggle = async () => {
    if (!event || !user) return

    setAttendanceError(null)
    setIsAttendanceLoading(true)

    try {
      if (isAttending) {
        // Remove attendance
        const { error } = await supabase
          .from('event_attendees')
          .delete()
          .eq('event_id', event.id)
          .eq('user_id', user.id)

        if (error) {
          console.error('Error removing attendance:', error)
          setAttendanceError(`Failed to remove attendance: ${error.message}`)
          return
        }

        // Update local state
        setIsAttending(false)
        setAttendeeCount(prev => prev - 1)
        setAttendees(prev => prev.filter(a => a.user_id !== user.id))
      } else {
        // Add attendance
        const { error } = await supabase
          .from('event_attendees')
          .insert({
            event_id: event.id,
            user_id: user.id
          })

        if (error) {
          console.error('Error adding attendance:', error)
          setAttendanceError(`Failed to add attendance: ${error.message}`)
          return
        }

        // Refresh attendees list to get the actual data from database
        const { data: attendeesData } = await supabase
          .from('event_attendees')
          .select('id, event_id, user_id, created_at')
          .eq('event_id', event.id)
          .order('created_at', { ascending: false })

        if (attendeesData && attendeesData.length > 0) {
          // Fetch profiles for all attendees
          const userIds = attendeesData.map(attendee => attendee.user_id)
          const { data: profilesData } = await supabase
            .from('profiles')
            .select('id, display_name, permalink, profile_image')
            .in('id', userIds)

          // Create a map of user ID to profile data
          const profileMap = new Map()
          if (profilesData) {
            profilesData.forEach(profile => {
              profileMap.set(profile.id, profile)
            })
          }

          const processedAttendees = attendeesData.map((attendee: any) => {
            const profile = profileMap.get(attendee.user_id)
            return {
              id: attendee.id,
              event_id: attendee.event_id,
              user_id: attendee.user_id,
              created_at: attendee.created_at,
              user: {
                display_name: profile?.display_name || null,
                permalink: profile?.permalink || null,
                profile_image: profile?.profile_image || null
              }
            }
          })
          
          setAttendees(processedAttendees)
          setAttendeeCount(processedAttendees.length)
        }

        setIsAttending(true)
      }
    } catch (error) {
      console.error('Error toggling attendance:', error)
      setAttendanceError('An unexpected error occurred. Please try again.')
    } finally {
      setIsAttendanceLoading(false)
    }
  }

  const handleSubmitNote = async (e: React.FormEvent) => {
    e.preventDefault()
    
    setNoteError(null)

    if (!noteText.trim()) {
      setNoteError('Please share your experience')
      return
    }

    if (!event) {
      return
    }

    try {
      const { error } = await supabase
        .from('community_notes')
        .insert({
          event_id: event.id,
          store_id: null,
          library_id: null,
          user_id: user?.id || null,
          text: noteText.trim(),
          anonymous: isAnonymous,
          has_stocked_here: false
        })

      if (error) {
        console.error('Error submitting note:', error)
        setNoteError(`Failed to submit note: ${error.message}`)
        return
      }

      setNoteSubmitted(true)
      setShowNoteForm(false)
      setNoteText("")
      setIsAnonymous(false)
      setUserHasNote(true)

      // Refresh notes
      const { data: notesData, error: notesError } = await supabase
        .from('community_notes')
        .select(`
          id,
          event_id,
          user_id,
          text,
          anonymous,
          has_stocked_here,
          submitted_at
        `)
        .eq('event_id', event.id)
        .order('submitted_at', { ascending: false })

      if (notesError) {
        console.warn('Error refreshing notes:', notesError)
      } else if (notesData) {
        // Fetch user profiles for notes that have user_id
        const userIds = notesData
          .filter((note: any) => note.user_id && !note.anonymous)
          .map((note: any) => note.user_id)
        
        let userProfiles: any = {}
        if (userIds.length > 0) {
          const { data: profilesData } = await supabase
            .from('profiles')
            .select('id, display_name, permalink, profile_image')
            .in('id', userIds)
          
          if (profilesData) {
            userProfiles = profilesData.reduce((acc: any, profile: any) => {
              acc[profile.id] = profile
              return acc
            }, {})
          }
        }
        
        const processedNotes = notesData.map((note: any) => ({
          id: note.id,
          event_id: note.event_id,
          user_id: note.user_id,
          text: note.text,
          anonymous: note.anonymous,
          has_stocked_here: note.has_stocked_here,
          submitted_at: note.submitted_at,
          user: note.user_id && !note.anonymous ? userProfiles[note.user_id] : null
        }))
        const authorIds = await loadOrganizerUserIds(event.id)
        splitOrganizerNotes(processedNotes, authorIds)
      }

    } catch (error) {
      console.error('Error submitting note:', error)
      setNoteError('Failed to submit note. Please try again.')
    }
  }

  const handleEditNote = (note: CommunityNote) => {
    setEditingNote(note)
    setEditText(note.text)
    setEditAnonymous(note.anonymous)
    setEditError(null)
  }

  const handleUpdateNote = async (e: React.FormEvent) => {
    e.preventDefault()
    setEditError(null)

    if (!editingNote || !editText.trim()) {
      setEditError('Please provide your note text')
      return
    }

    try {
      const { error } = await supabase
        .from('community_notes')
        .update({
          text: editText.trim(),
          anonymous: editAnonymous
        })
        .eq('id', editingNote.id)
        .eq('user_id', user?.id)

      if (error) {
        console.error('Error updating note:', error)
        setEditError('Failed to update note. Please try again.')
        return
      }

      // Refresh notes
      const { data: notesData, error: notesError } = await supabase
        .from('community_notes')
        .select(`
          id,
          event_id,
          user_id,
          text,
          anonymous,
          has_stocked_here,
          submitted_at
        `)
        .eq('event_id', event?.id)
        .order('submitted_at', { ascending: false })

      if (notesError) {
        console.warn('Error refreshing notes:', notesError)
      } else if (notesData) {
        // Fetch user profiles for notes that have user_id
        const userIds = notesData
          .filter((note: any) => note.user_id && !note.anonymous)
          .map((note: any) => note.user_id)
        
        let userProfiles: any = {}
        if (userIds.length > 0) {
          const { data: profilesData } = await supabase
            .from('profiles')
            .select('id, display_name, permalink, profile_image')
            .in('id', userIds)
          
          if (profilesData) {
            userProfiles = profilesData.reduce((acc: any, profile: any) => {
              acc[profile.id] = profile
              return acc
            }, {})
          }
        }
        
        const processedNotes = notesData.map((note: any) => ({
          id: note.id,
          event_id: note.event_id,
          user_id: note.user_id,
          text: note.text,
          anonymous: note.anonymous,
          has_stocked_here: note.has_stocked_here,
          submitted_at: note.submitted_at,
          user: note.user_id && !note.anonymous ? userProfiles[note.user_id] : null
        }))
        if (event?.id) {
          const authorIds = await loadOrganizerUserIds(event.id)
          splitOrganizerNotes(processedNotes, authorIds)
        } else {
          setNotes(processedNotes)
        }
      }

      // Reset edit state
      setEditingNote(null)
      setEditText("")
      setEditAnonymous(false)
    } catch (err) {
      console.error('Error updating note:', err)
      setEditError('Failed to update note. Please try again.')
    }
  }

  const handleCancelEdit = () => {
    setEditingNote(null)
    setEditText("")
    setEditAnonymous(false)
    setEditError(null)
  }

  const handleDeleteNote = (note: CommunityNote) => {
    setDeletingNote(note)
  }

  const confirmDeleteNote = async () => {
    if (!deletingNote) return

    try {
      const { error } = await supabase
        .from('community_notes')
        .delete()
        .eq('id', deletingNote.id)
        .eq('user_id', user?.id)

      if (error) {
        console.error('Error deleting note:', error)
        return
      }

      // Remove from local state
      setOrganizerNote(prev => prev?.id === deletingNote.id ? null : prev)
      setNotes(prev => prev.filter(note => note.id !== deletingNote.id))
      if (event?.id) void loadOrganizerUserIds(event.id)
      
      // Reset user note state if this was their only note
      if (userHasNote) {
        setUserHasNote(false)
      }
      
      setDeletingNote(null)
    } catch (err) {
      console.error('Error deleting note:', err)
    }
  }

  const cancelDeleteNote = () => {
    setDeletingNote(null)
  }

  if (loading) {
    return <PageLoader />
  }

  if (error || !event) {
    return (
      <div className="min-h-screen bg-stone-50 font-serif">
        <div className="mx-auto max-w-[1100px] px-4 py-8 text-center">
          <h1 className="mb-2 text-2xl font-semibold text-stone-800">Event Not Found</h1>
          <p className="mb-4 text-stone-600">{error || "The event you&apos;re looking for doesn&apos;t exist."}</p>
          <Link href="/events">
            <Button className="bg-[#009035] text-white hover:bg-[#007a2a]">Back to events</Button>
          </Link>
        </div>
      </div>
    )
  }

  const futureSeriesEvents = siblingEvents.filter((sibling) => !isPastEvent(sibling))
  const pastSeriesEvents = siblingEvents
    .filter((sibling) => isPastEvent(sibling))
    .slice()
    .reverse()

  const lat = event.latitude != null ? Number(event.latitude) : NaN
  const lng = event.longitude != null ? Number(event.longitude) : NaN
  const hasCoords = Number.isFinite(lat) && Number.isFinite(lng)
  const location = [event.city, event.state, event.country].filter(Boolean).join(", ")
  const suggestHref = user
    ? `/event/${event.permalink || event.id}/suggest-edit`
    : `/login?redirect=/event/${event.permalink || event.id}/suggest-edit`
  const past = isPastEvent(event)
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const applicationPills = (() => {
    if (!event.application_deadline || past) return null
    const deadlineDate = new Date(event.application_deadline)
    deadlineDate.setHours(0, 0, 0, 0)
    const openDate = event.application_open ? new Date(event.application_open) : null
    if (openDate) openDate.setHours(0, 0, 0, 0)
    if (openDate && openDate > today) {
      return <PlacePill>Application opens {formatDateReadable(event.application_open!)}</PlacePill>
    }
    if ((!openDate || openDate <= today) && deadlineDate >= today) {
      return <PlacePill>Apply by {formatDateReadable(event.application_deadline)}</PlacePill>
    }
    if (deadlineDate < today) {
      return <PlacePill>Submission closed</PlacePill>
    }
    return null
  })()

  const dateLine = isRecurringEvent(event) ? (
    <div className="mt-2 space-y-1 text-sm text-stone-600">
      <Popover>
        <PopoverTrigger asChild>
          <button type="button" className="inline-flex items-center underline-offset-2 hover:underline">
            <Repeat className="mr-2 h-4 w-4 shrink-0" />
            {formatRecurrenceDescription(event)}
          </button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-auto max-w-[min(100vw-2rem,16rem)] p-2 font-serif">
          <ul className="max-h-48 space-y-0.5 overflow-y-auto whitespace-nowrap text-sm text-stone-700">
            {normalizeOccurrenceDates(event.occurrence_dates ?? []).map((d) => (
              <li key={d}>{formatDateWithWeekday(d)}</li>
            ))}
          </ul>
        </PopoverContent>
      </Popover>
      {(() => {
        const next = getNextOccurrenceDate(event)
        return next ? (
          <p className="flex items-center">
            <Calendar className="mr-2 h-4 w-4" />
            Next: {formatDateReadable(next)}
            {formatTimeRange(event.start_time, event.end_time)}
          </p>
        ) : null
      })()}
    </div>
  ) : (
    <p className="mt-2 flex items-center text-sm text-stone-600">
      <Calendar className="mr-2 h-4 w-4" />
      {event.start_date === event.end_date
        ? formatDateReadable(event.start_date)
        : `${formatDateReadable(event.start_date)} - ${formatDateReadable(event.end_date)}`}
      {formatTimeRange(event.start_time, event.end_time)}
    </p>
  )

  return (
    <>
      <PlaceDetailLayout
        kind="event"
        crumb={<PlaceCrumb href="/events" label="Events" name={event.name} />}
        ident={
          <PlaceIdent
            name={event.name}
            location={location}
            typePills={
              <div className="flex flex-wrap gap-1.5">
                <PlacePill>{getEventCategoryDisplay(event.category)}</PlacePill>
                {past ? <PlacePill>Past event</PlacePill> : null}
                {applicationPills}
              </div>
            }
            save={<PlaceSaveButton entityType="event" entityId={event.id} />}
            poster={
              event.poster_image ? (
                <button
                  type="button"
                  onClick={() => setShowPosterModal(true)}
                  className="flex h-full min-h-0 max-w-[14rem] items-end overflow-hidden rounded-lg border border-stone-200 bg-white"
                >
                  <img
                    src={event.poster_image}
                    alt={`${event.name} poster`}
                    className="h-0 min-h-full w-auto max-w-full object-contain"
                  />
                </button>
              ) : null
            }
            meta={
              <>
                {dateLine}
                <p className="mt-1 flex items-center text-sm text-stone-600">
                  <Users className="mr-2 h-4 w-4" />
                  {past ? `${attendeeCount} went` : `${attendeeCount} going`}
                </p>
                {series && siblingEvents.length > 0 ? (
                  <p className="mt-2 text-sm">
                    <EventThemedLink href="#other-dates-or-editions">
                      See other dates or editions
                    </EventThemedLink>
                  </p>
                ) : null}
              </>
            }
            actions={
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {!user ? (
                  <EventPrimaryButton asChild>
                    <Link href="/login">{past ? "Sign in to mark attendance" : "I'm going"}</Link>
                  </EventPrimaryButton>
                ) : (
                  <EventPrimaryButton
                    onClick={handleAttendToggle}
                    variant={isAttending ? "outline" : "default"}
                    disabled={isAttendanceLoading}
                    className={
                      isAttending
                        ? "border-stone-300 text-stone-700 hover:bg-stone-50"
                        : undefined
                    }
                  >
                    {isAttendanceLoading
                      ? "loading..."
                      : isAttending
                        ? past
                          ? "I wasn't there"
                          : "Not going"
                        : past
                          ? "I was there"
                          : "I'm going"}
                  </EventPrimaryButton>
                )}
                <Button asChild size="sm" variant="outline" className="border-stone-300 text-stone-700 hover:bg-stone-50">
                  <Link
                    href={
                      user
                        ? `/add-event?copy=${event.id}`
                        : `/login?redirect=${encodeURIComponent(`/add-event?copy=${event.id}`)}`
                    }
                  >
                    Add another date or edition
                  </Link>
                </Button>
                {attendanceError ? (
                  <span className="text-sm text-red-600">
                    {attendanceError}{" "}
                    <button type="button" className="underline" onClick={() => setAttendanceError(null)}>
                      Dismiss
                    </button>
                  </span>
                ) : null}
              </div>
            }
          />
        }
        visit={
          <>
            {hasCoords ? (
              <PlaceMap latitude={lat} longitude={lng} name={event.name} pinType="event" />
            ) : null}
            <VisitFacts
              venue={event.venue_name}
              address={event.address}
              city={event.city}
              state={event.state}
              country={event.country}
              website={event.website}
              email={event.email}
              social={event.social}
            />
            {attendees.length > 0 ? (
              <div className="mt-4">
                <h2 className="mb-2 text-xl font-semibold text-stone-800">
                  {past ? "Who went" : "Who's going"}
                </h2>
                <div className="flex flex-wrap gap-2">
                  {attendees.map((attendee) => (
                    <Link
                      key={attendee.id}
                      href={`/profile/${attendee.user?.permalink || ""}`}
                      className="hover:opacity-80"
                    >
                      <Avatar className="h-10 w-10">
                        <AvatarImage src={attendee.user?.profile_image || ""} alt={attendee.user?.display_name || "User"} />
                        <AvatarFallback>{attendee.user?.display_name?.charAt(0) || "U"}</AvatarFallback>
                      </Avatar>
                    </Link>
                  ))}
                </div>
              </div>
            ) : null}
            <AboutThisListing
              kind="event"
              createdAt={event.created_at}
              updatedAt={event.updated_at || event.created_at}
              addedBy={eventSubmitter}
              edits={listingEdits}
              suggestHref={suggestHref}
            />
          </>
        }
      >
        {organizerNote?.text?.trim() ? (
          <StaffNoteSection
            title="Note from the organizer"
            note={organizerNote}
            userId={user?.id}
            editing={editingNote?.id === organizerNote.id}
            editText={editText}
            editError={editError}
            onEditTextChange={setEditText}
            onUpdate={handleUpdateNote}
            onCancelEdit={handleCancelEdit}
            onEdit={() => handleEditNote(organizerNote)}
            onDelete={() => handleDeleteNote(organizerNote)}
          />
        ) : null}
        <SuggestEditCta suggestHref={suggestHref} />
        <div className="mt-6">
          <CommunityNotesSection
            notes={notes}
            userId={user?.id}
            loginHref={`/login?redirect=/event/${event.permalink || event.id}`}
            badgeForNote={(note) =>
              note.user_id && organizerUserIds.has(note.user_id) ? (
                <Badge variant="outline" className="border-green-200 bg-green-50 text-xs text-green-700">
                  Event Organizer
                </Badge>
              ) : null
            }
            showNoteForm={showNoteForm}
            onShowNoteForm={() => setShowNoteForm(true)}
            noteText={noteText}
            onNoteTextChange={setNoteText}
            isAnonymous={isAnonymous}
            onAnonymousChange={setIsAnonymous}
            noteError={noteError}
            noteSubmitted={noteSubmitted}
            userHasNote={userHasNote}
            onSubmit={handleSubmitNote}
            onCancelCreate={() => {
              setShowNoteForm(false)
              setNoteText("")
              setIsAnonymous(false)
              setNoteError(null)
            }}
            editingNote={editingNote}
            editText={editText}
            onEditTextChange={setEditText}
            editAnonymous={editAnonymous}
            onEditAnonymousChange={setEditAnonymous}
            editError={editError}
            onUpdate={handleUpdateNote}
            onCancelEdit={handleCancelEdit}
            onEdit={handleEditNote}
            onDelete={handleDeleteNote}
          />
        </div>
        {(futureSeriesEvents.length > 0 || pastSeriesEvents.length > 0) ? (
          <div id="other-dates-or-editions" className="mt-10 space-y-8">
            <SeriesEventsSection title="Upcoming dates or editions" events={futureSeriesEvents} />
            <SeriesEventsSection title="Past dates or editions" events={pastSeriesEvents} />
          </div>
        ) : null}
      </PlaceDetailLayout>
      {deletingNote ? (
        <DeleteNoteDialog
          onCancel={cancelDeleteNote}
          onConfirm={confirmDeleteNote}
          {...(deletingNote.id === organizerNote?.id
            ? {
                title: "Delete Note from the Organizer",
                description:
                  "Are you sure you want to delete this organizer note? This action cannot be undone.",
              }
            : {})}
        />
      ) : null}
      {event.poster_image ? (
        <EventPosterModal
          open={showPosterModal}
          onClose={() => setShowPosterModal(false)}
          src={event.poster_image}
          alt={`${event.name} poster`}
        />
      ) : null}
    </>
  )
}

function EventThemedLink({ href, children }: { href: string; children: ReactNode }) {
  const theme = usePlaceTheme()
  return (
    <a href={href} className={theme.link}>
      {children}
    </a>
  )
}

function EventPrimaryButton({
  children,
  asChild,
  onClick,
  disabled,
  variant = "default",
  className,
}: {
  children: ReactNode
  asChild?: boolean
  onClick?: () => void
  disabled?: boolean
  variant?: "default" | "outline"
  className?: string
}) {
  const theme = usePlaceTheme()
  return (
    <Button
      asChild={asChild}
      size="sm"
      onClick={onClick}
      disabled={disabled}
      variant={variant}
      className={cn(variant === "outline" ? undefined : ["text-white", theme.button], className)}
    >
      {children}
    </Button>
  )
}
