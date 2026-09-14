import { publicationForm } from '../../../services/publicationSchedule'
// Import React hooks for local page state
import { useEffect, useMemo, useState } from 'react'

// Import navigation hook for redirects
import { useNavigate } from 'react-router-dom'

// Import Redux selector to read logged-in manager
import { useSelector } from 'react-redux'

// Import action icons
import { BellPlus, Upload } from 'lucide-react'

// Import shared layout and communication components
import PortalLayout from '../../../components/layout/PortalLayout'
import ManagerNotificationModal from '../../../components/notifications/ManagerNotificationModal'
import CommunicationActivityTable from '../../../components/tenants/CommunicationActivityTable'
import CommunicationDocumentEditModal from '../../../components/tenants/CommunicationDocumentEditModal'
import CommunicationScopeSelector from '../../../components/tenants/CommunicationScopeSelector'
import CommunicationTenantTable from '../../../components/tenants/CommunicationTenantTable'
import ManagerDocumentUploadModal from '../../../components/tenants/ManagerDocumentUploadModal'
import TenantFilters from '../../../components/tenants/TenantFilters'

// Import reusable polling hook for background refresh
import usePolling from '../../../hooks/usePolling'

// Import service functions for tenant, building, document, and notification work
import { getCommunicationActivity } from '../../../services/buildingService'
import {
  deleteDocument,
  uploadBuildingDocument,
  uploadDocumentForSelectedTenant,
  updateDocumentMetadata,
} from '../../../services/documentService'
import {
  createBuildingNotification,
  deleteTenantNotification,
  updateCommunicationNotification,
  createTenantNotification,
} from '../../../services/notificationService'
import { getTenants, TENANTS_PAGE_SIZE } from '../../../services/tenantService'

// Empty notification form state
const EMPTY_NOTIFICATION_FORM = {
  title: '',
  message: '',
  notificationType: '',
  targetBuilding: 'all',
  visibleToTenant: true,
}

// Empty document form state
const EMPTY_DOCUMENT_FORM = {
  documentName: '',
  documentType: '',
  targetBuilding: 'all',
  visibleToTenant: true,
}

// Empty document edit form state
const EMPTY_DOCUMENT_EDIT_FORM = {
  documentName: '',
  documentType: '',
  visibleToTenant: true,
}

