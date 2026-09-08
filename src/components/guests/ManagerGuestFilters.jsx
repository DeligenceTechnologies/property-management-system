// ManagerGuestFilters renders simple local filters for guest invitations
function ManagerGuestFilters({ filters, onFilterChange }) {
  // Shared input styles
  const inputClass =
    'h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-violet-500'

  // Update one filter field
  const updateFilter = (fieldName, value) => {
    onFilterChange({
      ...filters,
      [fieldName]: value,
    })
  }

  // Return filters
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <input
          type="text"
          value={filters.tenantName}
          onChange={(event) => updateFilter('tenantName', event.target.value)}
          placeholder="Tenant name"
          className={inputClass}
        />
        <input
          type="text"
          value={filters.buildingId}
          onChange={(event) => updateFilter('buildingId', event.target.value)}
          placeholder="Property"
          className={inputClass}
        />
        <input
          type="text"
          value={filters.flatNumber}
          onChange={(event) => updateFilter('flatNumber', event.target.value)}
          placeholder="Unit"
          className={inputClass}
        />
        <input
          type="date"
          value={filters.visitDate}
          onChange={(event) => updateFilter('visitDate', event.target.value)}
          className={inputClass}
        />
        <select
          value={filters.status}
          onChange={(event) => updateFilter('status', event.target.value)}
          className={inputClass}
        >
          {['All', 'Upcoming', 'Active', 'Expired', 'Cancelled'].map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
      </div>
    </section>
  )
}

// Export manager guest filters
export default ManagerGuestFilters
