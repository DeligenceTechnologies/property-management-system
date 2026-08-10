// DocumentUploadModal is used by both tenant and manager document pages
function DocumentUploadModal({
  isOpen,
  role,
  tenants,
  formValues,
  selectedFile,
  isUploading,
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
    onFormChange({
      ...formValues,
      [fieldName]: value,
    })
  }

  // Return modal UI
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-3 sm:p-4">
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-4 shadow-2xl sm:p-6">
        {/* Modal header */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-950">Upload Document</h2>
            <p className="mt-1 text-sm text-slate-500">
              Store the file in Supabase Storage and metadata in the documents table.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-3 py-2 text-sm font-bold text-slate-500 hover:bg-slate-100"
          >
            Close
          </button>
        </div>

        {/* Upload form */}
        <form className="mt-6 grid gap-4 md:grid-cols-2" onSubmit={onSubmit}>
          {/* Manager can choose which tenant owns the document */}
          {role === 'manager' && (
            <label className="md:col-span-2">
              <span className="text-sm font-semibold text-slate-700">Tenant</span>
              <select
                value={formValues.tenantId}
                onChange={(event) => updateField('tenantId', event.target.value)}
                className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-violet-500"
                required
              >
                <option value="">Select Tenant</option>
                {tenants.length === 0 && (
                  <option value="" disabled>
                    No tenant profiles found
                  </option>
                )}
                {tenants.map((tenant) => (
                  <option key={tenant.id} value={tenant.id}>
                    {tenant.full_name}
                  </option>
                ))}
              </select>
            </label>
          )}

          {/* Document name */}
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
              <option value="Lease">Lease</option>
              <option value="Payment">Payment</option>
              <option value="Maintenance">Maintenance</option>
              <option value="Notice">Notice</option>
              <option value="ID Proof">ID Proof</option>
              <option value="Other">Other</option>
            </select>
          </label>

          {/* File input */}
          <label>
            <span className="text-sm font-semibold text-slate-700">File</span>
            <input
              type="file"
              onChange={(event) => onFileChange(event.target.files[0])}
              className="mt-2 block w-full rounded-xl border border-slate-200 px-3 py-2 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-amber-50 file:px-3 file:py-2 file:font-semibold file:text-amber-700"
              required={!selectedFile}
            />
          </label>

          {/* Submit button */}
          <button
            type="submit"
            disabled={isUploading}
            className="md:col-span-2 h-12 rounded-xl bg-violet-700 text-sm font-bold text-white shadow-lg shadow-violet-700/20 transition hover:bg-violet-800 disabled:cursor-not-allowed disabled:bg-violet-300"
          >
            {isUploading ? 'Uploading...' : 'Upload Document'}
          </button>
        </form>
      </div>
    </div>
  )
}

// Export modal for document pages
export default DocumentUploadModal