// CommunicationCenter page starts here
function CommunicationCenter() {
  // Navigate redirects non-managers away from this page
  const navigate = useNavigate()

  // Read logged-in auth/profile state from Redux
  const {
    currentUser,
    profile: currentProfile,
    loading: authLoading,
    sessionChecked,
    isAuthenticated,
  } = useSelector((state) => state.auth)

  // State for tenant rows
  const [tenants, setTenants] = useState([])

  // State for total tenant count from Supabase
  const [totalCount, setTotalCount] = useState(0)

  // State for combined manager communication activity
  const [activity, setActivity] = useState([])

  // State for current page number
  const [page, setPage] = useState(1)

  // State for filters
  const [filters, setFilters] = useState({
    tenantName: '',
    buildingId: '',
    flatNumber: '',
  })

  // State for the communication scope selector
  const [selectedScope, setSelectedScope] = useState('all')
  const [selectedBuildings, setSelectedBuildings] = useState(['A'])
  const [selectedTenants, setSelectedTenants] = useState([])

  // State for loading and messages
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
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

  // State for activity edit actions
  const [editingActivityItem, setEditingActivityItem] = useState(null)
  const [isEditingNotificationModalOpen, setIsEditingNotificationModalOpen] = useState(false)
  const [isEditingDocumentModalOpen, setIsEditingDocumentModalOpen] = useState(false)
  const [editNotificationForm, setEditNotificationForm] = useState(EMPTY_NOTIFICATION_FORM)
  const [editDocumentForm, setEditDocumentForm] = useState(EMPTY_DOCUMENT_EDIT_FORM)
  const [isSavingEdit, setIsSavingEdit] = useState(false)

  // Calculate total pages for pagination controls
  const totalPages = Math.max(1, Math.ceil(totalCount / TENANTS_PAGE_SIZE))

  // Build a readable label for the current communication scope
  const selectedScopeLabel = useMemo(() => {
    if (selectedScope === 'all') {
      return 'All Properties'
    }

    if (selectedScope === 'building') {
      return selectedBuildings.length > 0
        ? selectedBuildings.map((buildingId) => `Property ${buildingId}`).join(', ')
        : 'Specific Properties'
    }

    return selectedTenants.length > 0
      ? selectedTenants.map((tenant) => tenant.full_name || 'Unnamed Tenant').join(', ')
      : 'Specific Tenants'
  }, [selectedBuildings, selectedScope, selectedTenants])

  // Function to load tenant list
  const loadTenants = async (activeFilters = filters, activePage = page) => {
    const { tenants: tenantRows, count, error } = await getTenants({
      filters: activeFilters,
      page: activePage,
    })

    if (error) {
      return { error }
    }

    setTenants(tenantRows)
    setTotalCount(count)
    return { error: null }
  }

  // Function to load combined activity table
  const loadActivity = async () => {
    const { activity: activityRows, error } = await getCommunicationActivity()

    if (error) {
      return { error }
    }

    setActivity(activityRows)
    return { error: null }
  }

  // Function to load all page data
  const loadPageData = async (activeFilters = filters, activePage = page) => {
    const [tenantResult, activityResult] = await Promise.all([
      loadTenants(activeFilters, activePage),
      loadActivity(),
    ])

    return { error: tenantResult.error || activityResult.error }
  }

  // useEffect verifies that only managers can see this page
  useEffect(() => {
    if (authLoading || !sessionChecked) {
      return
    }

    if (!isAuthenticated || !currentUser || !currentProfile) {
      navigate('/')
      return
    }

    if (currentProfile.role !== 'manager') {
      navigate('/tenant')
      return
    }

    const setupCommunicationCenter = async () => {
      const { error } = await loadPageData(filters, page)

      if (error) {
        setErrorMessage(error.message)
      }

      setIsLoading(false)
    }

    setupCommunicationCenter()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, currentProfile, currentUser, isAuthenticated, navigate, sessionChecked])

  // Refresh tenant list and communication activity every 12 seconds without page reload
  usePolling(() => loadPageData(filters, page), {
    enabled: sessionChecked && isAuthenticated && currentProfile?.role === 'manager',
  })

  // Function to update filters and reset back to first page
  const handleFilterChange = async (nextFilters) => {
    setFilters(nextFilters)
    setPage(1)
    setErrorMessage('')

    const { error } = await loadTenants(nextFilters, 1)

    if (error) {
      setErrorMessage(error.message)
    }
  }

  // Function to go to previous page
  const handlePreviousPage = async () => {
    if (page === 1) {
      return
    }

    const nextPage = page - 1
    setPage(nextPage)
    const { error } = await loadTenants(filters, nextPage)

    if (error) {
      setErrorMessage(error.message)
    }
  }

  // Function to go to next page
  const handleNextPage = async () => {
    if (page >= totalPages) {
      return
    }

    const nextPage = page + 1
    setPage(nextPage)
    const { error } = await loadTenants(filters, nextPage)

    if (error) {
      setErrorMessage(error.message)
    }
  }

  // Function to change communication scope
  const handleScopeChange = (nextScope) => {
    setSelectedScope(nextScope)
    setErrorMessage('')
    setSuccessMessage('')
    setModalErrorMessage('')
  }

  // Function to toggle one selected building
  const handleBuildingToggle = (buildingId) => {
    setSelectedBuildings((currentBuildings) => {
      if (currentBuildings.includes(buildingId)) {
        return currentBuildings.filter((currentBuilding) => currentBuilding !== buildingId)
      }

      return [...currentBuildings, buildingId]
    })
    setErrorMessage('')
    setSuccessMessage('')
  }

  // Function to toggle one selected tenant from the table
  const handleToggleTenant = (tenant) => {
    setSelectedTenants((currentTenants) => {
      const isAlreadySelected = currentTenants.some(
        (currentTenant) => currentTenant.id === tenant.id,
      )

      if (isAlreadySelected) {
        return currentTenants.filter((currentTenant) => currentTenant.id !== tenant.id)
      }

      return [...currentTenants, tenant]
    })
    setErrorMessage('')
    setSuccessMessage('')
  }

  // Function to open notification modal
  const handleOpenNotificationModal = () => {
    if (selectedScope === 'building' && selectedBuildings.length === 0) {
      setErrorMessage('Select at least one property before creating a property notification.')
      return
    }

    if (selectedScope === 'tenant' && selectedTenants.length === 0) {
      setErrorMessage('Select at least one tenant before creating a tenant notification.')
      return
    }

    setNotificationForm({
      ...EMPTY_NOTIFICATION_FORM,
      targetBuilding: selectedScope === 'all' ? 'all' : selectedBuildings[0] || 'A',
    })
    setModalErrorMessage('')
    setIsNotificationModalOpen(true)
  }

  // Function to open document modal
  const handleOpenDocumentModal = () => {
    if (selectedScope === 'building' && selectedBuildings.length === 0) {
      setErrorMessage('Select at least one property before uploading a property document.')
      return
    }

    if (selectedScope === 'tenant' && selectedTenants.length === 0) {
      setErrorMessage('Select at least one tenant before uploading a tenant document.')
      return
    }

    setDocumentForm({
      ...EMPTY_DOCUMENT_FORM,
      targetBuilding: selectedScope === 'all' ? 'all' : selectedBuildings[0] || 'A',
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

    if (!selectedFile) {
      return 'Upload file is required.'
    }

    return ''
  }

  // Function to validate document edit form
  const validateDocumentEdit = () => {
    if (!editDocumentForm.documentName.trim()) {
      return 'Document name is required.'
    }

    if (!editDocumentForm.documentType) {
      return 'Document type is required.'
    }

    return ''
  }

  // Function to create notification for all, building, or tenant scope
  const handleCreateNotification = async (event) => {
    event.preventDefault()
    setSuccessMessage('')
    setErrorMessage('')
    setModalErrorMessage('')

    const validationError = validateNotification()

    if (validationError) {
      setModalErrorMessage(validationError)
      return
    }

    // Save one notification for the selected scope target
    setIsSavingNotification(true)
    let notificationResults

    if (selectedScope === 'tenant') {
      notificationResults = await Promise.all(
        selectedTenants.map((tenant) =>
          createTenantNotification({
            tenant,
            currentUser,
            formValues: notificationForm,
          }),
        ),
      )
    } else if (selectedScope === 'building') {
      notificationResults = await Promise.all(
        selectedBuildings.map((buildingId) =>
          createBuildingNotification({
            currentUser,
            formValues: {
              ...notificationForm,
              targetBuilding: buildingId,
            },
          }),
        ),
      )
    } else {
      notificationResults = [
        await createBuildingNotification({
          currentUser,
          formValues: {
            ...notificationForm,
            targetBuilding: 'all',
          },
        }),
      ]
    }

    // Use the first error if any insert failed
    const error = notificationResults.find((result) => result.error)?.error

    if (error) {
      setModalErrorMessage(error.message)
      setIsSavingNotification(false)
      return
    }

    setIsNotificationModalOpen(false)
    setNotificationForm(EMPTY_NOTIFICATION_FORM)
    setSuccessMessage(`Notification created for ${selectedScopeLabel}.`)
    await loadActivity()
    setIsSavingNotification(false)
  }

  // Function to upload document for all, building, or tenant scope
  const handleUploadDocument = async (event) => {
    event.preventDefault()
    setSuccessMessage('')
    setErrorMessage('')
    setModalErrorMessage('')

    const validationError = validateDocument()

    if (validationError) {
      setModalErrorMessage(validationError)
      return
    }

    // Upload one file record for the selected scope target
    setIsUploadingDocument(true)
    const documentResults = []

    if (selectedScope === 'tenant') {
      for (const tenant of selectedTenants) {
        const result = await uploadDocumentForSelectedTenant({
          file: selectedFile,
          formValues: documentForm,
          currentUser,
          currentProfile,
          tenantProfile: tenant,
        })

        documentResults.push(result)

        if (result.error) {
          break
        }
      }
    } else if (selectedScope === 'building') {
      for (const buildingId of selectedBuildings) {
        const result = await uploadBuildingDocument({
          file: selectedFile,
          formValues: {
            ...documentForm,
            targetBuilding: buildingId,
          },
          currentUser,
          currentProfile,
        })

        documentResults.push(result)

        if (result.error) {
          break
        }
      }
    } else {
      documentResults.push(
        await uploadBuildingDocument({
          file: selectedFile,
          formValues: {
            ...documentForm,
            targetBuilding: 'all',
          },
          currentUser,
          currentProfile,
        }),
      )
    }

    // Use the first error if any upload failed
    const error = documentResults.find((result) => result.error)?.error

    if (error) {
      setModalErrorMessage(error.message)
      setIsUploadingDocument(false)
      return
    }

    setIsDocumentModalOpen(false)
    setDocumentForm(EMPTY_DOCUMENT_FORM)
    setSelectedFile(null)
    setSuccessMessage(`Document uploaded for ${selectedScopeLabel}.`)
    await loadActivity()
    setIsUploadingDocument(false)
  }

  // Function to open edit modal from recent activity
  const handleEditActivity = (activityItem) => {
    // Store the row being edited
    setEditingActivityItem(activityItem)
    setModalErrorMessage('')
    setSuccessMessage('')
    setErrorMessage('')

    // Notification rows use the existing notification modal
    if (activityItem.kind === 'Notification') {
      setEditNotificationForm({
        title: activityItem.raw.title,
        message: activityItem.raw.message || '',
        notificationType: activityItem.raw.notification_type,
        targetBuilding: activityItem.raw.target_all_buildings
          ? 'all'
          : activityItem.raw.building_id || '',
        ...publicationForm(activityItem.raw),
      })
      setIsEditingNotificationModalOpen(true)
      return
    }

    // Document rows use a small metadata edit modal
    setEditDocumentForm({
      documentName: activityItem.raw.document_name,
      documentType: activityItem.raw.document_type,
      ...publicationForm(activityItem.raw),
    })
    setIsEditingDocumentModalOpen(true)
  }

  // Function to close notification edit modal
  const handleCloseEditNotificationModal = () => {
    if (!isSavingEdit) {
      setIsEditingNotificationModalOpen(false)
      setEditingActivityItem(null)
    }
  }

  // Function to close document edit modal
  const handleCloseEditDocumentModal = () => {
    if (!isSavingEdit) {
      setIsEditingDocumentModalOpen(false)
      setEditingActivityItem(null)
    }
  }

  // Function to submit notification edits
  const handleUpdateNotification = async (event) => {
    event.preventDefault()
    setModalErrorMessage('')
    setSuccessMessage('')
    setErrorMessage('')

    if (!editNotificationForm.title.trim()) {
      setModalErrorMessage('Notification title is required.')
      return
    }

    if (!editNotificationForm.message.trim()) {
      setModalErrorMessage('Notification message is required.')
      return
    }

    if (!editNotificationForm.notificationType) {
      setModalErrorMessage('Notification type is required.')
      return
    }

    setIsSavingEdit(true)
    const { error } = await updateCommunicationNotification({
      notificationId: editingActivityItem.recordId,
      formValues: editNotificationForm,
    })

    if (error) {
      setModalErrorMessage(error.message)
      setIsSavingEdit(false)
      return
    }

    setIsEditingNotificationModalOpen(false)
    setEditingActivityItem(null)
    setSuccessMessage('Notification updated successfully.')
    await loadActivity()
    setIsSavingEdit(false)
  }

  // Function to submit document metadata edits
  const handleUpdateDocument = async (event) => {
    event.preventDefault()
    setModalErrorMessage('')
    setSuccessMessage('')
    setErrorMessage('')

    const validationError = validateDocumentEdit()

    if (validationError) {
      setModalErrorMessage(validationError)
      return
    }

    setIsSavingEdit(true)
    const { error } = await updateDocumentMetadata({
      documentId: editingActivityItem.recordId,
      formValues: editDocumentForm,
    })

    if (error) {
      setModalErrorMessage(error.message)
      setIsSavingEdit(false)
      return
    }

    setIsEditingDocumentModalOpen(false)
    setEditingActivityItem(null)
    setSuccessMessage('Document updated successfully.')
    await loadActivity()
    setIsSavingEdit(false)
  }

  // Function to delete a recent activity item
  const handleDeleteActivity = async (activityItem) => {
    // Ask before deleting the selected item
    const shouldDelete = window.confirm(`Delete "${activityItem.title}"?`)

    if (!shouldDelete) {
      return
    }

    setSuccessMessage('')
    setErrorMessage('')

    // Delete through the correct existing service
    const { error } =
      activityItem.kind === 'Notification'
        ? await deleteTenantNotification(activityItem.recordId)
        : await deleteDocument(activityItem.raw)

    if (error) {
      setErrorMessage(error.message)
      return
    }

    setSuccessMessage(`${activityItem.kind} deleted successfully.`)
    await loadActivity()
  }

  // Show loading page while auth or communication data is loading
  if (authLoading || isLoading) {
    return (
      <PortalLayout
        role="manager"
        title="Communication Center"
        userName={currentProfile?.full_name}
      >
        <p className="text-lg font-bold text-slate-900">Loading communication center...</p>
      </PortalLayout>
    )
  }

  // Return manager communication center page
  return (
    <PortalLayout
      role="manager"
      title="Communication Center"
      subtitle="Send documents and notifications by property or tenant."
      userName={currentProfile?.full_name}
    >
      {/* Page header actions */}
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-violet-700">
            Manager Communication
          </p>
          <h1 className="mt-2 text-3xl font-bold text-slate-950">
            Communication Center
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Choose a scope, then send one document or notification using the same workflow.
          </p>
        </div>

        {/* Action buttons use the selected communication scope */}
        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          <button
            type="button"
            onClick={handleOpenNotificationModal}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-violet-700 px-5 text-sm font-bold text-white shadow-lg shadow-violet-700/20 hover:bg-violet-800 sm:w-auto"
          >
            <BellPlus size={18} />
            Add Notification
          </button>
          <button
            type="button"
            onClick={handleOpenDocumentModal}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-bold text-white shadow-lg shadow-emerald-600/20 hover:bg-emerald-700 sm:w-auto"
          >
            <Upload size={18} />
            Add Document
          </button>
        </div>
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

      {/* Scope selector */}
      <div className="mt-6">
        <CommunicationScopeSelector
          selectedScope={selectedScope}
          selectedBuildings={selectedBuildings}
          selectedTenants={selectedTenants}
          onScopeChange={handleScopeChange}
          onBuildingToggle={handleBuildingToggle}
        />
      </div>

      {/* Tenant filters and table only appear for Specific Tenant scope */}
      {selectedScope === 'tenant' && (
        <>
          {/* Filters */}
          <div className="mt-6">
            <TenantFilters filters={filters} onFilterChange={handleFilterChange} />
          </div>

          {/* Selectable tenant table */}
          <div className="mt-6">
            <CommunicationTenantTable
              tenants={tenants}
              selectedTenantIds={selectedTenants.map((tenant) => tenant.id)}
              onToggleTenant={handleToggleTenant}
            />
          </div>

          {/* Pagination controls */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-semibold text-slate-500">
              Page {page} of {totalPages}
            </p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handlePreviousPage}
                disabled={page === 1}
                className="h-10 rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                onClick={handleNextPage}
                disabled={page >= totalPages}
                className="h-10 rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}

      {/* Combined activity table */}
      <div className="mt-6">
        <CommunicationActivityTable
          activity={activity}
          onEdit={handleEditActivity}
          onDelete={handleDeleteActivity}
        />
      </div>

      {/* Shared notification modal */}
      <ManagerNotificationModal
        isOpen={isNotificationModalOpen}
        mode="create"
        formValues={notificationForm}
        isSaving={isSavingNotification}
        errorMessage={modalErrorMessage}
        scopeLabel={selectedScopeLabel}
        helperText={`This notification will be sent to ${selectedScopeLabel}.`}
        onClose={handleCloseNotificationModal}
        onFormChange={setNotificationForm}
        onSubmit={handleCreateNotification}
      />

      {/* Shared document upload modal */}
      <ManagerDocumentUploadModal
        isOpen={isDocumentModalOpen}
        formValues={documentForm}
        selectedFile={selectedFile}
        isUploading={isUploadingDocument}
        errorMessage={modalErrorMessage}
        title="Upload Document"
        helperText={`This document will be uploaded for ${selectedScopeLabel}.`}
        scopeLabel={selectedScopeLabel}
        onClose={handleCloseDocumentModal}
        onFormChange={setDocumentForm}
        onFileChange={setSelectedFile}
        onSubmit={handleUploadDocument}
      />

      {/* Shared notification edit modal for recent activity rows */}
      <ManagerNotificationModal
        isOpen={isEditingNotificationModalOpen}
        mode="edit"
        formValues={editNotificationForm}
        isSaving={isSavingEdit}
        errorMessage={modalErrorMessage}
        scopeLabel={editingActivityItem?.scope || 'Communication'}
        helperText="Edit this notification without changing its target scope."
        onClose={handleCloseEditNotificationModal}
        onFormChange={setEditNotificationForm}
        onSubmit={handleUpdateNotification}
      />

      {/* Document edit modal for recent activity rows */}
      <CommunicationDocumentEditModal
        isOpen={isEditingDocumentModalOpen}
        formValues={editDocumentForm}
        isSaving={isSavingEdit}
        errorMessage={modalErrorMessage}
        onClose={handleCloseEditDocumentModal}
        onFormChange={setEditDocumentForm}
        onSubmit={handleUpdateDocument}
      />
    </PortalLayout>
  )
}

// Export manager communication page
export default CommunicationCenter
