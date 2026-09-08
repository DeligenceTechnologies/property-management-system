// Import React hooks for loading dashboard data
import { useEffect, useMemo, useState } from 'react'

// Import navigation helpers
import { Link, Navigate } from 'react-router-dom'

// Import Redux selector to read logged-in tenant profile
import { useSelector } from 'react-redux'

// Import icons for dashboard cards
import {
  BellRing,
  Building2,
  Car,
  CreditCard,
  FileText,
  FolderOpen,
  Sparkles,
  UserPlus,
  UserRound,
} from 'lucide-react'

// Import shared portal layout
import PortalLayout from '../../components/layout/PortalLayout'

// Import reusable polling hook for background refresh
import usePolling from '../../hooks/usePolling'

// Import existing services for documents and notifications
import { getVisibleDocumentsForCurrentTenant } from '../../services/documentService'
import { getVisibleNotificationsForCurrentTenant } from '../../services/notificationService'
import {
  formatCurrency,
  getPaymentDueDisplayStatus,
  getTenantPaymentDues,
} from '../../services/paymentService'

// Small helper formats dates in a beginner-friendly way
function formatDate(dateValue) {
  // Return dash when date is missing
  if (!dateValue) {
    return '-'
  }

  // Convert database date string into readable date
  return new Date(dateValue).toLocaleDateString()
}

// Small reusable card used at the top of the dashboard
function SummaryCard({ icon: Icon, label, value, helper, colorClass }) {
  // Return one summary card
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start gap-4">
        <div className={`flex h-14 w-14 items-center justify-center rounded-2xl ${colorClass}`}>
          <Icon size={28} />
        </div>
        <div>
          <p className="text-sm font-semibold text-slate-600">{label}</p>
          <p className="mt-2 text-2xl font-bold text-slate-950">{value}</p>
          <p className="mt-2 text-sm text-slate-500">{helper}</p>
        </div>
      </div>
    </div>
  )
}

