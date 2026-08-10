// TenantFilters renders manager filters for the tenant list
function TenantFilters({ filters, onFilterChange }) {
  // Function to update one filter field
  const updateFilter = (fieldName, value) => {
    // Controlled inputs keep React state as the source of truth
    onFilterChange({
      ...filters,
      [fieldName]: value,
    })
  }

  // Return tenant filter inputs
  return (
    <div className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-3">
      {/* Tenant name filter */}
      <label>
        <span className="text-sm font-semibold text-slate-700">Tenant Name</span>
        <input
          type="text"
          value={filters.tenantName}
          onChange={(event) => updateFilter('tenantName', event.target.value)}
          placeholder="Search tenant"
          className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-violet-500"
        />
      </label>

      {/* Building id filter */}
      <label>
        <span className="text-sm font-semibold text-slate-700">Building ID</span>
        <input
          type="text"
          value={filters.buildingId}
          onChange={(event) => updateFilter('buildingId', event.target.value)}
          placeholder="Building"
          className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-violet-500"
        />
      </label>

      {/* Flat number filter */}
      <label>
        <span className="text-sm font-semibold text-slate-700">Flat Number</span>
        <input
          type="text"
          value={filters.flatNumber}
          onChange={(event) => updateFilter('flatNumber', event.target.value)}
          placeholder="Flat"
          className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-violet-500"
        />
      </label>
    </div>
  )
}

// Export filter component for ManageTenants page
export default TenantFilters
