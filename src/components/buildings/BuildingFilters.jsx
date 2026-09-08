// BuildingFilters renders manager building page filters
function BuildingFilters({ filters, onFilterChange }) {
  // Function to update one local filter field
  const updateFilter = (fieldName, value) => {
    onFilterChange({
      ...filters,
      [fieldName]: value,
    })
  }

  // Return filter controls
  return (
    <div className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-2">
      {/* Building filter */}
      <label>
        <span className="text-sm font-semibold text-slate-700">Property</span>
        <select
          value={filters.buildingId}
          onChange={(event) => updateFilter('buildingId', event.target.value)}
          className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-violet-500"
        >
          <option value="all">All Properties</option>
          <option value="A">Property A</option>
          <option value="B">Property B</option>
          <option value="C">Property C</option>
          <option value="D">Property D</option>
        </select>
      </label>

      {/* Category / Type filter */}
      <label>
        <span className="text-sm font-semibold text-slate-700">Category / Type</span>
        <select
          value={filters.categoryType}
          onChange={(event) => updateFilter('categoryType', event.target.value)}
          className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-violet-500"
        >
          <option value="all">All Categories</option>
          <option value="General">General</option>
          <option value="Payment">Payment</option>
          <option value="Lease">Lease</option>
          <option value="Maintenance">Maintenance</option>
          <option value="Document">Document</option>
          <option value="Parking">Parking</option>
          <option value="Security">Security</option>
          <option value="Emergency">Emergency</option>
          <option value="Other">Other</option>
        </select>
      </label>
    </div>
  )
}

// Export filters for ManageBuildings page
export default BuildingFilters
