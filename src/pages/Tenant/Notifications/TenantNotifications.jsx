// Import React hooks for local state and derived filtered data
import { useEffect, useMemo, useState } from 'react'

// Import navigation for auth redirects
import { useNavigate } from 'react-router-dom'

// Import Redux selector for logged-in tenant profile
import { useSelector } from 'react-redux'

// Import action icon
import { CheckCheck } from 'lucide-react'

// Import shared layout and notification components
import PortalLayout from '../../../components/layout/PortalLayout'
import TenantNotificationFilters from '../../../components/notifications/TenantNotificationFilters'
import TenantNotificationList from '../../../components/notifications/TenantNotificationList'

// Import reusable polling hook for background refresh
import usePolling from '../../../hooks/usePolling'

// Import notification service functions
import {
  getVisibleNotificationsForCurrentTenant,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from '../../../services/notificationService'

// TenantNotifications page starts here
function TenantNotifications() {
  // Navigate sends invalid users to the correct page
  const navigate = useNavigate()

  // Read logged-in user/profile from Redux authSlice
  const {
    profile: currentProfile,
    loading: authLoading,
    sessionChecked,
    isAuthenticated,
  } = useSelector((state) => state.auth)

  // State for tenant-visible notifications
  const [notifications, setNotifications] = useState([])

  // State for loading and button actions
  const [isLoading, setIsLoading] = useState(true)
  const [isActionLoading, setIsActionLoading] = useState(false)

  // State for success and error messages
  const [successMessage, setSuccessMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  // State for local notification filters
  const [filters, setFilters] = useState({
    scope: 'all',
    notificationType: 'all',
  })

  // Load personal and building notifications
  const loadNotifications = async () => {
    // Stop if profile is not available yet
    if (!currentProfile) {
      return
    }

    // Clear old load errors
    setErrorMessage('')

    // Fetch only notifications this tenant can see; RLS enforces visibility too
    const { notifications: visibleNotifications, error } =
      await getVisibleNotificationsForCurrentTenant(currentProfile)

    // Show friendly load error
    if (error) {
      setErrorMessage('Failed to load notifications.')
      setIsLoading(false)
      return
    }

    // Store visible notifications in local page state
    setNotifications(visibleNotifications)
    setIsLoading(false)
  }

  // useEffect checks auth and loads tenant notifications
  useEffect(() => {
    // Wait for Redux session check
    if (authLoading || !sessionChecked) {
      return
    }

    // Redirect logged-out user to login
    if (!isAuthenticated || !currentProfile) {
      navigate('/')
      return
    }

    // Redirect managers away from tenant page
    if (currentProfile.role !== 'tenant') {
      navigate('/manager')
      return
    }

    // Async setup function loads notifications after auth is ready
    const setupNotifications = async () => {
      setIsLoading(true)
      await loadNotifications()
    }

    // Call setup function
    setupNotifications()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, currentProfile, isAuthenticated, navigate, sessionChecked])

  // Refresh tenant notifications every 12 seconds without browser reload
  usePolling(loadNotifications, {
    enabled: sessionChecked && isAuthenticated && currentProfile?.role === 'tenant',
  })

  // useMemo derives notification types for the dropdown without extra Supabase calls
  const notificationTypes = useMemo(() => {
    // Set removes duplicate notification type values
    const typeSet = new Set(
      notifications.map((notification) => notification.notification_type),
    )

    // Convert Set back into a sorted array for rendering
    return Array.from(typeSet).sort()
  }, [notifications])

  // useMemo applies local filters to already-loaded notifications
  const filteredNotifications = useMemo(() => {
    // Filter by scope and notification type
    return notifications.filter((notification) => {
      const matchesScope =
        filters.scope === 'all' || notification.scope === filters.scope
      const matchesType =
        filters.notificationType === 'all' ||
        notification.notification_type === filters.notificationType

      return matchesScope && matchesType
    })
  }, [filters, notifications])

  // Mark one notification as read
  const handleMarkAsRead = async (notification) => {
    // Clear old messages before action
    setSuccessMessage('')
    setErrorMessage('')
    setIsActionLoading(true)

    // Store per-tenant read status
    const { error } = await markNotificationAsRead({
      notificationId: notification.id,
      tenantId: currentProfile.id,
    })

    // Show read error
    if (error) {
      setErrorMessage('Failed to mark notification as read.')
      setIsActionLoading(false)
      return
    }

    // Refresh after action
    await loadNotifications()
    setSuccessMessage('Notification marked as read.')
    setIsActionLoading(false)
  }

  // Mark all notifications as read
  const handleMarkAllAsRead = async () => {
    // Clear old messages before action
    setSuccessMessage('')
    setErrorMessage('')
    setIsActionLoading(true)

    // Store read rows for every unread notification
    const { error } = await markAllNotificationsAsRead({
      notifications,
      tenantId: currentProfile.id,
    })

    // Show bulk read error
    if (error) {
      setErrorMessage('Failed to mark notification as read.')
      setIsActionLoading(false)
      return
    }

    // Refresh after action
    await loadNotifications()
    setSuccessMessage('All notifications marked as read.')
    setIsActionLoading(false)
  }

  // Count unread notifications for button disabled state
  const unreadCount = notifications.filter((notification) => !notification.is_read).length

  // Show loading screen while auth or notifications are loading
  if (authLoading || isLoading) {
    return (
      <PortalLayout
        role="tenant"
        title="Notifications"
        subtitle="View personal and property updates for your property account."
        userName={currentProfile?.full_name}
      >
        <p className="text-lg font-bold text-slate-900">Loading notifications...</p>
      </PortalLayout>
    )
  }

  // Return tenant notifications page UI
  return (
    <PortalLayout
      role="tenant"
      title="Notifications"
      subtitle="View personal and property updates for your property account."
      userName={currentProfile?.full_name}
    >
      {/* Page header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">
            Tenant Notifications
          </p>
          <h1 className="mt-2 text-3xl font-bold text-slate-950">Notifications</h1>
          <p className="mt-2 text-sm text-slate-500">
            View personal and property updates for your property account.
          </p>
        </div>

        {/* Mark All as Read button */}
        <button
          type="button"
          onClick={handleMarkAllAsRead}
          disabled={isActionLoading || unreadCount === 0}
          className="flex h-12 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-bold text-white shadow-lg shadow-emerald-600/20 hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-emerald-300"
        >
          <CheckCheck size={18} />
          Mark All as Read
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

      {/* Filters */}
      <div className="mt-6">
        <TenantNotificationFilters
          filters={filters}
          notificationTypes={notificationTypes}
          onFilterChange={setFilters}
        />
      </div>

      {/* Tenant notification list */}
      <div className="mt-6">
        <TenantNotificationList
          notifications={filteredNotifications}
          isActionLoading={isActionLoading}
          onMarkAsRead={handleMarkAsRead}
        />
      </div>
    </PortalLayout>
  )
}

// Export tenant notifications page
export default TenantNotifications
