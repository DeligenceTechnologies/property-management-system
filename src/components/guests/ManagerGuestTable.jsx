// Format date values for manager table
function formatDate(value) {
  return value ? new Date(value).toLocaleDateString() : '-'
}

// Format time values for manager table
function formatTime(value) {
  return value ? new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'
}

// ManagerGuestTable shows manager-visible guest visits
function ManagerGuestTable({ visits, onViewDetails }) {
  // Empty state
  if (visits.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center shadow-sm">
        <p className="text-sm font-semibold text-slate-500">No guest invitations found.</p>
      </div>
    )
  }

  // Return table
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full min-w-250 text-left">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Tenant Name</th>
              <th className="px-4 py-3">Property</th>
              <th className="px-4 py-3">Unit</th>
              <th className="px-4 py-3">Guest Names</th>
              <th className="px-4 py-3">Count</th>
              <th className="px-4 py-3">Visit Date</th>
              <th className="px-4 py-3">Time</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {visits.map((visit) => {
              // Build readable guest names
              const guestNames = (visit.guest_members || [])
                .map((guest) => guest.full_name)
                .filter(Boolean)
                .join(', ')

              // Return one manager row
              return (
                <tr key={visit.id} className="border-b border-slate-100 last:border-0">
                  <td className="px-4 py-4 font-semibold text-slate-950">
                    {visit.tenant_name}
                  </td>
                  <td className="px-4 py-4 text-sm text-slate-600">{visit.building_id}</td>
                  <td className="px-4 py-4 text-sm text-slate-600">{visit.flat_number}</td>
                  <td className="px-4 py-4 text-sm text-slate-600">{guestNames || '-'}</td>
                  <td className="px-4 py-4 text-sm text-slate-600">{visit.guest_count}</td>
                  <td className="px-4 py-4 text-sm text-slate-600">
                    {formatDate(visit.valid_from)}
                  </td>
                  <td className="px-4 py-4 text-sm text-slate-600">
                    {formatTime(visit.valid_from)} - {formatTime(visit.valid_until)}
                  </td>
                  <td className="px-4 py-4">
                    <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-bold text-violet-700">
                      {visit.computed_status}
                    </span>
                  </td>
                  <td className="px-4 py-4">
                    <button
                      type="button"
                      onClick={() => onViewDetails(visit)}
                      className="h-9 rounded-lg border border-slate-200 px-3 text-xs font-bold text-slate-700 hover:bg-violet-50 hover:text-violet-700"
                    >
                      Details
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// Export manager table
export default ManagerGuestTable
