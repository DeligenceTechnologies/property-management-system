import PublicationScheduleFields from '../common/PublicationScheduleFields'
// Notification types available to managers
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

// ManagerNotificationModal handles both create and edit modes
function ManagerNotificationModal({
  isOpen,
  mode,
  formValues,
  isSaving, 
  errorMessage,
  scopeLabel = 'Personal',
  helperText = 'Scope is personal because this notification belongs to the selected tenant.',
  onClose,
  onFormChange,
  onSubmit,
}) {
  // Do not show modal while it is closed
  if (!isOpen) {
    return null
  }

  // Toggle modal between create and edit mode
  const isEditMode = mode === 'edit'

  // Function to update one controlled form field
  const updateField = (fieldName, value) => {
    onFormChange({
      ...formValues,
      [fieldName]: value,
    })
  }

  // Function to close only from backdrop when not saving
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
        {/* Prevent modal click bubbling so inside clicks do not close the modal */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-950">
              {isEditMode ? 'Update Notification' : 'Create Notification'}
            </h2>
            <p className="mt-1 text-sm text-slate-500">{helperText}</p>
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

        {/* Modal validation error */}
        {errorMessage && (
          <p className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">
            {errorMessage}
          </p>
        )}

        {/* Notification form */}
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
            <span className="text-sm font-semibold text-slate-700">
              Notification Message
            </span>
            <textarea
              maxLength="2000"
              value={formValues.message}
              onChange={(event) => updateField('message', event.target.value)}
              className="mt-2 min-h-32 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-violet-500"
              required
            />
          </label>

          {/* Notification type dropdown */}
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

          {/* Read notification scope */}
          <label>
            <span className="text-sm font-semibold text-slate-700">
              Notification Scope
            </span>
            <input
              type="text"
              value={scopeLabel}
              disabled
              className="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-slate-100 px-3 text-sm font-semibold text-slate-500"
            />
          </label>
          <PublicationScheduleFields formValues={formValues} onFormChange={onFormChange} />


          {/* Boolean visibility checkbox */}
          <label className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 md:col-span-2">
            <input
              type="checkbox"
              checked={formValues.deliveryMode === 'later' ? false : formValues.visibleToTenant}
              disabled={formValues.deliveryMode === 'later'}
              onChange={(event) => updateField('visibleToTenant', event.target.checked)}
              className="h-4 w-4 accent-violet-700"
            />
            <span className="text-sm font-semibold text-slate-700">
              Visible to Tenant
            </span>
          </label>

          {/* Submit button */}
          <button
            type="submit"
            disabled={isSaving}
            className="h-12 rounded-xl bg-violet-700 text-sm font-bold text-white shadow-lg shadow-violet-700/20 transition hover:bg-violet-800 disabled:cursor-not-allowed disabled:bg-violet-300 md:col-span-2"
          >
            {isSaving
              ? 'Saving...'
              : isEditMode
                ? 'Update Notification'
                : 'Create Notification'}
          </button>
        </form>
      </div>
    </div>
  )
}

// Export modal for manager selected tenant notifications
export default ManagerNotificationModal
