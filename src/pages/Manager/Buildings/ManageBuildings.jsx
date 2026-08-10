// Import React hooks for local state and page lifecycle
import { useEffect, useState } from 'react'

// Import navigation for auth redirects
import { useNavigate } from 'react-router-dom'

// Import Redux selector for logged-in manager
import { useSelector } from 'react-redux'

// Import shared layout and building components
import PortalLayout from '../../../components/layout/PortalLayout'
import BuildingActivityTable from '../../../components/buildings/BuildingActivityTable'
import BuildingCard from '../../../components/buildings/BuildingCard'
import BuildingDocumentModal from '../../../components/buildings/BuildingDocumentModal'
import BuildingNotificationModal from '../../../components/buildings/BuildingNotificationModal'

// Import building and service functions
import { getBuildingActivity, getBuildings } from '../../../services/buildingService'
import { uploadBuildingDocument } from '../../../services/documentService'
import { createBuildingNotification } from '../../../services/notificationService'

// Empty notification form state
const EMPTY_NOTIFICATION_FORM = {
  title: '',
  message: '',
  notificationType: '',
  targetBuilding: 'A',
  visibleToTenant: true,
}

// Empty building document form state
const EMPTY_DOCUMENT_FORM = {
  documentName: '',
  documentType: '',
  targetBuilding: 'A',
  visibleToTenant: true,
}

