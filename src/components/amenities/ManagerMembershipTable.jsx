// Import status badge
import BookingStatusBadge from './BookingStatusBadge'

// ManagerMembershipTable shows membership rows
function ManagerMembershipTable({ memberships, tenantsById, onApprove, onDecline }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full min-w-230 text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Tenant</th>
              <th className="px-4 py-3">Property</th>
              <th className="px-4 py-3">Unit</th>
              <th className="px-4 py-3">Amenity</th>
              <th className="px-4 py-3">Plan</th>
              <th className="px-4 py-3">Start Date</th>
              <th className="px-4 py-3">End Date</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {memberships.length === 0 && (
              <tr>
                <td colSpan={9} className="px-4 py-8 text-center font-semibold text-slate-500">
                  No membership requests in this section.
                </td>
              </tr>
            )}

            {memberships.map((membership) => (
              <tr key={membership.id}>
                <td className="px-4 py-4 font-bold text-slate-950">
                  {tenantsById[membership.tenant_id]?.full_name || 'Tenant'}
                </td>
                <td className="px-4 py-4 font-semibold text-slate-600">{membership.building_id}</td>
                <td className="px-4 py-4 font-semibold text-slate-600">{membership.flat_number}</td>
                <td className="px-4 py-4 font-semibold text-slate-600">{membership.amenity_name}</td>
                <td className="px-4 py-4 font-semibold text-slate-600">{membership.plan}</td>
                <td className="px-4 py-4 font-semibold text-slate-600">{membership.requested_start_date}</td>
                <td className="px-4 py-4 font-semibold text-slate-600">{membership.membership_end || '-'}</td>
                <td className="px-4 py-4">
                  <BookingStatusBadge status={membership.display_status || membership.status} />
                </td>
                <td className="px-4 py-4">
                  <div className="flex gap-2">
                    {membership.status !== 'active' && (
                      <button
                        type="button"
                        onClick={() => onApprove(membership)}
                        className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white"
                      >
                        Approve
                      </button>
                    )}
                    {membership.status !== 'declined' && (
                      <button
                        type="button"
                        onClick={() => onDecline(membership)}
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

// Export membership table
export default ManagerMembershipTable
