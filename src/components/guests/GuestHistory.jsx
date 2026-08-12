// Import history row component
import GuestHistoryRow from './GuestHistoryRow'

// GuestHistory shows tenant-created passes
function GuestHistory({ visits, activeFilter, onFilterChange, onViewPass, onCancel }) {
  // Filter visits by computed status
  const filteredVisits =
    activeFilter === 'All'
      ? visits
      : visits.filter((visit) => visit.computed_status === activeFilter)

  // Return history section
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      {/* Section header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-950">Guest Pass History</h2>
          <p className="mt-1 text-sm text-slate-500">
            View upcoming, active, expired, and cancelled guest passes.
          </p>
        </div>

        {/* Simple status filter */}
        <select
          value={activeFilter}
          onChange={(event) => onFilterChange(event.target.value)}
          className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 outline-none focus:border-emerald-500"
        >
          {['All', 'Upcoming', 'Active', 'Expired', 'Cancelled'].map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
      </div>

      {/* Empty state */}
      {filteredVisits.length === 0 && (
        <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
          <p className="text-sm font-semibold text-slate-500">No guest passes found.</p>
        </div>
      )}

      {/* History table */}
      {filteredVisits.length > 0 && (
        <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200">
          <div className="overflow-x-auto">
            <table className="w-full min-w-190 text-left">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Guest Names</th>
                  <th className="px-4 py-3">Count</th>
                  <th className="px-4 py-3">Visit From</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredVisits.map((visit) => (
                  <GuestHistoryRow
                    key={visit.id}
                    visit={visit}
                    onViewPass={onViewPass}
                    onCancel={onCancel}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  )
}

// Export guest history
export default GuestHistory