// ManageBuildings page starts here
function ManageBuildings() {
  // Navigate redirects non-managers away from this page
  const navigate = useNavigate()

  // Read auth/profile from Redux
  const {
    currentUser,
    profile: currentProfile,
    loading: authLoading,
    sessionChecked,
    isAuthenticated,
  } = useSelector((state) => state.auth)

  // State for building cards
  const [buildings, setBuildings] = useState([])

  // State for optional recent activity
  const [activity, setActivity] = useState([])
  const [hasActiveFilter, setHasActiveFilter] = useState(false)

  // State for loading and messages
  const [isLoading, setIsLoading] = useState(true)
  const [successMessage, setSuccessMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [modalErrorMessage, setModalErrorMessage] = useState('')

  // State for notification modal
  const [isNotificationModalOpen, setIsNotificationModalOpen] = useState(false)
  const [notificationForm, setNotificationForm] = useState(EMPTY_NOTIFICATION_FORM)
  const [isSavingNotification, setIsSavingNotification] = useState(false)

  // State for document modal
  const [isDocumentModalOpen, setIsDocumentModalOpen] = useState(false)
  const [documentForm, setDocumentForm] = useState(EMPTY_DOCUMENT_FORM)
  const [selectedFile, setSelectedFile] = useState(null)
  const [isUploadingDocument, setIsUploadingDocument] = useState(false)

  // Function to load buildings and optional activity
  const loadPageData = async () => {
    // Load static building cards for first version
    const { buildings: buildingRows, error: buildingsError } = await getBuildings()

    // Stop if building cards fail to load
    if (buildingsError) {
      setErrorMessage(buildingsError.message)
      setIsLoading(false)
      return
    }

    // Load optional activity placeholder
    const {
      activity: activityRows,
      hasActiveFilter: activeFilterState,
      error: activityError,
    } = await getBuildingActivity({
      buildingId: 'all',
      categoryType: 'all',
    })

    // Stop if activity query fails later
    if (activityError) {
      setErrorMessage(activityError.message)
      setIsLoading(false)
      return
    }

    // Save local page data
    setBuildings(buildingRows)
    setActivity(activityRows)
    setHasActiveFilter(activeFilterState)
    setIsLoading(false)
  }

  // useEffect checks manager access and loads buildings
  useEffect(() => {
    // Wait until Redux session check is done
    if (authLoading || !sessionChecked) {
      return
    }

    // Redirect logged-out users to login
    if (!isAuthenticated || !currentUser || !currentProfile) {
      navigate('/')
      return
    }

    // Only managers can use the building module
    if (currentProfile.role !== 'manager') {
      navigate('/tenant')
      return
    }

    // Async setup function loads page data
    const setupBuildings = async () => {
      await loadPageData()
    }

    // Call setup function
    setupBuildings()
  }, [authLoading, currentProfile, currentUser, isAuthenticated, navigate, sessionChecked])

  // Open building notification modal
  const handleOpenNotificationModal = (building) => {
    // Default target to clicked building
    setNotificationForm({
      ...EMPTY_NOTIFICATION_FORM,
      targetBuilding: building.id,
    })
    setModalErrorMessage('')
    setIsNotificationModalOpen(true)
  }

  // Open building document modal
  const handleOpenDocumentModal = (building) => {
    // Default target to clicked building
    setDocumentForm({
      ...EMPTY_DOCUMENT_FORM,
      targetBuilding: building.id,
    })
    setSelectedFile(null)
    setModalErrorMessage('')
    setIsDocumentModalOpen(true)
  }

  // Function to close notification modal
  const handleCloseNotificationModal = () => {
    if (!isSavingNotification) {
      setIsNotificationModalOpen(false)
    }
  }

  // Function to close document modal
  const handleCloseDocumentModal = () => {
    if (!isUploadingDocument) {
      setIsDocumentModalOpen(false)
    }
  }

  // Function to validate notification form
  const validateNotification = () => {
    if (!notificationForm.title.trim()) {
      return 'Notification title is required.'
    }

    if (!notificationForm.message.trim()) {
      return 'Notification message is required.'
    }

    if (!notificationForm.notificationType) {
      return 'Notification type is required.'
    }

    if (!notificationForm.targetBuilding) {
      return 'Target building is required.'
    }

    return ''
  }

  // Function to validate document form
  const validateDocument = () => {
    if (!documentForm.documentName.trim()) {
      return 'Document name is required.'
    }

    if (!documentForm.documentType) {
      return 'Document type is required.'
    }

    if (!documentForm.targetBuilding) {
      return 'Target building is required.'
    }

    if (!selectedFile) {
      return 'Upload file is required.'
    }

    return ''
  }

  // Create building notification
  const handleCreateNotification = async (event) => {
    event.preventDefault()

    // Clear old messages before saving
    setSuccessMessage('')
    setErrorMessage('')
    setModalErrorMessage('')

    // Validate required notification fields
    const validationError = validateNotification()

    if (validationError) {
      setModalErrorMessage(validationError)
      return
    }

    // Save building notification
    setIsSavingNotification(true)
    const { error } = await createBuildingNotification({
      currentUser,
      formValues: notificationForm,
    })

    // Show error if Supabase rejects insert
    if (error) {
      setModalErrorMessage(error.message)
      setIsSavingNotification(false)
      return
    }

    // Reset modal after success
    setIsNotificationModalOpen(false)
    setNotificationForm(EMPTY_NOTIFICATION_FORM)
    setSuccessMessage('Building notification created successfully.')
    await loadPageData()
    setIsSavingNotification(false)
  }

  // Upload building document
  const handleUploadDocument = async (event) => {
    event.preventDefault()

    // Clear old messages before upload
    setSuccessMessage('')
    setErrorMessage('')
    setModalErrorMessage('')

    // Validate required document fields
    const validationError = validateDocument()

    if (validationError) {
      setModalErrorMessage(validationError)
      return
    }

    // Upload building document and save metadata
    setIsUploadingDocument(true)
    const { error } = await uploadBuildingDocument({
      file: selectedFile,
      formValues: documentForm,
      currentUser,
      currentProfile,
    })

    // Show upload error
    if (error) {
      setModalErrorMessage(error.message)
      setIsUploadingDocument(false)
      return
    }

    // Reset modal after success
    setIsDocumentModalOpen(false)
    setDocumentForm(EMPTY_DOCUMENT_FORM)
    setSelectedFile(null)
    setSuccessMessage('Building document uploaded successfully.')
    await loadPageData()
    setIsUploadingDocument(false)
  }

  // Show loading screen
  if (authLoading || isLoading) {
    return (
      <PortalLayout role="manager" title="Buildings" userName={currentProfile?.full_name}>
        <p className="text-lg font-bold text-slate-900">Loading buildings...</p>
      </PortalLayout>
    )
  }

  // Return buildings page UI
  return (
    <PortalLayout
      role="manager"
      title="Buildings"
      subtitle="Create building-wide documents and notifications."
      userName={currentProfile?.full_name}
    >
      {/* Page header */}
      <div>
        <p className="text-sm font-semibold uppercase tracking-wide text-violet-700">
          Manager Buildings
        </p>
        <h1 className="mt-2 text-3xl font-bold text-slate-950">Building</h1>
      </div>

      {/* Success message */}
      {successMessage && (
        <p className="mt-5 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">
          {successMessage}
        </p>
      )}

      {/* Error message */}
      {errorMessage && (
        <p className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">
          {errorMessage}
        </p>
      )}

      {/* Building cards rendered with map() */}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {buildings.map((building) => (
          <BuildingCard
            key={building.id}
            building={building}
            onAddNotification={handleOpenNotificationModal}
            onAddDocument={handleOpenDocumentModal}
          />
        ))}
      </div>

      {/* Optional recent activity section */}
      <div className="mt-6">
        <BuildingActivityTable activity={activity} hasActiveFilter={hasActiveFilter} />
      </div>

      {/* Building notification modal */}
      <BuildingNotificationModal
        isOpen={isNotificationModalOpen}
        formValues={notificationForm}
        isSaving={isSavingNotification}
        errorMessage={modalErrorMessage}
        onClose={handleCloseNotificationModal}
        onFormChange={setNotificationForm}
        onSubmit={handleCreateNotification}
      />

      {/* Building document modal */}
      <BuildingDocumentModal
        isOpen={isDocumentModalOpen}
        formValues={documentForm}
        selectedFile={selectedFile}
        isUploading={isUploadingDocument}
        errorMessage={modalErrorMessage}
        onClose={handleCloseDocumentModal}
        onFormChange={setDocumentForm}
        onFileChange={setSelectedFile}
        onSubmit={handleUploadDocument}
      />
    </PortalLayout>
  )
}

// Export manager buildings page
export default ManageBuildings
