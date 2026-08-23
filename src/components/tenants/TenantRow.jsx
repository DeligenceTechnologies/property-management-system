// Import Link for navigating to the dynamic tenant details route
import { Link } from 'react-router-dom'

// TenantRow renders one tenant table row
function TenantRow({ tenant }) {
  // Account status helps managers know whether an invited tenant has activated later
  const accountStatus = tenant.account_status || 'active'

  // Return one table row
  return (
    <tr className="border-b border-slate-100 last:border-0 hover:bg-violet-50/40">
      {/* Tenant name links to /manager/tenants/:tenantId */}
      <td className="px-4 py-4">
        <Link
          to={`/manager/tenants/${tenant.id}`}
          className="font-semibold text-slate-950 hover:text-violet-700"
        >
          {tenant.full_name || 'Unnamed Tenant'}
        </Link>
      </td>

      {/* Building id column */}
      <td className="px-4 py-4 text-sm text-slate-600">{tenant.building_id || '-'}</td>

      {/* Flat number column */}
      <td className="px-4 py-4 text-sm text-slate-600">{tenant.flat_number || '-'}</td>

      {/* Account status column */}
      <td className="px-4 py-4">
        <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-bold capitalize text-violet-700">
          {accountStatus}
        </span>
      </td>
    </tr>
  )
}

// Export row component for tenant table
export default TenantRow
