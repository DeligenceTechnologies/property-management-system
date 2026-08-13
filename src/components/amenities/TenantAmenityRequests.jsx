// Import badge component
import BookingStatusBadge from './BookingStatusBadge'

// TenantAmenityRequests shows booking and membership history together
function TenantAmenityRequests({ requests, onCancel }) {
  return (
    <section className="mt-8 border-t border-slate-200 pt-6">
      <h2 className="text-xl font-bold text-slate-950">My Requests</h2>

      <div className="mt-4 space-y-3">
        {requests.length === 0 && (
          <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-sm font-semibold text-slate-500">
            No amenity requests yet.
          </p>
        )}

        {requests.map((request) => (
          <div
            key={`${request.kind}-${request.id}`}
            className="flex flex-col gap-3 rounded-xl bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <p className="font-bold text-slate-950">{request.amenity_name}</p>
              <p className="mt-1 text-sm font-semibold text-slate-500">
                {request.kind === 'booking'
                  ? `${request.booking_date} • ${request.time_slot}`
                  : `${request.plan} Membership • Starts ${request.requested_start_date}`}
              </p>
              {request.manager_reason && (
                <p className="mt-2 text-sm font-semibold text-red-600">
                  Reason: {request.manager_reason}
                </p>
              )}
            </div>

            <div className="flex items-center gap-3">
              <BookingStatusBadge status={request.display_status} />
              {request.canCancel && (
                <button
                  type="button"
                  onClick={() => onCancel(request)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

// Export requests list
export default TenantAmenityRequests
