// Import icons for building card actions
import { BellRing, Building2, FileUp } from 'lucide-react'

// BuildingCard renders one reusable building card
function BuildingCard({ building, onAddNotification, onAddDocument }) {
  // Return building card UI
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      {/* Building card header */}
      <div className="flex items-start gap-4">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-violet-700">
          <Building2 size={28} />
        </div>

        <div>
          <h2 className="text-2xl font-bold text-slate-950">{building.name}</h2>
          <p className="mt-1 text-sm font-semibold text-slate-500">
            Building ID: {building.id}
          </p>
        </div>
      </div>

      {/* Building action buttons */}
      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => onAddNotification(building)}
          className="flex h-12 items-center justify-center gap-2 rounded-xl bg-violet-700 px-4 text-sm font-bold text-white shadow-lg shadow-violet-700/20 hover:bg-violet-800"
        >
          <BellRing size={17} />
          Add Notification
        </button>

        <button
          type="button"
          onClick={() => onAddDocument(building)}
          className="flex h-12 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-bold text-white shadow-lg shadow-emerald-600/20 hover:bg-emerald-700"
        >
          <FileUp size={17} />
          Add Document
        </button>
      </div>
    </article>
  )
}

// Export reusable building card
export default BuildingCard
