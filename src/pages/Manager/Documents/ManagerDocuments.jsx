// Import React hooks
import { useEffect, useMemo, useState } from 'react'

// Import useNavigate to redirect users
import { useNavigate } from 'react-router-dom'

// Import useSelector to read the logged-in profile from Redux
import { useSelector } from 'react-redux'

// Import upload icon
import { Upload } from 'lucide-react'

// Import reusable document components
import DocumentFilters from '../../../components/documents/DocumentFilters'
import DocumentTable from '../../../components/documents/DocumentTable'
import DocumentUploadModal from '../../../components/documents/DocumentUploadModal'
import DocumentsLayout from '../../../components/documents/DocumentsLayout'
import SearchBar from '../../../components/documents/SearchBar'

// Import reusable polling hook for background refresh
import usePolling from '../../../hooks/usePolling'

// Import document service functions
import {
  deleteDocument,
  downloadDocument,
  getManagerDocuments,
  getTenantProfiles,
  replaceDocumentFile,
  uploadDocument,
} from '../../../services/documentService'

// ManagerDocuments page starts here
function ManagerDocuments() {
  // Hook for page navigation
  const navigate = useNavigate()

  // Read current user and manager profile from Redux
  const {
    currentUser,
    profile: currentProfile,
    loading: authLoading,
    sessionChecked,
    isAuthenticated,
  } = useSelector((state) => state.auth)

  // State for all documents
  const [documents, setDocuments] = useState([])

  // State for tenant dropdown options
  const [tenants, setTenants] = useState([])

  // State for search text
  const [searchText, setSearchText] = useState('')

  // State for loading screen
  const [isLoading, setIsLoading] = useState(true)

  // State for upload modal
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false)

  // State for selected upload file
  const [selectedFile, setSelectedFile] = useState(null)

  // State for upload loading
  const [isUploading, setIsUploading] = useState(false)

  // State for errors
  const [errorMessage, setErrorMessage] = useState('')

  // State for manager filters
  const [filters, setFilters] = useState({
    tenantId: '',
    buildingId: '',
    flatNumber: '',
    documentType: '',
    uploadDate: '',
  })

  // State for upload form
  const [formValues, setFormValues] = useState({
    tenantId: '',
    documentName: '',
    documentType: '',
  })

  // Function to load manager documents
  const loadDocuments = async (activeFilters = filters) => {
    // Manager can fetch documents using filters
    const { documents: managerDocuments, error } = await getManagerDocuments(activeFilters)

    // Show error if Supabase fails
    if (error) {
      setErrorMessage(error.message)
      return
    }

    // Save documents in state
    setDocuments(managerDocuments)
  }

  // useEffect runs when Redux auth state is ready
  useEffect(() => {
    // Function to setup manager page using Redux profile
    const setupPage = async () => {
      // Wait until Redux finishes checking the session
      if (authLoading || !sessionChecked) {
        return
      }

      // Redirect if not logged in
      if (!isAuthenticated || !currentUser || !currentProfile) {
        navigate('/')
        return
      }

      // Manager page should only be used by managers
      if (currentProfile.role !== 'manager') {
        navigate('/tenant/documents')
        return
      }

      // Load tenant list for filters and upload modal
      const { tenants: tenantProfiles, error: tenantProfilesError } = await getTenantProfiles()

      // Show a clear message if Supabase blocks or fails the tenant profile query
      if (tenantProfilesError) {
        setErrorMessage(`Tenant list could not load: ${tenantProfilesError.message}`)
      }

      // Save tenant profiles for the dropdowns
      setTenants(tenantProfiles)

      // Load all documents
      await loadDocuments(filters)

      // Stop loading
      setIsLoading(false)
    }

    // Call setup function
    setupPage()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, currentProfile, currentUser, isAuthenticated, navigate, sessionChecked])

  // Refresh manager documents every 12 seconds without browser reload
  usePolling(() => loadDocuments(filters), {
    enabled: sessionChecked && isAuthenticated && currentProfile?.role === 'manager',
  })

  // Function to update filters and reload documents
  const handleFilterChange = async (nextFilters) => {
    // Save new filters to state so the UI stays controlled
    setFilters(nextFilters)

    // Reload documents using the new filters
    await loadDocuments(nextFilters)
  }

  // useMemo filters documents by search text on the frontend
  const filteredDocuments = useMemo(() => {
    // Normalize search text to lowercase
    const normalizedSearch = searchText.toLowerCase()

    // Return only documents whose name includes search text
    return documents.filter((document) =>
      document.document_name.toLowerCase().includes(normalizedSearch),
    )
  }, [documents, searchText])

  // Function to upload manager document
  const handleUpload = async (event) => {
    event.preventDefault()

    // Stop if required data is missing
    if (!selectedFile || !currentUser || !currentProfile) {
      return
    }

    // Start upload loading
    setIsUploading(true)

    // Upload file and metadata
    const { error } = await uploadDocument({
      file: selectedFile,
      formValues,
      currentUser,
      currentProfile,
      tenantProfiles: tenants,
    })

    // Show error if upload fails
    if (error) {
      setErrorMessage(error.message)
      setIsUploading(false)
      return
    }

    // Reset upload form after success
    setSelectedFile(null)
    setFormValues({
      tenantId: '',
      documentName: '',
      documentType: '',
    })
    setIsUploadModalOpen(false)

    // Refresh document table
    await loadDocuments(filters)

    // Stop upload loading
    setIsUploading(false)
  }

  // Function to download a document
  const handleDownload = async (document) => {
    const { error } = await downloadDocument(document)

    if (error) {
      setErrorMessage(error.message)
    }
  }

  // Function to delete a document
  const handleDelete = async (document) => {
    const shouldDelete = window.confirm(`Delete ${document.document_name}?`)

    if (!shouldDelete) {
      return
    }

    const { error } = await deleteDocument(document)

    if (error) {
      setErrorMessage(error.message)
      return
    }

    await loadDocuments(filters)
  }

  // Function to replace a document with a new file
  const handleReplace = async (document) => {
    // Create a small hidden file input for replacement
    const fileInput = window.document.createElement('input')
    fileInput.type = 'file'

    // Run code after manager chooses a file
    fileInput.onchange = async (event) => {
      const file = event.target.files[0]

      if (!file) {
        return
      }

      const { error } = await replaceDocumentFile({ document, file })

      if (error) {
        setErrorMessage(error.message)
        return
      }

      await loadDocuments(filters)
    }

    // Open file chooser
    fileInput.click()
  }

  // Show loading screen while Supabase data is loading
  if (isLoading) {
    return (
      <DocumentsLayout role="manager" userName={currentProfile?.full_name}>
        <p className="text-lg font-bold text-slate-900">Loading documents...</p>
      </DocumentsLayout>
    )
  }

  // Return manager documents page UI
  return (
    <DocumentsLayout role="manager" userName={currentProfile?.full_name}>
      {/* Page header */}
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-violet-700">
            Manager Documents
          </p>
          <h1 className="mt-2 text-3xl font-bold text-slate-950">Documents</h1>
          <p className="mt-2 text-sm text-slate-500">
            Manage tenant documents, upload history, downloads, replacements, and deletes.
          </p>
        </div>

        {/* Upload button */}
        <button
          type="button"
          onClick={() => setIsUploadModalOpen(true)}
          className="flex h-12 items-center justify-center gap-2 rounded-xl bg-violet-700 px-5 text-sm font-bold text-white shadow-lg shadow-violet-700/20 hover:bg-violet-800"
        >
          <Upload size={18} />
          Upload For Tenant
        </button>
      </div>

      {/* Error message */}
      {errorMessage && (
        <p className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">
          {errorMessage}
        </p>
      )}

      {/* Search and filters */}
      <div className="mt-6 space-y-5">
        <SearchBar value={searchText} onChange={setSearchText} />
        <DocumentFilters
          filters={filters}
          onFilterChange={handleFilterChange}
          tenants={tenants}
        />
      </div>

      {/* Document table */}
      <div className="mt-6">
        <DocumentTable
          documents={filteredDocuments}
          role="manager"
          onDownload={handleDownload}
          onDelete={handleDelete}
          onReplace={handleReplace}
        />
      </div>

      {/* Upload modal */}
      <DocumentUploadModal
        isOpen={isUploadModalOpen}
        role="manager"
        tenants={tenants}
        formValues={formValues}
        selectedFile={selectedFile}
        isUploading={isUploading}
        onClose={() => setIsUploadModalOpen(false)}
        onFormChange={setFormValues}
        onFileChange={setSelectedFile}
        onSubmit={handleUpload}
      />
    </DocumentsLayout>
  )
}

// Export manager documents page
export default ManagerDocuments
