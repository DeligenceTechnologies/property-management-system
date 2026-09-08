// TenantDetailsForm renders editable tenant details for managers
function TenantDetailsForm({
  tenantValues,
  isEditing,
  isSaving,
  successMessage,
  errorMessage,
  onStartEditing,
  onCancelEditing,
  onInputChange,
  onSubmit,
}) {
  // Small helper keeps every input visually consistent
  const inputClass =
    'mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-violet-500 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500'

  // Return tenant details form
  return (
    <form
      onSubmit={onSubmit}
      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      {/* Details form header */}
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-950">Tenant Details</h2>
          <p className="mt-2 text-sm text-slate-500">
            {isEditing
              ? 'Edit tenant contact and property information, then save changes.'
              : 'Details are read-only until you click Edit Details.'}
          </p>
        </div>

        {/* Edit button unlocks tenant fields */}
        {!isEditing && (
          <button
            type="button"
            onClick={onStartEditing}
            className="h-11 rounded-xl bg-violet-700 px-5 text-sm font-bold text-white shadow-lg shadow-violet-700/20 hover:bg-violet-800"
          >
            Edit Details
          </button>
        )}
      </div>

      {/* Error message */}
      {errorMessage && (
        <p className="mb-5 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">
          {errorMessage}
        </p>
      )}

      {/* Success message */}
      {successMessage && (
        <p className="mb-5 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">
          {successMessage}
        </p>
      )}

      {/* Tenant form fields */}
      <div className="grid gap-5 md:grid-cols-2">
        {/* Full name input */}
        <label>
          <span className="text-sm font-semibold text-slate-700">Full Name</span>
          <input
            type="text"
            name="full_name"
            value={tenantValues.full_name || ''}
            onChange={onInputChange}
            disabled={!isEditing || isSaving}
            className={inputClass}
          />
        </label>

        {/* Email input stores profile contact email, not Supabase Auth password login */}
        <label>
          <span className="text-sm font-semibold text-slate-700">Email</span>
          <input
            type="email"
            name="email"
            value={tenantValues.email || ''}
            onChange={onInputChange}
            disabled={!isEditing || isSaving}
            className={inputClass}
          />
        </label>

        {/* Building id input */}
        <label>
          <span className="text-sm font-semibold text-slate-700">Property ID</span>
          <input
            type="text"
            name="building_id"
            value={tenantValues.building_id || ''}
            onChange={onInputChange}
            disabled={!isEditing || isSaving}
            className={inputClass}
          />
        </label>

        {/* Floor number input */}
        <label>
          <span className="text-sm font-semibold text-slate-700">Floor Number</span>
          <input
            type="text"
            name="floor"
            value={tenantValues.floor || ''}
            onChange={onInputChange}
            disabled={!isEditing || isSaving}
            className={inputClass}
          />
        </label>

        {/* Flat number input */}
        <label>
          <span className="text-sm font-semibold text-slate-700">Unit Number</span>
          <input
            type="text"
            name="flat_number"
            value={tenantValues.flat_number || ''}
            onChange={onInputChange}
            disabled={!isEditing || isSaving}
            className={inputClass}
          />
        </label>

        {/* Parking slot input is managed by manager only */}
        <label>
          <span className="text-sm font-semibold text-slate-700">
            Assigned parking space
          </span>
          <input
            type="text"
            name="parking_slot_allotted"
            value={tenantValues.parking_slot_allotted || ''}
            onChange={onInputChange}
            disabled={!isEditing || isSaving}
            className={inputClass}
          />
        </label>

        {/* Phone number input */}
        <label>
          <span className="text-sm font-semibold text-slate-700">Phone Number</span>
          <input
            type="text"
            name="phone"
            value={tenantValues.phone || ''}
            onChange={onInputChange}
            disabled={!isEditing || isSaving}
            className={inputClass}
          />
        </label>

        {/* Emergency contact input */}
        <label>
          <span className="text-sm font-semibold text-slate-700">
            Emergency Contact Number
          </span>
          <input
            type="text"
            name="emergency_contact"
            value={tenantValues.emergency_contact || ''}
            onChange={onInputChange}
            disabled={!isEditing || isSaving}
            className={inputClass}
          />
        </label>

        {/* Family member count uses number input */}
        <label>
          <span className="text-sm font-semibold text-slate-700">
            Total Family Members
          </span>
          <input
            type="number"
            name="total_family_members"
            value={tenantValues.total_family_members || ''}
            onChange={onInputChange}
            disabled={!isEditing || isSaving}
            className={inputClass}
          />
        </label>
      </div>

      {/* Save and cancel buttons appear only while editing */}
      {isEditing && (
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <button
            type="submit"
            disabled={isSaving}
            className="h-12 rounded-xl bg-violet-700 px-6 text-sm font-bold text-white shadow-lg shadow-violet-700/20 hover:bg-violet-800 disabled:bg-violet-300"
          >
            {isSaving ? 'Saving...' : 'Save Tenant Details'}
          </button>

          <button
            type="button"
            onClick={onCancelEditing}
            disabled={isSaving}
            className="h-12 rounded-xl border border-slate-200 bg-white px-6 text-sm font-bold text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Cancel
          </button>
        </div>
      )}
    </form>
  )
}

// Export details form for TenantDetails page
export default TenantDetailsForm
