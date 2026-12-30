import { Button } from "@/components/ui/button"

export function DeleteNoteDialog({
  onCancel,
  onConfirm,
  title = "Delete Community Note",
  description = "Are you sure you want to delete your community note? This action cannot be undone.",
}: {
  onCancel: () => void
  onConfirm: () => void
  title?: string
  description?: string
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="mx-4 w-full max-w-md rounded-lg bg-white p-6 shadow-lg">
        <h3 className="mb-4 text-lg font-semibold text-stone-800">{title}</h3>
        <p className="mb-6 text-stone-600">{description}</p>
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
