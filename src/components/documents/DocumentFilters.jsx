// DocumentFilters component receives filters from manager page through props
function DocumentFilters({ filters, onFilterChange, tenants }) {
  // Function to update one filter field
  const updateFilter = (fieldName, value) => {
    onFilterChange({
      ...filters,
      [fieldName]: value,
    })
  }

  // Return manager filter controls
  return (
    <div className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:grid-cols-2 xl:grid-cols-4">
      {/* Filter by tenant */}
      <select
        value={filters.tenantId}
        onChange={(event) => updateFilter('tenantId', event.target.value)}
        className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 outline-none focus:border-violet-500"
      >
        <option value="">All Tenants</option>
        {tenants.length === 0 && (
          <option value="" disabled>
            No tenant profiles found
          </option>
        )}
        {tenants.map((tenant) => (
          <option key={tenant.id} value={tenant.id}>
            {tenant.full_name}
          </option>
        ))}
      </select>

      {/* Filter by building */}
      <input
        type="text"
        value={filters.buildingId}
        onChange={(event) => updateFilter('buildingId', event.target.value)}
        placeholder="Property"
        className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 outline-none focus:border-violet-500"
      />

      {/* Filter by floor */}
      

      {/* Filter by flat number */}
      <input
        type="text"
        value={filters.flatNumber}
        onChange={(event) => updateFilter('flatNumber', event.target.value)}
        placeholder="Unit Number"
        className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 outline-none focus:border-violet-500"
      />

      {/* Filter by document type */}
      <select
        value={filters.documentType}
        onChange={(event) => updateFilter('documentType', event.target.value)}
        className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 outline-none focus:border-violet-500"
      >
        <option value="">Document Type</option>
        <option value="Lease">Lease</option>
        <option value="Payment">Payment</option>
        <option value="Maintenance">Maintenance</option>
        <option value="Notice">Notice</option>
        <option value="ID Proof">ID Proof</option>
        <option value="Other">Other</option>
      </select>

      {/* Filter by upload date */}
      <input
        type="date"
        value={filters.uploadDate}
        onChange={(event) => updateFilter('uploadDate', event.target.value)}
        className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 outline-none focus:border-violet-500"
      />
    </div>
  )
}

// Export filters for manager document page
export default DocumentFilters
