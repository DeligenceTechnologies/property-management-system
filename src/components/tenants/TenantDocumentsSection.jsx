import { publicationForm, publicationLabel } from '../../services/publicationSchedule'
import CommunicationDocumentEditModal from './CommunicationDocumentEditModal'
// Import React state for modal and upload form
import { useEffect, useState } from 'react'

// Import document action icons
import { Download, Eye, EyeOff, Pencil, RefreshCw, Trash2, Upload } from 'lucide-react'

// Import selected-tenant upload modal
import ManagerDocumentUploadModal from './ManagerDocumentUploadModal'

// Import reusable polling hook for background refresh
import usePolling from '../../hooks/usePolling'

// Import document service functions
import {
  updateDocumentMetadata,
  changeDocumentVisibility,
  deleteDocument,
  downloadDocument,
  getDocumentsForSelectedTenant,
  replaceDocumentFile,
  uploadDocumentForSelectedTenant,
} from '../../services/documentService'

// TenantDocumentsSection shows documents for one selected tenant
function TenantDocumentsSection({ tenant, currentUser, currentProfile }) {
  const [editingDocument, setEditingDocument] = useState(null)
  const [editForm, setEditForm] = useState({})
  const [isEditing, setIsEditing] = useState(false)

  const saveEdit = async (event) => {
    event.preventDefault()
    setIsEditing(true)
    const { error } = await updateDocumentMetadata({ documentId: editingDocument.id, formValues: editForm })
    setIsEditing(false)
    if (error) { setErrorMessage(error.message); return }
    setEditingDocument(null)
    setSuccessMessage('Document updated.')
    await loadDocuments()
  }

  // State for selected tenant documents
  const [documents, setDocuments] = useState([])

  // State for upload modal visibility
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false)

  // State for selected upload file
  const [selectedFile, setSelectedFile] = useState(null)

  // State for upload loading
  const [isUploading, setIsUploading] = useState(false)

  // State for page error message
  const [errorMessage, setErrorMessage] = useState('')

  // State for success message
  const [successMessage, setSuccessMessage] = useState('')

  // State for selected tenant upload form values
  const [formValues, setFormValues] = useState({
    documentName: '',
    documentType: '',
    visibleToTenant: true,
  })

  // Function to load selected tenant documents
  const loadDocuments = async () => {
    // Fetch personal, building, and all-building documents for the selected tenant
    const { documents: selectedTenantDocuments, error } =
      await getDocumentsForSelectedTenant(tenant)

    // Show error if Supabase rejects the query
    if (error) {
      setErrorMessage(error.message)
      return
    }

    // Save documents in local state
    setDocuments(selectedTenantDocuments)
  }

  // Load selected tenant documents when tenant id changes
  useEffect(() => {
    // Async setup function loads documents after React finishes this render
    const setupDocuments = async () => {
      await loadDocuments()
    }

    // Call setup function for the selected tenant
    setupDocuments()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tenant.id])

  // Refresh selected tenant documents every 12 seconds without browser reload
  usePolling(loadDocuments, {
    enabled: Boolean(tenant?.id),
  })

  // Function to format dates for table display
  const formatDate = (dateValue) => {
    // Empty dates should display as a dash
    if (!dateValue) {
      return '-'
    }

    // Convert stored date/time into local readable date
    return new Date(dateValue).toLocaleDateString()
  }

  // Function to upload document for selected tenant
  const handleUpload = async (event) => {
    event.preventDefault()

    // Stop if required values are missing
    if (!selectedFile || !currentUser || !currentProfile) {
      return
    }
    

    // Reset messages and show loading
    setErrorMessage('')
    setSuccessMessage('')
    setIsUploading(true)

    // Upload actual file and metadata for selected tenant
    const { error } = await uploadDocumentForSelectedTenant({
      file: selectedFile,
      formValues,
      currentUser,
      currentProfile,
      tenantProfile: tenant,
    })

    // Show error and keep modal open if upload fails
    if (error) {
      setErrorMessage(error.message)
      setIsUploading(false)
      return
    }

    // Reset upload form after success
    setSelectedFile(null)
    setFormValues({
      documentName: '',
      documentType: '',
      visibleToTenant: true,
    })
    setIsUploadModalOpen(false)
    setSuccessMessage('Document uploaded successfully.')

    // Refresh selected tenant document list
    await loadDocuments()
    setIsUploading(false)
  }

  // Function to download one document
  const handleDownload = async (document) => {
    const { error } = await downloadDocument(document)

    if (error) {
      setErrorMessage(error.message)
    }
  }

  // Function to delete one document
  const handleDelete = async (document) => {
    // Confirm before deleting file and metadata
    const shouldDelete = window.confirm(`Delete ${document.document_name}?`)

    if (!shouldDelete) {
      return
    }

    // Delete document from table and storage
    const { error } = await deleteDocument(document)

    if (error) {
      setErrorMessage(error.message)
      return
    }

    // Refresh after delete
    setSuccessMessage('Document deleted successfully.')
    await loadDocuments()
  }

  // Function to replace the stored file
  const handleReplace = async (document) => {
    // Create hidden file input for choosing a replacement file
    const fileInput = window.document.createElement('input')
    fileInput.type = 'file'

    // Run after manager chooses replacement file
    fileInput.onchange = async (event) => {
      const file = event.target.files[0]

      if (!file) {
        return
      }

      // Upload replacement file and update storage path
      const { error } = await replaceDocumentFile({ document, file })

      if (error) {
        setErrorMessage(error.message)
        return
      }

      // Refresh after replace
      setSuccessMessage('Document replaced successfully.')
      await loadDocuments()
    }

    // Open file chooser
    fileInput.click()
  }

  // Function to switch tenant visibility for one document
  const handleVisibilityChange = async (document) => {
    // Toggle boolean value before saving
    const nextVisibility = !document.visible_to_tenant
    const { error } = await changeDocumentVisibility(document.id, nextVisibility)

    if (error) {
      setErrorMessage(error.message)
      return
    }

    // Refresh table after visibility change
    setSuccessMessage('Document visibility updated.')
    await loadDocuments()
  }

  // Return selected tenant documents UI
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      {/* Section header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-950">Documents</h2>
          <p className="mt-2 text-sm text-slate-500">
            Manage personal documents and review property documents visible to this tenant.
          </p>
        </div>

        {/* Upload button opens modal without changing route */}
        <button
          type="button"
          onClick={() => setIsUploadModalOpen(true)}
          className="flex h-12 items-center justify-center gap-2 rounded-xl bg-violet-700 px-5 text-sm font-bold text-white shadow-lg shadow-violet-700/20 hover:bg-violet-800"
        >
          <Upload size={18} />
          Upload Document
        </button>
      </div>

      {/* Error message */}
      {errorMessage && (
        <p className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">
          {errorMessage}
        </p>
      )}

      {/* Success message */}
      {successMessage && (
        <p className="mt-5 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">
          {successMessage}
        </p>
      )}

      {/* Documents table */}
      <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200">
        {/* Fixed-height scrollable table keeps this card from growing endlessly */}
        <div className="max-h-105 overflow-auto">
          <table className="w-full min-w-325 text-left">
            {/* Sticky table header stays visible while rows scroll */}
            <thead className="sticky top-0 z-10 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Document Name</th>
                <th className="px-4 py-3">Scope</th>
                <th className="px-4 py-3">Document Type</th>
                <th className="px-4 py-3">Upload Date</th>
                <th className="px-4 py-3">Property</th>
                <th className="px-4 py-3">Unit</th>
                <th className="px-4 py-3">Visible to Tenant</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {/* Empty table row */}
              {documents.length === 0 && (
                <tr>
                  <td className="px-4 py-8 text-center text-sm text-slate-500" colSpan="8">
                    No documents uploaded for this tenant yet.
                  </td>
                </tr>
              )}

              {/* map() renders one table row per document */}
              {documents.map((document) => (
                <tr
                  key={document.id}
                  className="border-b border-slate-100 last:border-0 hover:bg-violet-50/40"
                >
                  <td className="px-4 py-4 font-semibold text-slate-950">
                    {document.document_name}
                  </td>
                  <td className="px-4 py-4">
                    <span
                      className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${
                        document.scope === 'building'
                          ? 'bg-violet-50 text-violet-700'
                          : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {document.scope === 'building' ? 'Property' : 'Personal'}
                    </span>
                    <p className="mt-1 text-xs font-semibold text-slate-400">
                      {document.target_all_buildings ? 'All Properties' : `Property ${document.building_id || '-'}`}
                    </p>
                  </td>
                  <td className="px-4 py-4 text-sm text-slate-600">
                    {document.document_type}
                  </td>
                  <td className="px-4 py-4 text-sm text-slate-600">
                    {formatDate(document.uploaded_at)}
                  </td>
                  <td className="px-4 py-4 text-sm text-slate-600">
                    {document.building_id || '-'}
                  </td>
                  <td className="px-4 py-4 text-sm text-slate-600">
                    {document.flat_number || '-'}
                  </td>
                  <td className="px-4 py-4 text-sm font-semibold text-slate-600">
                    {publicationLabel(document)}
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-2">
                      <button type="button" title="Edit" aria-label="Edit document"
                        onClick={() => {
                          setErrorMessage('')
                          setEditingDocument(document)
                          setEditForm({ documentName: document.document_name, documentType: document.document_type, ...publicationForm(document) })
                        }}
                        className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-violet-50">
                        <Pencil size={17} />
                      </button>
                      {/* Download action */}
                      <button
                        type="button"
                        onClick={() => handleDownload(document)}
                        className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
                        title="Download"
                      >
                        <Download size={17} />
                      </button>

                      {/* Replace action */}
                      <button
                        type="button"
                        onClick={() => handleReplace(document)}
                        className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 transition hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700"
                        title="Replace"
                      >
                        <RefreshCw size={17} />
                      </button>

                      {/* Visibility toggle action */}
                      <button
                        type="button"
                        onClick={() => handleVisibilityChange(document)}
                        className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 transition hover:border-amber-200 hover:bg-amber-50 hover:text-amber-700"
                        title="Toggle tenant visibility"
                      >
                        {document.visible_to_tenant ? (
                          <Eye size={17} />
                        ) : (
                          <EyeOff size={17} />
                        )}
                      </button>

                      {/* Delete action */}
                      <button
                        type="button"
                        onClick={() => handleDelete(document)}
                        className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                        title="Delete"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <CommunicationDocumentEditModal
        isOpen={Boolean(editingDocument)}
        formValues={editForm} isSaving={isEditing} errorMessage={errorMessage}
        onClose={() => !isEditing && setEditingDocument(null)}
        onFormChange={setEditForm} onSubmit={saveEdit}
      />
      {/* Upload modal for selected tenant */}
      <ManagerDocumentUploadModal
        errorMessage={errorMessage}
        isOpen={isUploadModalOpen}
        formValues={formValues}
        selectedFile={selectedFile}
        isUploading={isUploading}
        onClose={() => setIsUploadModalOpen(false)}
        onFormChange={setFormValues}
        onFileChange={setSelectedFile}
        onSubmit={handleUpload}
      />
    </section>
  )
}

// Export selected tenant documents section
export default TenantDocumentsSection
