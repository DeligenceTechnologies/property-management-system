// Import Link for opening the normal tenant details page
import { Link } from 'react-router-dom'

// CommunicationTenantTable renders tenants with checkboxes for communication scope
function CommunicationTenantTable({ tenants, selectedTenantIds = [], onToggleTenant }) {
  // Show empty state when filters return no tenants
  if (tenants.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center shadow-sm">
        <p className="text-lg font-bold text-slate-900">No tenants found</p>
        <p className="mt-2 text-sm text-slate-500">
          Add tenants in Supabase Auth and profiles, or adjust the filters.
        </p>
      </div>
    )
  }

  // Return selectable tenant table
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[820px] text-left">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Select</th>
              <th className="px-4 py-3">Tenant Name</th>
              <th className="px-4 py-3">Building ID</th>
              <th className="px-4 py-3">Flat Number</th>
            </tr>
          </thead>
          <tbody>
            {tenants.map((tenant) => {
              // Check whether this row is selected
              const isSelected = selectedTenantIds.includes(tenant.id)

              // Return one selectable row
              return (
                <tr
                  key={tenant.id}
                  className="border-b border-slate-100 last:border-0 hover:bg-violet-50/40"
                >
                  <td className="px-4 py-4">
                    <label
                      className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-bold ${
                        isSelected
                          ? 'bg-violet-700 text-white'
                          : 'border border-slate-200 bg-white text-slate-600 hover:bg-violet-50'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => onToggleTenant(tenant)}
                        className="h-4 w-4 accent-violet-700"
                      />
                      {isSelected ? 'Selected' : 'Select'}
                    </label>
                  </td>
                  <td className="px-4 py-4">
                    <Link
                      to={`/manager/tenants/${tenant.id}`}
                      className="font-semibold text-slate-950 hover:text-violet-700"
                    >
                      {tenant.full_name || 'Unnamed Tenant'}
                    </Link>
                  </td>
                  <td className="px-4 py-4 text-sm text-slate-600">
                    {tenant.building_id || '-'}
                  </td>
                  <td className="px-4 py-4 text-sm text-slate-600">
                    {tenant.flat_number || '-'}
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

// Export selectable communication table
export default CommunicationTenantTable
