// Import one row component
import TenantRow from './TenantRow'

// TenantTable renders the tenant list for managers
function TenantTable({ tenants }) {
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

  // Return tenant table
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[780px] text-left">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Tenant Name</th>
              <th className="px-4 py-3">Property ID</th>
              <th className="px-4 py-3">Unit Number</th>
              <th className="px-4 py-3">Account Status</th>
            </tr>
          </thead>
          <tbody>
            {/* map() converts every tenant object into a visible row */}
            {tenants.map((tenant) => (
              <TenantRow key={tenant.id} tenant={tenant} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// Export table component for manager tenant list
export default TenantTable
