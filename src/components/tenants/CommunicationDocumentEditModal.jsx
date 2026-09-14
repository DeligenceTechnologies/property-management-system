import PublicationScheduleFields from '../common/PublicationScheduleFields'
// Document types used when editing communication center documents
const DOCUMENT_TYPES = [
  'Lease',
  'Identity Proof',
  'Notice',
  'Invoice',
  'Rent Receipt',
  'Parking',
  'Maintenance',
  'Rules',
  'Policy',
  'Other',
]

// CommunicationDocumentEditModal edits document metadata without changing the file
function CommunicationDocumentEditModal({
  isOpen,
  formValues,
  isSaving,
  errorMessage,
  onClose,
  onFormChange,
  onSubmit,
}) {
  // Do not render the modal when it is closed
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

  // Function to close modal from backdrop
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
        className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-4 shadow-2xl sm:p-6"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Modal header */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-950">Edit Document</h2>
            <p className="mt-1 text-sm text-slate-500">
              Update the document name, type, and tenant visibility.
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

        {/* Edit form */}
        <form className="mt-6 grid gap-4" onSubmit={onSubmit}>
          {/* Document name */}
          <label>
            <span className="text-sm font-semibold text-slate-700">Document Name</span>
            <input
              type="text"
              value={formValues.documentName}
              onChange={(event) => updateField('documentName', event.target.value)}
              className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-violet-500"
              required
            />
          </label>

          {/* Document type */}
          <label>
            <span className="text-sm font-semibold text-slate-700">Document Type</span>
            <select
              value={formValues.documentType}
              onChange={(event) => updateField('documentType', event.target.value)}
              className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-violet-500"
              required
            >
              <option value="">Select Type</option>
              {DOCUMENT_TYPES.map((documentType) => (
                <option key={documentType} value={documentType}>
                  {documentType}
                </option>
              ))}
            </select>
          </label>
          <PublicationScheduleFields formValues={formValues} onFormChange={onFormChange} />


          {/* Visibility checkbox */}
          <label className="flex items-center gap-3 rounded-xl border border-slate-200 p-3">
            <input
              type="checkbox"
              checked={formValues.deliveryMode === 'later' ? false : formValues.visibleToTenant}
              disabled={formValues.deliveryMode === 'later'}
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
            className="h-12 rounded-xl bg-violet-700 text-sm font-bold text-white shadow-lg shadow-violet-700/20 transition hover:bg-violet-800 disabled:cursor-not-allowed disabled:bg-violet-300"
          >
            {isSaving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>
    </div>
  )
}

// Export document edit modal
export default CommunicationDocumentEditModal
