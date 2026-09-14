import PublicationScheduleFields from '../common/PublicationScheduleFields'
// Document types used by manager uploads for a selected tenant
const DOCUMENT_TYPES = [
  'Lease',
  'Identity Proof',
  'Notice',
  'Invoice',
  'Rent Receipt',
  'Parking',
  'Maintenance',
  'Other',
]

// ManagerDocumentUploadModal uploads documents for the tenant from the route
function ManagerDocumentUploadModal({
  isOpen,
  formValues,
  selectedFile,
  isUploading,
  errorMessage = '',
  title = 'Upload Tenant Document',
  helperText = 'Tenant and property details come from the selected tenant profile.',
  scopeLabel = '',
  onClose,
  onFormChange,
  onFileChange,
  onSubmit,
}) {
  // Do not render modal when it is closed
  if (!isOpen) {
    return null
  }

  // Function to update one form field
  const updateField = (fieldName, value) => {
    // Controlled fields keep React state synchronized with inputs
    onFormChange({
      ...formValues,
      [fieldName]: value,
    })
  }

  // Function to close only when clicking outside the modal
  const handleBackdropClick = () => {
    // Do not close while upload is running
    if (!isUploading) {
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
        {/* Modal header */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-950">{title}</h2>
            <p className="mt-1 text-sm text-slate-500">{helperText}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isUploading}
            className="rounded-lg px-3 py-2 text-sm font-bold text-slate-500 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Close
          </button>
        </div>

        {/* Modal validation or Supabase error */}
        {errorMessage && (
          <p className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">
            {errorMessage}
          </p>
        )}

        {/* Upload form */}
        <form className="mt-6 grid gap-4 md:grid-cols-2" onSubmit={onSubmit}>
          {/* Document name input */}
          <label>
            <span className="text-sm font-semibold text-slate-700">Document Name</span>
            <input
              type="text"
              value={formValues.documentName}
              onChange={(event) => updateField('documentName', event.target.value)}
              placeholder="Lease agreement"
              className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-violet-500"
            />
          </label>

          {/* Document type select */}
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

          {/* Read-only scope field appears only when the new Communication page passes it */}
          {scopeLabel && (
            <label>
              <span className="text-sm font-semibold text-slate-700">Document Scope</span>
              <input
                type="text"
                value={scopeLabel}
                disabled
                className="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-slate-100 px-3 text-sm font-semibold text-slate-500"
              />
            </label>
          )}

          {/* File input uploads the actual file to Supabase Storage */}
          <label>
            <span className="text-sm font-semibold text-slate-700">File</span>
            <input
              type="file"
              onChange={(event) => onFileChange(event.target.files[0])}
              className="mt-2 block w-full rounded-xl border border-slate-200 px-3 py-2 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-amber-50 file:px-3 file:py-2 file:font-semibold file:text-amber-700"
              required={!selectedFile}
            />
          </label>

          {/* Checkbox stores a boolean true/false value */}
          <label className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 md:col-span-2">
            <input
              type="checkbox"
              checked={formValues.deliveryMode === 'later' ? false : formValues.visibleToTenant}
              disabled={formValues.deliveryMode === 'later'}
              onChange={(event) => updateField('visibleToTenant', event.target.checked)}
              className="h-4 w-4 accent-violet-700"
            />
            <span className="text-sm font-semibold text-slate-700">
              Visible to tenant
            </span>
          </label>
          <PublicationScheduleFields formValues={formValues} onFormChange={onFormChange} />


          {/* Submit button */}
          <button
            type="submit"
            disabled={isUploading}
            className="h-12 rounded-xl bg-violet-700 text-sm font-bold text-white shadow-lg shadow-violet-700/20 transition hover:bg-violet-800 disabled:cursor-not-allowed disabled:bg-violet-300 md:col-span-2"
          >
            {isUploading ? 'Uploading...' : 'Upload Document'}
          </button>
        </form>
      </div>
    </div>
  )
}

// Export modal for selected tenant documents section
export default ManagerDocumentUploadModal
