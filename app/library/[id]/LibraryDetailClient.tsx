"use client"

import { AlertCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import Link from "next/link"
import { useEffect, useState } from "react"
import { supabase } from "@/lib/supabaseClient"
import { useSupabaseUser } from "@/hooks/useSupabaseUser"

import { Library, LibraryTag, CommunityNote } from "@/lib/types"
import { sortTagsByConfiguredOrder } from "@/lib/utils"
import { PageLoader } from "@/components/loading/PageLoader"
import { SuggestEditCta } from "@/components/SuggestEditCta"
import { TagCategoryInfoModalButton } from "@/components/TagCategoryInfoModalButton"
import {
  AboutThisListing,
  CommunityNotesSection,
  DeleteNoteDialog,
  PlaceCrumb,
  PlaceDetailLayout,
  PlaceIdent,
  PlaceMap,
  PlaceSaveButton,
  PlaceTagPills,
  PlaceTermsList,
  StaffNoteSection,
  VisitFacts,
  fetchListingEdits,
  pickStaffNote,
  type ListingEdit,
} from "@/components/place-detail"

export default function LibraryDetailClient({ libraryId }: { libraryId: string }) {
  const { user } = useSupabaseUser()
  const [library, setLibrary] = useState<Library | null>(null)
  const [libraryTags, setLibraryTags] = useState<LibraryTag[]>([])
  const [notes, setNotes] = useState<CommunityNote[]>([])
  const [libraryNote, setLibraryNote] = useState<CommunityNote | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [listingEdits, setListingEdits] = useState<ListingEdit[]>([])
  
  // Note form state
  const [showNoteForm, setShowNoteForm] = useState(false)
  const [noteText, setNoteText] = useState("")
  const [isAnonymous, setIsAnonymous] = useState(false)
  const [hasVisitedHere, setHasVisitedHere] = useState(false)
  const [noteError, setNoteError] = useState<string | null>(null)
  const [noteSubmitted, setNoteSubmitted] = useState(false)
  const [userHasNote, setUserHasNote] = useState(false)
  
  // Edit note state
  const [editingNote, setEditingNote] = useState<CommunityNote | null>(null)
  const [editText, setEditText] = useState("")
  const [editAnonymous, setEditAnonymous] = useState(false)
  const [editHasVisitedHere, setEditHasVisitedHere] = useState(false)
  const [editError, setEditError] = useState<string | null>(null)
  
  // Delete note state
  const [deletingNote, setDeletingNote] = useState<CommunityNote | null>(null)
  
  // Library submitter state
  const [librarySubmitter, setLibrarySubmitter] = useState<{ display_name: string | null; permalink: string | null } | null>(null)
  const [isOwner, setIsOwner] = useState(false)

  useEffect(() => {
    const fetchLibrary = async () => {
      if (!libraryId) return

      try {
        setLoading(true)
        setError(null)

        // First try to find by permalink (approved libraries only)
        let { data: libraryData, error: libraryError } = await supabase
          .from('libraries')
          .select('*')
          .eq('permalink', libraryId)
          .eq('approved', true)
          .single()

        // If not found by permalink, try by ID (approved libraries only)
        if (!libraryData && libraryError) {
          const { data: libraryById, error: libraryByIdError } = await supabase
            .from('libraries')
            .select('*')
            .eq('id', libraryId)
            .eq('approved', true)
            .single()

          if (libraryByIdError) {
            throw new Error('Library not found')
          }
          libraryData = libraryById
        }

        if (libraryData) {
          setLibrary(libraryData)
          setListingEdits(await fetchListingEdits({ column: "library_id", id: libraryData.id }))

          // Fetch library submitter's information
          let staffUserId: string | null = null
          if (libraryData.submitted_by) {
            const [{ data: submitterData, error: submitterError }, { data: matchesContact, error: matchError }] = await Promise.all([
              supabase
                .from('profiles')
                .select('display_name, permalink')
                .eq('id', libraryData.submitted_by)
                .single(),
              supabase.rpc('library_submitter_matches_contact', { p_library_id: libraryData.id }),
            ])

            if (!submitterError && submitterData) {
              setLibrarySubmitter({
                display_name: submitterData.display_name,
                permalink: submitterData.permalink ?? null,
              })
            }

            if (matchError) {
              console.error('Failed to check library staff badge:', matchError)
              setIsOwner(false)
            } else {
              const staffMatch = Boolean(matchesContact)
              setIsOwner(staffMatch)
              if (staffMatch) staffUserId = libraryData.submitted_by
            }
          }

          // Fetch library tags
          const { data: tagsData, error: tagsError } = await supabase
            .from('library_tags')
            .select(`
              id,
              library_id,
              tag_id,
              tags!inner(id, label, category)
            `)
            .eq('library_id', libraryData.id)

          if (!tagsError && tagsData) {
            // Transform the data to match our interface
            const transformedTags = tagsData.map((item: any) => ({
              id: item.id,
              library_id: item.library_id,
              tag_id: item.tag_id,
              tag: item.tags
            }))
            setLibraryTags(transformedTags)
          }

          // Fetch library notes
          const { data: notesData, error: notesError } = await supabase
            .from('community_notes')
            .select(`
              id,
              library_id,
              user_id,
              text,
              anonymous,
              has_stocked_here,
              submitted_at
            `)
            .eq('library_id', libraryData.id)
            .order('submitted_at', { ascending: false })



          if (notesError) {
            console.warn('Error fetching notes (table may not exist yet):', notesError)
            setLibraryNote(null)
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
                .select('id, display_name, profile_image, permalink')
                .in('id', userIds)
              
              if (profilesData) {
                userProfiles = profilesData.reduce((acc: any, profile: any) => {
                  acc[profile.id] = profile
                  return acc
                }, {})
              }
            }
            
            const transformedNotes = notesData.map((note: any) => ({
              id: note.id,
              library_id: note.library_id,
              user_id: note.user_id,
              text: note.text,
              anonymous: note.anonymous,
              has_stocked_here: note.has_stocked_here || false,
              submitted_at: note.submitted_at,
              user: note.user_id && !note.anonymous ? userProfiles[note.user_id] : null
            }))

            const split = pickStaffNote(transformedNotes, staffUserId)
            setLibraryNote(split.staffNote)
            setNotes(split.communityNotes)
          }

          // Check if current user has already submitted a note
          if (user) {
            const { data: userNote } = await supabase
              .from('community_notes')
              .select('id')
              .eq('library_id', libraryData.id)
              .eq('user_id', user.id)
              .single()

            setUserHasNote(!!userNote)
          }
        }
      } catch (error) {
        console.error('Error fetching library:', error)
        setError('Library not found')
      } finally {
        setLoading(false)
      }
    }

    fetchLibrary()
  }, [libraryId, user?.id])

  const handleNoteSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    setNoteError(null)

    if (!noteText.trim()) {
      setNoteError('Please share your experience')
      return
    }

    if (!library) {
      return
    }

    if (!user) {
      setNoteError('You must be logged in to submit a note')
      return
    }

    try {
      const { error } = await supabase
        .from('community_notes')
        .insert({
          library_id: library.id,
          store_id: null,
          user_id: user?.id || null,
          text: noteText.trim(),
          anonymous: isAnonymous,
          has_stocked_here: hasVisitedHere,
        })

      if (error) {
        console.error('Error submitting note:', error)
        setNoteError('Failed to submit note. Please try again.')
        return
      }

      setNoteSubmitted(true)
      setShowNoteForm(false)
      setNoteText("")
      setIsAnonymous(false)
      setHasVisitedHere(false)
      setUserHasNote(true)

      // Refresh notes
      const { data: notesData } = await supabase
        .from('community_notes')
        .select(`
          id,
          library_id,
          user_id,
          text,
          anonymous,
          has_stocked_here,
          submitted_at
        `)
        .eq('library_id', library.id)
        .order('submitted_at', { ascending: false })

      if (notesData) {
        // Fetch user profiles for notes that have user_id
        const userIds = notesData
          .filter((note: any) => note.user_id && !note.anonymous)
          .map((note: any) => note.user_id)
        
        let userProfiles: any = {}
        if (userIds.length > 0) {
          const { data: profilesData } = await supabase
            .from('profiles')
            .select('id, display_name, profile_image, permalink')
            .in('id', userIds)
          
          if (profilesData) {
            userProfiles = profilesData.reduce((acc: any, profile: any) => {
              acc[profile.id] = profile
              return acc
            }, {})
          }
        }
        
        const transformedNotes = notesData.map((note: any) => ({
          id: note.id,
          library_id: note.library_id,
          user_id: note.user_id,
          text: note.text,
          anonymous: note.anonymous,
          has_stocked_here: note.has_stocked_here || false,
          submitted_at: note.submitted_at,
          user: note.user_id && !note.anonymous ? userProfiles[note.user_id] : null
        }))
        const split = pickStaffNote(
          transformedNotes,
          isOwner && library.submitted_by ? library.submitted_by : null
        )
        setLibraryNote(split.staffNote)
        setNotes(split.communityNotes)
      }
    } catch (err) {
      console.error('Error submitting note:', err)
      setNoteError('Failed to submit note. Please try again.')
    }
  }

  const handleEditNote = (note: CommunityNote) => {
    setEditingNote(note)
    setEditText(note.text)
    setEditAnonymous(note.anonymous)
    setEditHasVisitedHere(note.has_stocked_here)
    setEditError(null)
  }

  const handleUpdateNote = async (e: React.FormEvent) => {
    e.preventDefault()
    setEditError(null)

    if (!editingNote || !editText.trim()) {
      setEditError('Please provide note text')
      return
    }

    try {
      const { error } = await supabase
        .from('community_notes')
        .update({
          text: editText.trim(),
          anonymous: editAnonymous,
          has_stocked_here: editHasVisitedHere
        })
        .eq('id', editingNote.id)
        .eq('user_id', user?.id)

      if (error) {
        console.error('Error updating note:', error)
        setEditError('Failed to update note. Please try again.')
        return
      }

      const { data: notesData } = await supabase
        .from('community_notes')
        .select(`
          id,
          library_id,
          user_id,
          text,
          anonymous,
          has_stocked_here,
          submitted_at
        `)
        .eq('library_id', library?.id)
        .order('submitted_at', { ascending: false })

      if (notesData) {
        const userIds = notesData
          .filter((note: any) => note.user_id && !note.anonymous)
          .map((note: any) => note.user_id)

        let userProfiles: any = {}
        if (userIds.length > 0) {
          const { data: profilesData } = await supabase
            .from('profiles')
            .select('id, display_name, profile_image, permalink')
            .in('id', userIds)

          if (profilesData) {
            userProfiles = profilesData.reduce((acc: any, profile: any) => {
              acc[profile.id] = profile
              return acc
            }, {})
          }
        }

        const transformedNotes = notesData.map((note: any) => ({
          id: note.id,
          library_id: note.library_id,
          user_id: note.user_id,
          text: note.text,
          anonymous: note.anonymous,
          has_stocked_here: note.has_stocked_here || false,
          submitted_at: note.submitted_at,
          user: note.user_id && !note.anonymous ? userProfiles[note.user_id] : null
        }))
        const split = pickStaffNote(
          transformedNotes,
          isOwner && library?.submitted_by ? library.submitted_by : null
        )
        setLibraryNote(split.staffNote)
        setNotes(split.communityNotes)
      }

      setEditingNote(null)
      setEditText("")
      setEditAnonymous(false)
      setEditHasVisitedHere(false)
    } catch (err) {
      console.error('Error updating note:', err)
      setEditError('Failed to update note. Please try again.')
    }
  }

  const handleCancelEdit = () => {
    setEditingNote(null)
    setEditText("")
    setEditAnonymous(false)
    setEditHasVisitedHere(false)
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
      setNotes(prev => prev.filter(note => note.id !== deletingNote.id))
      setLibraryNote(prev => prev?.id === deletingNote.id ? null : prev)
      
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

  if (error || !library) {
    return (
      <div className="min-h-screen bg-stone-50 font-serif">
        <div className="mx-auto max-w-[1100px] px-4 py-8 text-center">
          <AlertCircle className="mx-auto mb-4 h-16 w-16 text-stone-400" />
          <h1 className="mb-2 text-2xl font-semibold text-stone-800">Library Not Found</h1>
          <p className="mb-6 text-stone-600">The library you&apos;re looking for doesn&apos;t exist or has been removed.</p>
          <Link href="/libraries">
            <Button className="bg-blue-500 text-white hover:bg-blue-600">Back to libraries</Button>
          </Link>
        </div>
      </div>
    )
  }

  const tagsByCategory = libraryTags.reduce((acc, tag) => {
    if (!acc[tag.tag.category]) acc[tag.tag.category] = []
    acc[tag.tag.category].push(tag)
    return acc
  }, {} as Record<string, LibraryTag[]>)

  const libraryTypeTags = sortTagsByConfiguredOrder(
    (tagsByCategory.library_type || []).map((item) => item.tag),
    "library_type"
  )
  const serviceGroups = Object.entries(tagsByCategory)
    .filter(([category]) => category !== "library_type")
    .map(([category, tags]) => ({
      category,
      tags: sortTagsByConfiguredOrder(tags.map((item) => item.tag), category),
    }))

  const lat = library.latitude != null ? Number(library.latitude) : NaN
  const lng = library.longitude != null ? Number(library.longitude) : NaN
  const hasCoords = Number.isFinite(lat) && Number.isFinite(lng)
  const location = [library.city, library.state, library.country].filter(Boolean).join(", ")
  const suggestHref = user
    ? `/library/${library.id}/suggest-edit`
    : `/login?redirect=/library/${library.id}/suggest-edit`
  return (
    <>
      <PlaceDetailLayout
        kind="library"
        crumb={<PlaceCrumb href="/libraries" label="Libraries" name={library.name} />}
        ident={
          <PlaceIdent
            name={library.name}
            location={location}
            typePills={
              libraryTypeTags.length > 0 ? (
                <div className="flex flex-wrap items-center gap-1">
                  <PlaceTagPills tags={libraryTypeTags} className="contents" />
                  <TagCategoryInfoModalButton category="library_type" />
                </div>
              ) : null
            }
            save={<PlaceSaveButton entityType="library" entityId={library.id} />}
          />
        }
        visit={
          <>
            {hasCoords ? (
              <PlaceMap latitude={lat} longitude={lng} name={library.name} pinType="library" />
            ) : null}
            <VisitFacts
              address={library.address}
              city={library.city}
              state={library.state}
              country={library.country}
              website={library.website}
              email={library.email}
            />
            <AboutThisListing
              kind="library"
              status={isOwner ? "Added by library staff" : "Community submitted"}
              createdAt={library.created_at}
              updatedAt={library.updated_at || library.created_at}
              addedBy={librarySubmitter}
              edits={listingEdits}
              suggestHref={suggestHref}
            />
          </>
        }
      >
        {libraryNote?.text?.trim() ? (
          <StaffNoteSection
            title="Note from the library"
            note={libraryNote}
            userId={user?.id}
            editing={editingNote?.id === libraryNote.id}
            editText={editText}
            editError={editError}
            onEditTextChange={setEditText}
            onUpdate={handleUpdateNote}
            onCancelEdit={handleCancelEdit}
            onEdit={() => handleEditNote(libraryNote)}
            onDelete={() => handleDeleteNote(libraryNote)}
          />
        ) : null}
        <PlaceTermsList title="Library services" groups={serviceGroups} />
        <SuggestEditCta suggestHref={suggestHref} />
        <div className="mt-6">
          <CommunityNotesSection
            notes={notes}
            userId={user?.id}
            loginHref={`/login?redirect=/library/${library.permalink || library.id}`}
            badgeForNote={(note) =>
              note.has_stocked_here ? (
                <Badge variant="outline" className="border-blue-200 bg-blue-50 text-xs text-blue-700">
                  has been here
                </Badge>
              ) : null
            }
            extraCreate={{
              id: "hasVisitedHere",
              label: "I have visited this library",
              checked: hasVisitedHere,
              onCheckedChange: setHasVisitedHere,
            }}
            extraEdit={{
              id: "editHasVisitedHere",
              label: "I have visited this library",
              checked: editHasVisitedHere,
              onCheckedChange: setEditHasVisitedHere,
            }}
            showNoteForm={showNoteForm}
            onShowNoteForm={() => setShowNoteForm(true)}
            noteText={noteText}
            onNoteTextChange={setNoteText}
            isAnonymous={isAnonymous}
            onAnonymousChange={setIsAnonymous}
            noteError={noteError}
            noteSubmitted={noteSubmitted}
            userHasNote={userHasNote}
            onSubmit={handleNoteSubmit}
            onCancelCreate={() => {
              setShowNoteForm(false)
              setNoteText("")
              setIsAnonymous(false)
              setHasVisitedHere(false)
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
      </PlaceDetailLayout>
      {deletingNote ? (
        <DeleteNoteDialog
          onCancel={cancelDeleteNote}
          onConfirm={confirmDeleteNote}
          {...(deletingNote.id === libraryNote?.id
            ? {
                title: "Delete Note from the Library",
                description:
                  "Are you sure you want to delete this note from the library? This action cannot be undone.",
              }
            : {})}
        />
      ) : null}
    </>
  )
}