// TenantDashboard component starts here
function TenantDashboard() {
  // Read logged-in tenant details from Redux
  const { profile, loading, sessionChecked, isAuthenticated } = useSelector(
    (state) => state.auth,
  )

  // State for dashboard documents and notifications
  const [documents, setDocuments] = useState([])
  const [notifications, setNotifications] = useState([])
  const [paymentDues, setPaymentDues] = useState([])

  // State for dashboard loading and errors
  const [isDashboardLoading, setIsDashboardLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')

  // Load tenant dashboard data from Supabase
  const loadDashboardData = async (showLoading = false) => {
    // Stop until profile exists
    if (!profile || profile.role !== 'tenant') {
      return
    }

    // Clear old load errors
    setErrorMessage('')

    // Only show dashboard loading on first load
    if (showLoading) {
      setIsDashboardLoading(true)
    }

    // Load existing modules in parallel
    const [documentResult, notificationResult, paymentResult] = await Promise.all([
      getVisibleDocumentsForCurrentTenant(profile),
      getVisibleNotificationsForCurrentTenant(profile),
      getTenantPaymentDues(),
    ])

    // Show first error if any service fails
    if (documentResult.error || notificationResult.error || paymentResult.error) {
      setErrorMessage(
        documentResult.error?.message ||
          notificationResult.error?.message ||
          paymentResult.error?.message ||
          'Failed to load dashboard data.',
      )
    }

    // Save rows locally
    setDocuments(documentResult.documents || [])
    setNotifications(notificationResult.notifications || [])
    setPaymentDues(paymentResult.paymentDues || [])
    setIsDashboardLoading(false)
  }

  // Load tenant dashboard data when profile is ready
  useEffect(() => {
    // Stop until Redux has checked the session and profile exists
    if (loading || !sessionChecked || !profile || profile.role !== 'tenant') {
      return
    }

    // Call loader
    loadDashboardData(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, profile, sessionChecked])

  // Refresh tenant dashboard every 12 seconds without browser reload
  usePolling(() => loadDashboardData(false), {
    enabled: sessionChecked && isAuthenticated && profile?.role === 'tenant',
  })

  // Count unread notifications from loaded notification rows
  const unreadNotificationsCount = useMemo(
    () => notifications.filter((notification) => !notification.is_read).length,
    [notifications],
  )

  // Count personal documents only
  const personalDocumentsCount = useMemo(
    () => documents.filter((document) => document.scope === 'personal').length,
    [documents],
  )

  // Count building documents only
  const buildingDocumentsCount = useMemo(
    () => documents.filter((document) => document.scope === 'building').length,
    [documents],
  )

  // Calculate unpaid payment amount for the dashboard card
  const totalPaymentDue = useMemo(
    () =>
      paymentDues
        .filter((due) => due.status !== 'paid' && due.status !== 'cancelled')
        .reduce((total, due) => total + Number(due.amount || 0), 0),
    [paymentDues],
  )

  // Keep dashboard lists short
  const latestDocuments = documents.slice(0, 3)
  const latestNotifications = notifications.slice(0, 3)

  // Show loading while auth is being checked
  if (loading || !sessionChecked) {
    return (
      <PortalLayout role="tenant" title="Dashboard" subtitle="Loading your home.">
        <p className="text-lg font-bold text-slate-900">Loading dashboard...</p>
      </PortalLayout>
    )
  }

  // Redirect logged-out users
  if (!isAuthenticated || !profile) {
    return <Navigate to="/" replace />
  }

  // Redirect managers away from tenant dashboard
  if (profile.role !== 'tenant') {
    return <Navigate to="/manager" replace />
  }

  // Tenant display name
  const userName = profile.full_name || profile.email || 'Tenant'

  // Return tenant dashboard UI
  return (
    <PortalLayout
      role="tenant"
      title="Dashboard"
      subtitle="Here is what is happening in your home today."
      userName={userName}
    >
      {/* Dashboard header */}
      <section className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">
            Resident dashboard
          </p>
          <h1 className="mt-2 text-3xl font-bold text-slate-950 sm:text-4xl">
            Welcome back, {userName}
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            View your documents, notifications, profile, and assigned parking details.
          </p>
        </div>
      </section>

      {/* Error message */}
      {errorMessage && (
        <p className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">
          {errorMessage}
        </p>
      )}

      {/* Loading message for dashboard data */}
      {isDashboardLoading && (
        <p className="mt-5 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-slate-600 shadow-sm">
          Loading your dashboard data...
        </p>
      )}

      {/* Top summary cards */}
      <section className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          icon={CreditCard}
          label="Amount Due"
          value={formatCurrency(totalPaymentDue)}
          helper="Rent and property charges"
          colorClass="bg-emerald-50 text-emerald-700"
        />
        <SummaryCard
          icon={BellRing}
          label="Unread Notifications"
          value={unreadNotificationsCount}
          helper="Updates from manager and property"
          colorClass="bg-violet-50 text-violet-700"
        />
        <SummaryCard
          icon={FolderOpen}
          label="Documents"
          value={documents.length}
          helper={`${personalDocumentsCount} personal, ${buildingDocumentsCount} property`}
          colorClass="bg-teal-50 text-teal-700"
        />
        <SummaryCard
          icon={Car}
          label="Assigned parking space"
          value={profile.parking_slot_allotted || 'Not assigned'}
          helper="Managed by your property manager"
          colorClass="bg-amber-50 text-amber-700"
        />
      </section>

      {/* Main dashboard content */}
      <section className="mt-6 grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        {/* Left column */}
        <div className="space-y-6">
          {/* Payment dues */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-xl font-bold text-slate-950">Payment Dues</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Current rent and property charges assigned to you.
                </p>
              </div>
              <Link
                to="/tenant/payments"
                className="inline-flex items-center gap-2 text-sm font-bold text-emerald-700 hover:text-emerald-800"
              >
                View Payments
              </Link>
            </div>

            <div className="mt-5 space-y-3">
              {paymentDues.filter((due) => due.status !== 'paid' && due.status !== 'cancelled').length === 0 && (
                <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-sm font-semibold text-slate-500">
                  No unpaid dues right now.
                </p>
              )}

              {paymentDues
                .filter((due) => due.status !== 'paid' && due.status !== 'cancelled')
                .slice(0, 3)
                .map((due) => {
                  // Calculate display status from due date and saved status
                  const dueStatus = getPaymentDueDisplayStatus(due)

                  // Return one due row
                  return (
                    <div
                      key={due.id}
                      className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div>
                        <p className="font-bold text-slate-950">{due.category}</p>
                        <p className="mt-1 text-sm text-slate-500">
                          Due {formatDate(due.due_date)}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${
                            dueStatus === 'overdue'
                              ? 'bg-red-50 text-red-700'
                              : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {dueStatus}
                        </span>
                        <span className="text-lg font-bold text-slate-950">
                          {formatCurrency(due.amount)}
                        </span>
                      </div>
                    </div>
                  )
                })}
            </div>
          </div>

          {/* Recent documents */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-slate-950">Recent Documents</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Latest personal and property documents visible to you.
                </p>
              </div>
              <Link
                to="/tenant/documents"
                className="text-sm font-bold text-emerald-700 hover:text-emerald-800"
              >
                View All
              </Link>
            </div>

            <div className="mt-5 space-y-3">
              {latestDocuments.length === 0 && (
                <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-sm font-semibold text-slate-500">
                  No documents available yet.
                </p>
              )}

              {latestDocuments.map((document) => (
                <div
                  key={document.id}
                  className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                      <FileText size={22} />
                    </div>
                    <div>
                      <p className="font-bold text-slate-950">
                        {document.document_name || 'Untitled Document'}
                      </p>
                      <p className="mt-1 text-sm text-slate-500">
                        {document.document_type || 'Document'} -{' '}
                        {document.scope === 'building' ? 'Property' : 'Personal'}
                      </p>
                    </div>
                  </div>
                  <p className="text-sm font-semibold text-slate-500">
                    {formatDate(document.uploaded_at)}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Quick actions */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-xl font-bold text-slate-950">Quick Actions</h2>
            <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              <Link
                to="/tenant/payments"
                className="rounded-2xl border border-slate-200 p-4 text-center text-sm font-bold text-slate-700 hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
              >
                <CreditCard className="mx-auto mb-2" size={24} />
                Payments
              </Link>
              <Link
                to="/tenant/documents"
                className="rounded-2xl border border-slate-200 p-4 text-center text-sm font-bold text-slate-700 hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
              >
                <FolderOpen className="mx-auto mb-2" size={24} />
                My Documents
              </Link>
              <Link
                to="/tenant/notifications"
                className="rounded-2xl border border-slate-200 p-4 text-center text-sm font-bold text-slate-700 hover:border-sky-200 hover:bg-sky-50 hover:text-sky-700"
              >
                <BellRing className="mx-auto mb-2" size={24} />
                Notifications
              </Link>
              <Link
                to="/tenant/guests"
                className="rounded-2xl border border-slate-200 p-4 text-center text-sm font-bold text-slate-700 hover:border-amber-200 hover:bg-amber-50 hover:text-amber-700"
              >
                <UserPlus className="mx-auto mb-2" size={24} />
                Guest Entry
              </Link>
              <Link
                to="/tenant/amenities"
                className="rounded-2xl border border-slate-200 p-4 text-center text-sm font-bold text-slate-700 hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700"
              >
                <Sparkles className="mx-auto mb-2" size={24} />
                Amenities
              </Link>
              <Link
                to="/tenant/profile"
                className="rounded-2xl border border-slate-200 p-4 text-center text-sm font-bold text-slate-700 hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700"
              >
                <UserRound className="mx-auto mb-2" size={24} />
                Profile
              </Link>
            </div>
          </div>
        </div>

        {/* Right column */}
        <div className="space-y-6">
          {/* Notifications */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-slate-950">Notifications</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Recent property and personal updates.
                </p>
              </div>
              <Link
                to="/tenant/notifications"
                className="text-sm font-bold text-emerald-700 hover:text-emerald-800"
              >
                View All
              </Link>
            </div>

            <div className="mt-5 space-y-4">
              {latestNotifications.length === 0 && (
                <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-sm font-semibold text-slate-500">
                  No notifications yet.
                </p>
              )}

              {latestNotifications.map((notification) => (
                <div key={notification.id} className="border-b border-slate-100 pb-4 last:border-0 last:pb-0">
                  <div className="flex items-start gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
                      <BellRing size={22} />
                    </div>
                    <div>
                      <p className="font-bold text-slate-950">{notification.title}</p>
                      <p className="mt-1 line-clamp-2 text-sm leading-6 text-slate-500">
                        {notification.message}
                      </p>
                      <p className="mt-2 text-xs font-semibold text-slate-400">
                        {formatDate(notification.created_at)} -{' '}
                        {notification.notification_type || 'General'}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Property and parking details */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <Building2 className="text-emerald-700" size={22} />
              <h2 className="text-xl font-bold text-slate-950">My Property</h2>
            </div>
            <div className="mt-5 grid gap-3">
              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
                <span className="text-sm font-semibold text-slate-500">Property</span>
                <span className="text-sm font-bold text-slate-950">
                  {profile.building_id || '-'}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
                <span className="text-sm font-semibold text-slate-500">Floor</span>
                <span className="text-sm font-bold text-slate-950">
                  {profile.floor || '-'}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
                <span className="text-sm font-semibold text-slate-500">Unit</span>
                <span className="text-sm font-bold text-slate-950">
                  {profile.flat_number || '-'}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-amber-50 px-4 py-3">
                <span className="text-sm font-semibold text-amber-700">Parking</span>
                <span className="text-sm font-bold text-amber-900">
                  {profile.parking_slot_allotted || 'Not assigned'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </PortalLayout>
  )
}

// Export component so it can be used in routes
export default TenantDashboard
