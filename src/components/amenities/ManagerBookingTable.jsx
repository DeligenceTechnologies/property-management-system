// Import status badge
import BookingStatusBadge from './BookingStatusBadge'

// ManagerBookingTable shows booking rows for one manager tab
function ManagerBookingTable({ bookings, tenantsById, onApprove, onDecline }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full min-w-245 text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Tenant Name</th>
              <th className="px-4 py-3">Building</th>
              <th className="px-4 py-3">Flat</th>
              <th className="px-4 py-3">Amenity</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Time Slot</th>
              <th className="px-4 py-3">Guests</th>
              <th className="px-4 py-3">Purpose</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {bookings.length === 0 && (
              <tr>
                <td colSpan={10} className="px-4 py-8 text-center font-semibold text-slate-500">
                  No booking requests in this section.
                </td>
              </tr>
            )}

            {bookings.map((booking) => (
              <tr key={booking.id}>
                <td className="px-4 py-4 font-bold text-slate-950">
                  {tenantsById[booking.tenant_id]?.full_name || 'Tenant'}
                </td>
                <td className="px-4 py-4 font-semibold text-slate-600">{booking.building_id}</td>
                <td className="px-4 py-4 font-semibold text-slate-600">{booking.flat_number}</td>
                <td className="px-4 py-4 font-semibold text-slate-600">{booking.amenity_name}</td>
                <td className="px-4 py-4 font-semibold text-slate-600">{booking.booking_date}</td>
                <td className="px-4 py-4 font-semibold text-slate-600">{booking.time_slot}</td>
                <td className="px-4 py-4 font-semibold text-slate-600">{booking.guest_count || '-'}</td>
                <td className="max-w-xs px-4 py-4 font-semibold text-slate-600">{booking.purpose}</td>
                <td className="px-4 py-4">
                  <BookingStatusBadge status={booking.display_status || booking.status} />
                </td>
                <td className="px-4 py-4">
                  <div className="flex gap-2">
                    {booking.status !== 'approved' && (
                      <button
                        type="button"
                        onClick={() => onApprove(booking)}
                        className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white"
                      >
                        Approve
                      </button>
                    )}
                    {booking.status !== 'declined' && (
                      <button
                        type="button"
                        onClick={() => onDecline(booking)}
                        className="rounded-lg bg-red-600 px-3 py-2 text-xs font-bold text-white"
                      >
                        Decline
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// Export manager table
export default ManagerBookingTable
