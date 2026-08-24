// Import React hooks
import { useEffect, useMemo, useState } from 'react'

// Import useNavigate to redirect when user is not logged in
import { useNavigate } from 'react-router-dom'

// Import useSelector to read the logged-in user profile from Redux
import { useSelector } from 'react-redux'

// Import upload icon
import { Upload } from 'lucide-react'

// Import reusable document components
import DocumentTable from '../../../components/documents/DocumentTable'
import DocumentUploadModal from '../../../components/documents/DocumentUploadModal'
import DocumentsLayout from '../../../components/documents/DocumentsLayout'
import SearchBar from '../../../components/documents/SearchBar'

// Import reusable polling hook for background refresh
import usePolling from '../../../hooks/usePolling'

// Import document service functions
import {
  downloadDocument,
  getVisibleDocumentsForCurrentTenant,
  uploadDocument,
} from '../../../services/documentService'

// TenantDocuments page starts here
function TenantDocuments() {
  // Hook for redirecting user if needed
  const navigate = useNavigate()

  // Read current user and profile from Redux
  const {
    currentUser,
    profile: currentProfile,
    loading: authLoading,
    sessionChecked,
    isAuthenticated,
  } = useSelector((state) => state.auth)

  // State for document rows
  const [documents, setDocuments] = useState([])

  // State for search input
  const [searchText, setSearchText] = useState('')

  // State for loading message
  const [isLoading, setIsLoading] = useState(true)

  // State for upload modal visibility
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false)

  // State for selected upload file
  const [selectedFile, setSelectedFile] = useState(null)

  // State for upload button loading
  const [isUploading, setIsUploading] = useState(false)

  // State for page error message
  const [errorMessage, setErrorMessage] = useState('')

  // State for upload form values
  const [formValues, setFormValues] = useState({
    tenantId: '',
    documentName: '',
    documentType: '',
  })

  // Function to load tenant documents
  const loadDocuments = async (tenantProfile) => {
    // Fetch personal and building documents visible to the current tenant
    const { documents: tenantDocuments, error } =
      await getVisibleDocumentsForCurrentTenant(tenantProfile)

    // Show error if Supabase fails
    if (error) {
      setErrorMessage(error.message)
      return
    }

    // Save documents to state
    setDocuments(tenantDocuments)
  }

  // useEffect runs when Redux auth state is ready
  useEffect(() => {
    // Function to load documents using Redux profile
    const setupPage = async () => {
      // Wait until Redux finishes checking the session
      if (authLoading || !sessionChecked) {
        return
      }

      // Redirect if no user is logged in
      if (!isAuthenticated || !currentUser || !currentProfile) {
        navigate('/')
        return
      }

      // Tenant page should only be used by tenants
      if (currentProfile.role !== 'tenant') {
        navigate('/manager')
        return
      }

      // Load personal and building documents for this tenant
      await loadDocuments(currentProfile)

      // Stop loading
      setIsLoading(false)
    }

    // Call setup function
    setupPage()
  }, [authLoading, currentProfile, currentUser, isAuthenticated, navigate, sessionChecked])

  // Refresh visible tenant documents every 12 seconds without browser reload
  usePolling(() => loadDocuments(currentProfile), {
    enabled: sessionChecked && isAuthenticated && currentProfile?.role === 'tenant',
  })

  // useMemo recalculates filtered documents only when documents or search changes
  const filteredDocuments = useMemo(() => {
    // Search should be case-insensitive
    const normalizedSearch = searchText.toLowerCase()

    // filter() keeps only matching documents
    return documents.filter((document) =>
      document.document_name.toLowerCase().includes(normalizedSearch),
    )
  }, [documents, searchText])

  // Function to upload tenant document
  const handleUpload = async (event) => {
    event.preventDefault()

    // Stop if file or user data is missing
    if (!selectedFile || !currentUser || !currentProfile) {
      return
    }

    // Show uploading state
    setIsUploading(true)

    // Upload file and save metadata
    const { error } = await uploadDocument({
      file: selectedFile,
      formValues,
      currentUser,
      currentProfile,
    })

    // Show error if upload fails
    if (error) {
      setErrorMessage(error.message)
      setIsUploading(false)
      return
    }

    // Reset modal and form after success
    setSelectedFile(null)
    setFormValues({
      tenantId: '',
      documentName: '',
      documentType: '',
    })
    setIsUploadModalOpen(false)

    // Refresh document list
    await loadDocuments(currentProfile)

    // Stop uploading state
    setIsUploading(false)
  }

  // Function to download one document
  const handleDownload = async (document) => {
    const { error } = await downloadDocument(document)

    if (error) {
      setErrorMessage(error.message)
    }
  }

  // Show loading while Supabase data is coming
  if (isLoading) {
    return (
      <DocumentsLayout role="tenant" userName={currentProfile?.full_name}>
        <p className="text-lg font-bold text-slate-900">Loading documents...</p>
      </DocumentsLayout>
    )
  }

  // Return tenant documents page UI
  return (
    <DocumentsLayout role="tenant" userName={currentProfile?.full_name}>
      {/* Page header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">
            Tenant Documents
          </p>
          <h1 className="mt-2 text-3xl font-bold text-slate-950">Documents</h1>
          <p className="mt-2 text-sm text-slate-500">
            View your documents and documents uploaded for you by the manager.
          </p>
        </div>

        {/* Upload button */}
        <button
          type="button"
          onClick={() => setIsUploadModalOpen(true)}
          className="flex h-12 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-bold text-white shadow-lg shadow-emerald-600/20 hover:bg-emerald-700"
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

      {/* Search bar */}
      <div className="mt-6 max-w-xl">
        <SearchBar value={searchText} onChange={setSearchText} />
      </div>

      {/* Document table */}
      <div className="mt-6">
        <DocumentTable
          documents={filteredDocuments}
          role="tenant"
          onDownload={handleDownload}
          onDelete={() => {}}
          onReplace={() => {}}
        />
      </div>

      {/* Upload modal */}
      <DocumentUploadModal
        isOpen={isUploadModalOpen}
        role="tenant"
        tenants={[]}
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

// Export tenant documents page
export default TenantDocuments
