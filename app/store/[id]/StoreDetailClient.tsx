"use client"

import { AlertCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import Link from "next/link"
import { useEffect, useState } from "react"
import { supabase } from "@/lib/supabaseClient"
import { useSupabaseUser } from "@/hooks/useSupabaseUser"

import { Store, StoreTag, CommunityNote } from "@/lib/types"
import { sortSplitTagsByCreatorPercentage, sortTagsByConfiguredOrder } from "@/lib/utils"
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

export default function StoreDetailClient({ storeId }: { storeId: string }) {
  const { user } = useSupabaseUser()
  const [store, setStore] = useState<Store | null>(null)
  const [storeTags, setStoreTags] = useState<StoreTag[]>([])
  const [notes, setNotes] = useState<CommunityNote[]>([])
  const [shopNote, setShopNote] = useState<CommunityNote | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [listingEdits, setListingEdits] = useState<ListingEdit[]>([])
  
  // Note form state
  const [showNoteForm, setShowNoteForm] = useState(false)
  const [noteText, setNoteText] = useState("")
  const [isAnonymous, setIsAnonymous] = useState(false)
  const [hasStockedHere, setHasStockedHere] = useState(false)
  const [noteError, setNoteError] = useState<string | null>(null)
  const [noteSubmitted, setNoteSubmitted] = useState(false)
  const [userHasNote, setUserHasNote] = useState(false)
  
  // Edit note state
  const [editingNote, setEditingNote] = useState<CommunityNote | null>(null)
  const [editText, setEditText] = useState("")
  const [editAnonymous, setEditAnonymous] = useState(false)
  const [editHasStockedHere, setEditHasStockedHere] = useState(false)
  const [editError, setEditError] = useState<string | null>(null)
  
  // Delete note state
  const [deletingNote, setDeletingNote] = useState<CommunityNote | null>(null)
  
  // Store submitter state
  const [storeSubmitter, setStoreSubmitter] = useState<{ display_name: string | null; permalink: string | null } | null>(null)
  const [isOwner, setIsOwner] = useState(false)

  useEffect(() => {
    const fetchStore = async () => {
      if (!storeId) return

      try {
        setLoading(true)
        setError(null)

        // First try to find by permalink (approved stores only)
        let { data: storeData, error: storeError } = await supabase
          .from('stores')
          .select('*')
          .eq('permalink', storeId)
          .eq('approved', true)
          .single()

        // If not found by permalink, try by ID (approved stores only)
        if (!storeData && storeError) {
          const { data: storeById, error: storeByIdError } = await supabase
            .from('stores')
            .select('*')
            .eq('id', storeId)
            .eq('approved', true)
            .single()

          if (storeByIdError) {
            throw new Error('Shop not found')
          }
          storeData = storeById
        }

        if (storeData) {
          setStore(storeData)
          setListingEdits(await fetchListingEdits({ column: "store_id", id: storeData.id }))

          // Fetch store submitter's information
          let staffUserId: string | null = null
          if (storeData.submitted_by) {
            const [{ data: submitterData, error: submitterError }, { data: matchesContact, error: matchError }] = await Promise.all([
              supabase
                .from('profiles')
                .select('display_name, permalink')
                .eq('id', storeData.submitted_by)
                .single(),
              supabase.rpc('store_submitter_matches_contact', { p_store_id: storeData.id }),
            ])

            if (!submitterError && submitterData) {
              setStoreSubmitter({
                display_name: submitterData.display_name,
                permalink: submitterData.permalink ?? null,
              })
            }

            if (matchError) {
              console.error('Failed to check shop staff badge:', matchError)
              setIsOwner(false)
            } else {
              const staffMatch = Boolean(matchesContact)
              setIsOwner(staffMatch)
              if (staffMatch) staffUserId = storeData.submitted_by
            }
          }

          // Fetch store tags
          const { data: tagsData, error: tagsError } = await supabase
            .from('store_tags')
            .select(`
              id,
              store_id,
              tag_id,
              tags!inner(id, label, category)
            `)
            .eq('store_id', storeData.id)

          if (!tagsError && tagsData) {
            // Transform the data to match our interface
            const transformedTags = tagsData.map((item: any) => ({
              id: item.id,
              store_id: item.store_id,
              tag_id: item.tag_id,
              tag: item.tags
            }))
            setStoreTags(transformedTags)
          }

          // Fetch store notes
          const { data: notesData, error: notesError } = await supabase
            .from('community_notes')
            .select(`
              id,
              store_id,
              user_id,
              text,
              anonymous,
              has_stocked_here,
              submitted_at
            `)
            .eq('store_id', storeData.id)
            .order('submitted_at', { ascending: false })



          if (notesError) {
            console.warn('Error fetching notes (table may not exist yet):', notesError)
            // Continue without notes if table doesn't exist
            setShopNote(null)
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
            
            const transformedNotes = notesData.map((note: any) => ({
              id: note.id,
              store_id: note.store_id,
              user_id: note.user_id,
              text: note.text,
              anonymous: note.anonymous,
              has_stocked_here: note.has_stocked_here || false,
              submitted_at: note.submitted_at,
              user: note.user_id && !note.anonymous ? userProfiles[note.user_id] : null
            }))

            const split = pickStaffNote(transformedNotes, staffUserId)
            setShopNote(split.staffNote)
            setNotes(split.communityNotes)
          }

          // Check if current user has already submitted a note
          if (user) {
            const { data: userNote } = await supabase
              .from('community_notes')
              .select('id')
              .eq('store_id', storeData.id)
              .eq('user_id', user.id)
              .single()

            setUserHasNote(!!userNote)
          }
        }
      } catch (error) {
        console.error('Error fetching store:', error)
        setError('Shop not found')
      } finally {
        setLoading(false)
      }
    }

    fetchStore()
  }, [storeId, user?.id])

  const handleNoteSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    setNoteError(null)

    if (!noteText.trim()) {
      setNoteError('Please share your experience')
      return
    }

    if (!store) {
      return
    }

    try {
      const { error } = await supabase
        .from('community_notes')
        .insert({
          store_id: store.id,
          user_id: user?.id || null,
          text: noteText.trim(),
          anonymous: isAnonymous,
          has_stocked_here: hasStockedHere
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
      setHasStockedHere(false)
      setUserHasNote(true)

      // Refresh notes
      const { data: notesData } = await supabase
        .from('community_notes')
        .select(`
          id,
          store_id,
          user_id,
          text,
          anonymous,
          has_stocked_here,
          submitted_at
        `)
        .eq('store_id', store.id)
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
            .select('id, display_name, permalink, profile_image')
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
          store_id: note.store_id,
          user_id: note.user_id,
          text: note.text,
          anonymous: note.anonymous,
          has_stocked_here: note.has_stocked_here || false,
          submitted_at: note.submitted_at,
          user: note.user_id && !note.anonymous ? userProfiles[note.user_id] : null
        }))
        const split = pickStaffNote(
          transformedNotes,
          isOwner && store.submitted_by ? store.submitted_by : null
        )
        setShopNote(split.staffNote)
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
    setEditHasStockedHere(note.has_stocked_here)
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
          anonymous: editAnonymous,
          has_stocked_here: editHasStockedHere
        })
        .eq('id', editingNote.id)
        .eq('user_id', user?.id)

      if (error) {
        console.error('Error updating note:', error)
        setEditError('Failed to update note. Please try again.')
        return
      }

      // Refresh notes
      const { data: notesData } = await supabase
        .from('community_notes')
        .select(`
          id,
          store_id,
          user_id,
          text,
          anonymous,
          has_stocked_here,
          submitted_at
        `)
        .eq('store_id', store?.id)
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
            .select('id, display_name, permalink, profile_image')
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
          store_id: note.store_id,
          user_id: note.user_id,
          text: note.text,
          anonymous: note.anonymous,
          has_stocked_here: note.has_stocked_here || false,
          submitted_at: note.submitted_at,
          user: note.user_id && !note.anonymous ? userProfiles[note.user_id] : null
        }))
        const split = pickStaffNote(
          transformedNotes,
          isOwner && store?.submitted_by ? store.submitted_by : null
        )
        setShopNote(split.staffNote)
        setNotes(split.communityNotes)
      }

      // Reset edit state
      setEditingNote(null)
      setEditText("")
      setEditAnonymous(false)
      setEditHasStockedHere(false)
    } catch (err) {
      console.error('Error updating note:', err)
      setEditError('Failed to update note. Please try again.')
    }
  }

  const handleCancelEdit = () => {
    setEditingNote(null)
    setEditText("")
    setEditAnonymous(false)
    setEditHasStockedHere(false)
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
      setShopNote(prev => prev?.id === deletingNote.id ? null : prev)
      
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

  if (error || !store) {
    return (
      <div className="min-h-screen bg-stone-50 font-serif">
        <div className="mx-auto max-w-[1100px] px-4 py-8 text-center">
          <AlertCircle className="mx-auto mb-4 h-16 w-16 text-stone-400" />
          <h1 className="mb-2 text-2xl font-semibold text-stone-800">Shop Not Found</h1>
          <p className="mb-6 text-stone-600">The shop you&apos;re looking for doesn&apos;t exist or has been removed.</p>
          <Link href="/shops">
            <Button className="bg-rose-500 text-white hover:bg-rose-600">Back to shops</Button>
          </Link>
        </div>
      </div>
    )
  }

  const tagsByCategory = storeTags.reduce((acc, storeTag) => {
    const category = storeTag.tag.category
    if (!acc[category]) acc[category] = []
    acc[category].push(storeTag.tag)
    return acc
  }, {} as Record<string, typeof storeTags[number]["tag"][]>)

  if (tagsByCategory.split) {
    tagsByCategory.split = sortSplitTagsByCreatorPercentage(tagsByCategory.split)
  }
  const shopTypeTags = sortTagsByConfiguredOrder(tagsByCategory.shop_type || [], "shop_type")
  const stockingGroups = Object.entries(tagsByCategory)
    .filter(([category]) => category !== "shop_type")
    .map(([category, tags]) => ({ category, tags }))

  const lat = store.latitude != null ? Number(store.latitude) : NaN
  const lng = store.longitude != null ? Number(store.longitude) : NaN
  const hasCoords = Number.isFinite(lat) && Number.isFinite(lng)
  const location = [store.city, store.state, store.country].filter(Boolean).join(", ")
  const suggestHref = user
    ? `/store/${store.id}/suggest-edit`
    : `/login?redirect=/store/${store.id}/suggest-edit`
  return (
    <>
      <PlaceDetailLayout
        kind="store"
        crumb={<PlaceCrumb href="/shops" label="Shops" name={store.name} />}
        ident={
          <PlaceIdent
            name={store.name}
            location={location}
            typePills={
              shopTypeTags.length > 0 ? (
                <div className="flex flex-wrap items-center gap-1">
                  <PlaceTagPills tags={shopTypeTags} className="contents" />
                  <TagCategoryInfoModalButton category="shop_type" />
                </div>
              ) : null
            }
            save={<PlaceSaveButton entityType="store" entityId={store.id} />}
          />
        }
        visit={
          <>
            {hasCoords ? (
              <PlaceMap latitude={lat} longitude={lng} name={store.name} pinType="store" />
            ) : null}
            <VisitFacts
              address={store.address}
              city={store.city}
              state={store.state}
              country={store.country}
              website={store.website}
              email={store.email}
            />
            <AboutThisListing
              kind="store"
              status={isOwner ? "Added by shop staff" : "Community submitted"}
              createdAt={store.created_at}
              updatedAt={store.updated_at || store.created_at}
              addedBy={storeSubmitter}
              edits={listingEdits}
              suggestHref={suggestHref}
            />
          </>
        }
      >
        {shopNote?.text?.trim() ? (
          <StaffNoteSection
            title="Note from the shop"
            note={shopNote}
            userId={user?.id}
            editing={editingNote?.id === shopNote.id}
            editText={editText}
            editError={editError}
            onEditTextChange={setEditText}
            onUpdate={handleUpdateNote}
            onCancelEdit={handleCancelEdit}
            onEdit={() => handleEditNote(shopNote)}
            onDelete={() => handleDeleteNote(shopNote)}
          />
        ) : null}
        <PlaceTermsList title="Stocking terms" groups={stockingGroups} />
        <SuggestEditCta suggestHref={suggestHref} />
        <div className="mt-6">
          <CommunityNotesSection
            notes={notes}
            userId={user?.id}
            loginHref={`/login?redirect=/store/${store.permalink || store.id}`}
            badgeForNote={(note) =>
              note.has_stocked_here ? (
                <Badge variant="outline" className="border-rose-200 bg-rose-50 text-xs text-rose-700">
                  has stocked zines here
                </Badge>
              ) : null
            }
            extraCreate={{
              id: "hasStockedHere",
              label: "I have stocked zines at this location",
              checked: hasStockedHere,
              onCheckedChange: setHasStockedHere,
            }}
            extraEdit={{
              id: "editHasStockedHere",
              label: "I have stocked zines at this location",
              checked: editHasStockedHere,
              onCheckedChange: setEditHasStockedHere,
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
              setHasStockedHere(false)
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
          {...(deletingNote.id === shopNote?.id
            ? {
                title: "Delete Note from the Shop",
                description:
                  "Are you sure you want to delete this note from the shop? This action cannot be undone.",
              }
            : {})}
        />
      ) : null}
    </>
  )
}
