// Scope options used by the Communication Center
const SCOPE_OPTIONS = [
  {
    id: 'all',
    label: 'All Properties',
    description: 'Send to every tenant in every property.',
  },
  {
    id: 'building',
    label: 'Specific Property',
    description: 'Send to tenants in selected properties.',
  },
  {
    id: 'tenant',
    label: 'Specific Tenant',
    description: 'Send to selected tenants.',
  },
]

// Building choices used by manager communication controls
const BUILDING_CHOICES = ['A', 'B', 'C', 'D']

// CommunicationScopeSelector lets the manager choose who receives the message/file
function CommunicationScopeSelector({
  selectedScope,
  selectedBuildings,
  selectedTenants,
  onScopeChange,
  onBuildingToggle,
}) {
  // Return the scope selector UI
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      {/* Section heading */}
      <div>
        <p className="text-sm font-semibold uppercase tracking-wide text-violet-700">
          Communication Center
        </p>
        <h2 className="mt-2 text-2xl font-bold text-slate-950">Scope</h2>
      </div>

      {/* Scope option buttons */}
      <div className="mt-5 grid gap-3 lg:grid-cols-3">
        {SCOPE_OPTIONS.map((option) => {
          // Check whether this option is active
          const isActive = selectedScope === option.id

          // Return one scope button
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => onScopeChange(option.id)}
              className={`rounded-2xl border p-4 text-left transition ${
                isActive
                  ? 'border-violet-300 bg-violet-50 shadow-sm'
                  : 'border-slate-200 bg-white hover:border-violet-200'
              }`}
            >
              <span
                className={`text-sm font-bold ${
                  isActive ? 'text-violet-700' : 'text-slate-900'
                }`}
              >
                {option.label}
              </span>
              <span className="mt-2 block text-sm leading-5 text-slate-500">
                {option.description}
              </span>
            </button>
          )
        })}
      </div>

      {/* Specific building checkboxes */}
      {selectedScope === 'building' && (
        <div className="mt-5">
          <p className="text-sm font-semibold text-slate-700">Select Properties</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {BUILDING_CHOICES.map((buildingId) => (
              <label
                key={buildingId}
                className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 text-sm font-semibold text-slate-700"
              >
                <input
                  type="checkbox"
                  checked={selectedBuildings.includes(buildingId)}
                  onChange={() => onBuildingToggle(buildingId)}
                  className="h-4 w-4 accent-violet-700"
                />
                Property {buildingId}
              </label>
            ))}
          </div>
        </div>
      )}

      {/* Specific tenant selection status */}
      {selectedScope === 'tenant' && (
        <div className="mt-5 rounded-xl bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-600">
          Selected tenants:{' '}
          {selectedTenants.length > 0
            ? selectedTenants.map((tenant) => tenant.full_name || 'Unnamed Tenant').join(', ')
            : 'Choose tenants from the table below'}
        </div>
      )}
    </section>
  )
}

// Export scope selector
export default CommunicationScopeSelector
