// TenantNotificationFilters renders local filters for the tenant notifications page
function TenantNotificationFilters({ filters, notificationTypes, onFilterChange }) {
  // Function to update one controlled filter
  const updateFilter = (fieldName, value) => {
    onFilterChange({
      ...filters,
      [fieldName]: value,
    })
  }

  // Return filter controls
  return (
    <div className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-2">
      {/* Read notification scope */}
      <label>
        <span className="text-sm font-semibold text-slate-700">Scope</span>
        <select
          value={filters.scope}
          onChange={(event) => updateFilter('scope', event.target.value)}
          className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-emerald-500"
        >
          <option value="all">All</option>
          <option value="personal">Personal</option>
          <option value="building">Property</option>
        </select>
      </label>

      {/* Notification type filter */}
      <label>
        <span className="text-sm font-semibold text-slate-700">Notification Type</span>
        <select
          value={filters.notificationType}
          onChange={(event) => updateFilter('notificationType', event.target.value)}
          className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-emerald-500"
        >
          <option value="all">All Types</option>
          {notificationTypes.map((notificationType) => (
            <option key={notificationType} value={notificationType}>
              {notificationType}
            </option>
          ))}
        </select>
      </label>
    </div>
  )
}

// Export tenant notification filters
export default TenantNotificationFilters
