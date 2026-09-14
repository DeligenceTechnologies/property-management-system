import { publicationForm } from '../../services/publicationSchedule'
// Import React hooks for local state and page synchronization
import { useEffect, useState } from 'react'

// Import add icon
import { Plus } from 'lucide-react'

// Import notification components
import ManagerNotificationModal from './ManagerNotificationModal'
import NotificationTable from './NotificationTable'

// Import reusable polling hook for background refresh
import usePolling from '../../hooks/usePolling'

// Import notification service functions
import {
  createTenantNotification,
  deleteTenantNotification,
  getNotificationsForSelectedTenant,
  updateTenantNotification,
} from '../../services/notificationService'

// Empty form used when creating a new notification
const EMPTY_NOTIFICATION_FORM = {
  title: '',
  message: '',
  notificationType: '',
  visibleToTenant: true,
}

// TenantNotificationSection manages notifications for one selected tenant
function TenantNotificationSection({ tenant, currentUser }) {
  // State for selected tenant notifications
  const [notifications, setNotifications] = useState([])

  // State for loading notifications
  const [isLoading, setIsLoading] = useState(true)

  // State for modal open/close
  const [isModalOpen, setIsModalOpen] = useState(false)

  // State for create/edit modal mode
  const [modalMode, setModalMode] = useState('create')

  // State for the notification being edited
  const [editingNotification, setEditingNotification] = useState(null)

  // State for controlled modal form values
  const [formValues, setFormValues] = useState(EMPTY_NOTIFICATION_FORM)

  // State for save/delete loading
  const [isSaving, setIsSaving] = useState(false)

  // State for success and error messages
  const [successMessage, setSuccessMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [modalErrorMessage, setModalErrorMessage] = useState('')

  // Load selected tenant notifications
  const loadNotifications = async () => {
    // Clear old load errors before fetching again
    setErrorMessage('')

    // Fetch personal, building, and all-building notifications for this selected tenant
    const { notifications: selectedTenantNotifications, error } =
      await getNotificationsForSelectedTenant(tenant)

    // Show load error
    if (error) {
      setErrorMessage('Failed to load notifications.')
      setIsLoading(false)
      return
    }

    // Save notification rows locally
    setNotifications(selectedTenantNotifications)
    setIsLoading(false)
  }

  // useEffect loads notifications when selected tenant changes
  useEffect(() => {
    // Explain useEffect: this synchronizes the component with tenant.id changes
    const setupNotifications = async () => {
      setIsLoading(true)
      await loadNotifications()
    }

    // Call async setup function
    setupNotifications()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tenant.id])

  // Refresh selected tenant notifications every 12 seconds without browser reload
  usePolling(loadNotifications, {
    enabled: Boolean(tenant?.id),
  })

  // Function to validate notification form before saving
  const validateForm = () => {
    // Title, message, and type are required by UI and database
    if (!formValues.title.trim()) {
      return 'Notification title is required.'
    }

    if (!formValues.message.trim()) {
      return 'Notification message is required.'
    }

    if (!formValues.notificationType) {
      return 'Notification type is required.'
    }

    if (formValues.title.length > 150) {
      return 'Notification title must be 150 characters or less.'
    }

    if (formValues.message.length > 2000) {
      return 'Notification message must be 2000 characters or less.'
    }

    return ''
  }

  // Function to open modal for creating a new notification
  const handleOpenCreateModal = () => {
    // Toggle modal into create mode and reset previous edit values
    setModalMode('create')
    setEditingNotification(null)
    setFormValues(EMPTY_NOTIFICATION_FORM)
    setModalErrorMessage('')
    setIsModalOpen(true)
  }

  // Function to open modal for editing an existing notification
  const handleOpenEditModal = (notification) => {
    // Toggle modal into edit mode and pre-fill existing values
    setModalMode('edit')
    setEditingNotification(notification)
    setFormValues({
      title: notification.title,
      message: notification.message,
      notificationType: notification.notification_type,
      ...publicationForm(notification),
    })
    setModalErrorMessage('')
    setIsModalOpen(true)
  }

  // Function to close modal
  const handleCloseModal = () => {
    // Do not allow modal closing during an active save
    if (!isSaving) {
      setIsModalOpen(false)
    }
  }

  // Create notification for selected tenant or update existing one
  const handleSubmit = async (event) => {
    event.preventDefault()

    // Clear old messages before a new action
    setSuccessMessage('')
    setErrorMessage('')
    setModalErrorMessage('')

    // Validate before calling Supabase
    const validationError = validateForm()

    if (validationError) {
      setModalErrorMessage(validationError)
      return
    }

    // Start saving state
    setIsSaving(true)

    // Choose create or edit service function
    const { error } =
      modalMode === 'edit' && editingNotification
        ? await updateTenantNotification({
            notificationId: editingNotification.id,
            tenantId: tenant.id,
            formValues,
          })
        : await createTenantNotification({
            tenant,
            currentUser,
            formValues,
          })

    // Show save error
    if (error) {
      setModalErrorMessage(error.message)
      setIsSaving(false)
      return
    }

    // Reset modal after successful create/update
    setIsModalOpen(false)
    setFormValues(EMPTY_NOTIFICATION_FORM)
    setEditingNotification(null)
    setSuccessMessage(
      modalMode === 'edit'
        ? 'Notification updated successfully.'
        : 'Notification created successfully.',
    )

    // Refresh list so new data appears without browser refresh
    await loadNotifications()
    setIsSaving(false)
  }

  // Delete notification after confirmation
  const handleDelete = async (notification) => {
    // Ask before deleting notification content
    const shouldDelete = window.confirm(`Delete notification "${notification.title}"?`)

    if (!shouldDelete) {
      return
    }

    // Clear old messages and start saving state
    setSuccessMessage('')
    setErrorMessage('')
    setIsSaving(true)

    // Delete notification through service
    const { error } = await deleteTenantNotification(notification.id)

    // Show delete error
    if (error) {
      setErrorMessage(error.message)
      setIsSaving(false)
      return
    }

    // Refresh list after delete
    setSuccessMessage('Notification deleted successfully.')
    await loadNotifications()
    setIsSaving(false)
  }

  // Return selected tenant notification UI
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      {/* Notification section header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-950">Notifications</h2>
          <p className="mt-2 text-sm text-slate-500">
            Create personal notifications and review property notifications for this tenant.
          </p>
        </div>

        {/* Add Notification button opens modal without changing route */}
        <button
          type="button"
          onClick={handleOpenCreateModal}
          disabled={isSaving}
          className="flex h-12 items-center justify-center gap-2 rounded-xl bg-violet-700 px-5 text-sm font-bold text-white shadow-lg shadow-violet-700/20 hover:bg-violet-800 disabled:cursor-not-allowed disabled:bg-violet-300"
        >
          <Plus size={18} />
          Add Notification
        </button>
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

      {/* Loading state */}
      {isLoading ? (
        <p className="mt-6 text-sm font-semibold text-slate-600">
          Loading notifications...
        </p>
      ) : (
        <NotificationTable
          notifications={notifications}
          onEdit={handleOpenEditModal}
          onDelete={handleDelete}
        />
      )}

      {/* Manager create/edit notification modal */}
      <ManagerNotificationModal
        isOpen={isModalOpen}
        mode={modalMode}
        formValues={formValues}
        isSaving={isSaving}
        errorMessage={modalErrorMessage}
        onClose={handleCloseModal}
        onFormChange={setFormValues}
        onSubmit={handleSubmit}
      />
    </section>
  )
}

// Export selected tenant notification section
export default TenantNotificationSection
