// Format date/time for modal
function formatDateTime(value) {
  return value ? new Date(value).toLocaleString() : '-'
}

// ManagerGuestDetailsModal shows read-only invitation details
function ManagerGuestDetailsModal({ visit, onClose }) {
  // Do not render when no visit is selected
  if (!visit) {
    return null
  }

  // Return modal
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-950">Guest Invitation</h2>
            <p className="mt-1 text-sm text-slate-500">
              Read-only guest invitation details for manager review.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-3 py-2 text-sm font-bold text-slate-500 hover:bg-slate-100"
          >
            Close
          </button>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <p className="text-sm text-slate-600">
            <span className="font-bold text-slate-900">Tenant:</span> {visit.tenant_name}
          </p>
          <p className="text-sm text-slate-600">
            <span className="font-bold text-slate-900">Status:</span>{' '}
            {visit.computed_status}
          </p>
          <p className="text-sm text-slate-600">
            <span className="font-bold text-slate-900">Building:</span>{' '}
            {visit.building_id}
          </p>
          <p className="text-sm text-slate-600">
            <span className="font-bold text-slate-900">Flat:</span> {visit.flat_number}
          </p>
          <p className="text-sm text-slate-600">
            <span className="font-bold text-slate-900">From:</span>{' '}
            {formatDateTime(visit.valid_from)}
          </p>
          <p className="text-sm text-slate-600">
            <span className="font-bold text-slate-900">To:</span>{' '}
            {formatDateTime(visit.valid_until)}
          </p>
        </div>

        <div className="mt-6">
          <h3 className="text-lg font-bold text-slate-950">Guest List</h3>
          <div className="mt-3 space-y-3">
            {(visit.guest_members || []).map((guest, index) => (
              <div key={guest.id} className="rounded-xl border border-slate-200 p-4">
                <p className="font-bold text-slate-950">
                  Guest {index + 1}: {guest.full_name}
                </p>
                <p className="mt-1 text-sm text-slate-500">Phone: {guest.phone}</p>
                <p className="mt-1 text-sm text-slate-500">
                  Vehicle: {guest.vehicle_number || '-'}
                </p>
                <p className="mt-1 text-sm text-slate-500">Age: {guest.age || '-'}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

// Export manager details modal
export default ManagerGuestDetailsModal
