import { Button } from "@/components/ui/button"

export function DeleteNoteDialog({
  onCancel,
  onConfirm,
}: {
  onCancel: () => void
  onConfirm: () => void
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="mx-4 w-full max-w-md rounded-lg bg-white p-6 shadow-lg">
        <p className="mb-6 text-stone-600">Are you sure you want to delete this note?</p>
        <div className="flex justify-end gap-3">
          <Button
            variant="outline"
            onClick={onCancel}
            className="border-stone-300 text-stone-700 hover:bg-stone-50"
          >
            Cancel
          </Button>
          <Button onClick={onConfirm} className="bg-red-500 text-white hover:bg-red-600">
            Delete
          </Button>
        </div>
      </div>
    </div>
  )
}
