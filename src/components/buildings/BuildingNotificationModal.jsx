// Notification types available for building notifications
const NOTIFICATION_TYPES = [
  'General',
  'Payment',
  'Lease',
  'Maintenance',
  'Document',
  'Parking',
  'Amenity',
  'Security',
  'Emergency',
  'Other',
]

// BuildingNotificationModal creates a building-wide notification
function BuildingNotificationModal({
  isOpen,
  formValues,
  isSaving,
  errorMessage,
  onClose,
  onFormChange,
  onSubmit,
}) {
  // Do not render when modal is closed
  if (!isOpen) {
    return null
  }

  // Function to update one controlled field
  const updateField = (fieldName, value) => {
    onFormChange({
      ...formValues,
      [fieldName]: value,
    })
  }

  // Close on backdrop click unless saving
  const handleBackdropClick = () => {
    if (!isSaving) {
      onClose()
    }
  }

  // Return modal UI
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-3 sm:p-4"
      onClick={handleBackdropClick}
    >
      <div
        className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-4 shadow-2xl sm:p-6"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Prevent inside modal clicks from bubbling to backdrop */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-950">
              Add Property Notification
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Default target is the property card you clicked.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="rounded-lg px-3 py-2 text-sm font-bold text-slate-500 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Close
          </button>
        </div>

        {/* Modal error message */}
        {errorMessage && (
          <p className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">
            {errorMessage}
          </p>
        )}

        {/* Building notification form */}
        <form className="mt-6 grid gap-4 md:grid-cols-2" onSubmit={onSubmit}>
          {/* Notification title */}
          <label className="md:col-span-2">
            <span className="text-sm font-semibold text-slate-700">
              Notification Title
            </span>
            <input
              type="text"
              maxLength="150"
              value={formValues.title}
              onChange={(event) => updateField('title', event.target.value)}
              className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-violet-500"
              required
            />
          </label>

          {/* Notification message */}
          <label className="md:col-span-2">
            <span className="text-sm font-semibold text-slate-700">Message</span>
            <textarea
              maxLength="2000"
              value={formValues.message}
              onChange={(event) => updateField('message', event.target.value)}
              className="mt-2 min-h-32 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-violet-500"
              required
            />
          </label>

          {/* Notification type */}
          <label>
            <span className="text-sm font-semibold text-slate-700">Notification Type</span>
            <select
              value={formValues.notificationType}
              onChange={(event) => updateField('notificationType', event.target.value)}
              className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-violet-500"
              required
            >
              <option value="">Select Type</option>
              {NOTIFICATION_TYPES.map((notificationType) => (
                <option key={notificationType} value={notificationType}>
                  {notificationType}
                </option>
              ))}
            </select>
          </label>

          {/* Target building, including All Buildings */}
          <label>
            <span className="text-sm font-semibold text-slate-700">Target Property</span>
            <select
              value={formValues.targetBuilding}
              onChange={(event) => updateField('targetBuilding', event.target.value)}
              className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-violet-500"
              required
            >
              <option value="A">Property A</option>
              <option value="B">Property B</option>
              <option value="C">Property C</option>
              <option value="D">Property D</option>
              <option value="all">All Properties</option>
            </select>
          </label>

          {/* Visibility defaults to true */}
          <label className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 md:col-span-2">
            <input
              type="checkbox"
              checked={formValues.visibleToTenant}
              onChange={(event) => updateField('visibleToTenant', event.target.checked)}
              className="h-4 w-4 accent-violet-700"
            />
            <span className="text-sm font-semibold text-slate-700">
              Visible to tenants
            </span>
          </label>

          {/* Submit button */}
          <button
            type="submit"
            disabled={isSaving}
            className="h-12 rounded-xl bg-violet-700 text-sm font-bold text-white shadow-lg shadow-violet-700/20 transition hover:bg-violet-800 disabled:cursor-not-allowed disabled:bg-violet-300 md:col-span-2"
          >
            {isSaving ? 'Saving...' : 'Create Notification'}
          </button>
        </form>
      </div>
    </div>
  )
}

// Export building notification modal
export default BuildingNotificationModal
