// Format date and time values for table display
function formatDateTime(value) {
  return value ? new Date(value).toLocaleString() : '-'
}

// GuestHistoryRow renders one tenant guest visit row
function GuestHistoryRow({ visit, onViewPass, onCancel }) {
  // Guest names are stored in child guest_members rows
  const guestNames = (visit.guest_members || [])
    .map((guest) => guest.full_name)
    .filter(Boolean)
    .join(', ')

  // Status comes from computed frontend status
  const status = visit.computed_status || 'Upcoming'

  // Return one row
  return (
    <tr className="border-b border-slate-100 last:border-0">
      <td className="px-4 py-4 font-semibold text-slate-950">{guestNames || '-'}</td>
      <td className="px-4 py-4 text-sm text-slate-600">{visit.guest_count}</td>
      <td className="px-4 py-4 text-sm text-slate-600">
        {formatDateTime(visit.valid_from)}
      </td>
      <td className="px-4 py-4">
        <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
          {status}
        </span>
      </td>
      <td className="px-4 py-4">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onViewPass(visit)}
            className="h-9 rounded-lg border border-slate-200 px-3 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            View QR
          </button>
          {status !== 'Cancelled' && (
            <button
              type="button"
              onClick={() => onCancel(visit)}
              className="h-9 rounded-lg border border-red-200 px-3 text-xs font-bold text-red-600 hover:bg-red-50"
            >
              Cancel
            </button>
          )}
        </div>
      </td>
    </tr>
  )
}

// Export history row
export default GuestHistoryRow
