// Document types available for building documents
const DOCUMENT_TYPES = [
  'Lease',
  'Notice',
  'Invoice',
  'Rent Receipt',
  'Maintenance',
  'Parking',
  'Rules',
  'Policy',
  'Other',
]

// BuildingDocumentModal uploads one building-wide document
function BuildingDocumentModal({
  isOpen,
  formValues,
  selectedFile,
  isUploading,
  errorMessage,
  onClose,
  onFormChange,
  onFileChange,
  onSubmit,
}) {
  // Do not render when modal is closed
  if (!isOpen) {
    return null
  }

  // Function to update one form field
  const updateField = (fieldName, value) => {
    onFormChange({
      ...formValues,
      [fieldName]: value,
    })
  }

  // Close on backdrop click unless upload is running
  const handleBackdropClick = () => {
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
        {/* Prevent inside modal clicks from closing the backdrop */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-950">Add Property Document</h2>
            <p className="mt-1 text-sm text-slate-500">
              Property documents do not need tenant, floor, or unit details.
            </p>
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

        {/* Modal error message */}
        {errorMessage && (
          <p className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">
            {errorMessage}
          </p>
        )}

        {/* Building document form */}
        <form className="mt-6 grid gap-4 md:grid-cols-2" onSubmit={onSubmit}>
          {/* Document name */}
          <label>
            <span className="text-sm font-semibold text-slate-700">Document Name</span>
            <input
              type="text"
              maxLength="200"
              value={formValues.documentName}
              onChange={(event) => updateField('documentName', event.target.value)}
              className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-emerald-500"
              required
            />
          </label>

          {/* Document type */}
          <label>
            <span className="text-sm font-semibold text-slate-700">Document Type</span>
            <select
              value={formValues.documentType}
              onChange={(event) => updateField('documentType', event.target.value)}
              className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-emerald-500"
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

          {/* Target building */}
          <label>
            <span className="text-sm font-semibold text-slate-700">Target Property</span>
            <select
              value={formValues.targetBuilding}
              onChange={(event) => updateField('targetBuilding', event.target.value)}
              className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-emerald-500"
              required
            >
              <option value="A">Property A</option>
              <option value="B">Property B</option>
              <option value="C">Property C</option>
              <option value="D">Property D</option>
              <option value="all">All Properties</option>
            </select>
          </label>

          {/* File input */}
          <label>
            <span className="text-sm font-semibold text-slate-700">Upload File</span>
            <input
              type="file"
              onChange={(event) => onFileChange(event.target.files[0])}
              className="mt-2 block w-full rounded-xl border border-slate-200 px-3 py-2 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-amber-50 file:px-3 file:py-2 file:font-semibold file:text-amber-700"
              required={!selectedFile}
            />
          </label>

          {/* Visibility checkbox */}
          <label className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 md:col-span-2">
            <input
              type="checkbox"
              checked={formValues.visibleToTenant}
              onChange={(event) => updateField('visibleToTenant', event.target.checked)}
              className="h-4 w-4 accent-emerald-600"
            />
            <span className="text-sm font-semibold text-slate-700">
              Visible to tenants
            </span>
          </label>

          {/* Submit button */}
          <button
            type="submit"
            disabled={isUploading}
            className="h-12 rounded-xl bg-emerald-600 text-sm font-bold text-white shadow-lg shadow-emerald-600/20 transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-emerald-300 md:col-span-2"
          >
            {isUploading ? 'Uploading...' : 'Upload Document'}
          </button>
        </form>
      </div>
    </div>
  )
}

// Export building document modal
export default BuildingDocumentModal
