// Import React hooks for loading dashboard data
import { useEffect, useMemo, useState } from 'react'

// Import Link and Navigate for page navigation
import { Link, Navigate } from 'react-router-dom'

// Import Redux selector to read logged-in manager profile
import { useSelector } from 'react-redux'

// Import icons for dashboard cards and actions
import {
  ArrowRight,
  BellRing,
  CalendarCheck,
  CreditCard,
  FileText,
  MessageSquareText,
  UserPlus,
  UsersRound,
} from 'lucide-react'

// Import shared manager layout
import PortalLayout from '../../components/layout/PortalLayout'

// Import reusable polling hook for background refresh
import usePolling from '../../hooks/usePolling'

// Import existing service functions used by manager modules
import { getManagerAmenityBookings, getManagerMembershipRequests } from '../../services/amenityService'
import { getCommunicationActivity } from '../../services/buildingService'
import { getTenantProfiles } from '../../services/documentService'
import { getManagerGuestVisits } from '../../services/guestService'
import {
  formatCurrency,
  getManagerPaymentDues,
  getManagerPayments,
  getPaymentDueDisplayStatus,
} from '../../services/paymentService'

// Format dates in a short readable way
function formatDashboardDate(dateValue) {
  // Return dash when Supabase has no date value
  if (!dateValue) {
    return '-'
  }

  // Use browser date formatting for this beginner-friendly project
  return new Date(dateValue).toLocaleDateString()
}

// Small reusable card for manager dashboard stats
function ManagerSummaryCard({ icon: Icon, label, value, helper, colorClass }) {
  // Return one compact summary card
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start gap-4">
        <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${colorClass}`}>
          <Icon size={24} />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-500">{label}</p>
          <p className="mt-2 wrap-break-word text-2xl font-bold text-slate-950">{value}</p>
          <p className="mt-2 text-sm leading-5 text-slate-500">{helper}</p>
        </div>
      </div>
    </div>
  )
}

// Small card used for manager shortcut actions
function ManagerActionCard({ to, icon: Icon, title, description, colorClass }) {
  // Return one navigation card
  return (
    <Link
      to={to}
      className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg"
    >
      <div className="flex items-start justify-between gap-4">
        <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${colorClass}`}>
          <Icon size={23} />
        </div>
        <ArrowRight
          size={20}
          className="text-slate-300 transition group-hover:translate-x-1 group-hover:text-violet-700"
        />
      </div>
      <h3 className="mt-4 text-lg font-bold text-slate-950">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-slate-500">{description}</p>
    </Link>
  )
}

// ManagerDashboard component starts here
function ManagerDashboard() {
  // Read auth/profile state from Redux
  const {
    profile: currentProfile,
    loading: authLoading,
    sessionChecked,
    isAuthenticated,
  } = useSelector((state) => state.auth)

  // State for manager dashboard data
  const [tenants, setTenants] = useState([])
  const [communicationActivity, setCommunicationActivity] = useState([])
  const [guestVisits, setGuestVisits] = useState([])
  const [amenityBookings, setAmenityBookings] = useState([])
  const [memberships, setMemberships] = useState([])
  const [paymentDues, setPaymentDues] = useState([])
  const [payments, setPayments] = useState([])

  // State for loading and error UI
  const [isDashboardLoading, setIsDashboardLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')

  // Load manager dashboard data from Supabase
  const loadDashboardData = async (showLoading = false) => {
    // Stop if manager profile is not ready
    if (!currentProfile || currentProfile.role !== 'manager') {
      return
    }

    // Clear old load errors
    setErrorMessage('')

    // Only show dashboard loading on first load
    if (showLoading) {
      setIsDashboardLoading(true)
    }

    // Load existing manager modules in parallel
    const [
      tenantResult,
      communicationResult,
      guestResult,
      bookingResult,
      membershipResult,
      dueResult,
      paymentResult,
    ] = await Promise.all([
      getTenantProfiles(),
      getCommunicationActivity(),
      getManagerGuestVisits(),
      getManagerAmenityBookings(),
      getManagerMembershipRequests(),
      getManagerPaymentDues(),
      getManagerPayments(),
    ])

    // Show the first error if any service fails
    if (
      tenantResult.error ||
      communicationResult.error ||
      guestResult.error ||
      bookingResult.error ||
      membershipResult.error ||
      dueResult.error ||
      paymentResult.error
    ) {
      setErrorMessage(
        tenantResult.error?.message ||
          communicationResult.error?.message ||
          guestResult.error?.message ||
          bookingResult.error?.message ||
          membershipResult.error?.message ||
          dueResult.error?.message ||
          paymentResult.error?.message ||
          'Failed to load manager dashboard.',
      )
    }

    // Save rows into local state
    setTenants(tenantResult.tenants || [])
    setCommunicationActivity(communicationResult.activity || [])
    setGuestVisits(guestResult.visits || [])
    setAmenityBookings(bookingResult.bookings || [])
    setMemberships(membershipResult.memberships || [])
    setPaymentDues(dueResult.paymentDues || [])
    setPayments(paymentResult.payments || [])
    setIsDashboardLoading(false)
  }

  // Load dashboard data after manager auth is ready
  useEffect(() => {
    // Wait until Redux has checked the Supabase session
    if (authLoading || !sessionChecked || !currentProfile || currentProfile.role !== 'manager') {
      return
    }

    // Call loader
    loadDashboardData(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, currentProfile, sessionChecked])

  // Refresh manager dashboard every 12 seconds without browser reload
  usePolling(() => loadDashboardData(false), {
    enabled: sessionChecked && isAuthenticated && currentProfile?.role === 'manager',
  })

  // Count pending amenity work for managers
  const pendingAmenityCount = useMemo(() => {
    // Pending bookings plus pending shared membership requests
    const pendingBookings = amenityBookings.filter((booking) => booking.status === 'pending')
    const pendingMemberships = memberships.filter((membership) => membership.status === 'pending')

    return pendingBookings.length + pendingMemberships.length
  }, [amenityBookings, memberships])

  // Count active or upcoming guest passes
  const activeGuestCount = useMemo(
    () =>
      guestVisits.filter((visit) => {
        return visit.computed_status === 'Active' || visit.computed_status === 'Upcoming'
      }).length,
    [guestVisits],
  )

  // Calculate unpaid manager-visible amount
  const unpaidAmount = useMemo(
    () =>
      paymentDues
        .filter((due) => {
          const status = getPaymentDueDisplayStatus(due)
          return status === 'pending' || status === 'overdue'
        })
        .reduce((total, due) => total + Number(due.amount || 0), 0),
    [paymentDues],
  )

  // Build a short operational feed from current module data
  const latestActivity = useMemo(() => {
    // Convert communication rows into one feed shape
    const communicationRows = communicationActivity.map((item) => ({
      id: item.id,
      title: item.title,
      meta: `${item.kind} - ${item.scope}`,
      date: item.createdAt,
      label: item.type || item.kind,
      colorClass: item.kind === 'Document' ? 'bg-emerald-50 text-emerald-700' : 'bg-violet-50 text-violet-700',
    }))

    // Convert guest rows into feed items
    const guestRows = guestVisits.slice(0, 5).map((visit) => ({
      id: `guest-${visit.id}`,
      title: `${visit.tenant_name || 'Tenant'} guest pass`,
      meta: `${visit.computed_status} - ${visit.guest_count || 0} guest(s)`,
      date: visit.created_at,
      label: 'Guest',
      colorClass: 'bg-amber-50 text-amber-700',
    }))

    // Convert payment rows into feed items
    const paymentRows = payments.slice(0, 5).map((payment) => ({
      id: `payment-${payment.id}`,
      title: `${payment.tenant?.full_name || 'Tenant'} - ${formatCurrency(payment.amount)}`,
      meta: payment.status.replaceAll('_', ' '),
      date: payment.created_at,
      label: payment.category || 'Payment',
      colorClass: payment.status === 'paid' ? 'bg-emerald-50 text-emerald-700' : 'bg-violet-50 text-violet-700',
    }))

    // Merge the newest rows from all modules
    return [...communicationRows, ...guestRows, ...paymentRows]
      .sort((firstItem, secondItem) => {
        const firstDate = new Date(firstItem.date || 0).getTime()
        const secondDate = new Date(secondItem.date || 0).getTime()

        return secondDate - firstDate
      })
      .slice(0, 6)
  }, [communicationActivity, guestVisits, payments])

  // Show loading while auth is being checked
  if (authLoading || !sessionChecked) {
    return (
      <PortalLayout role="manager" title="Dashboard" subtitle="Loading your workspace.">
        <p className="text-lg font-bold text-slate-900">Loading dashboard...</p>
      </PortalLayout>
    )
  }

  // Redirect logged-out users to login
  if (!isAuthenticated || !currentProfile) {
    return <Navigate to="/" replace />
  }

  // Redirect tenants away from manager dashboard
  if (currentProfile.role !== 'manager') {
    return <Navigate to="/tenant" replace />
  }

  // Manager display name
  const userName = currentProfile.full_name || currentProfile.email || 'Manager'

  // Return manager dashboard UI
  return (
    <PortalLayout
      role="manager"
      title="Dashboard"
      subtitle="A clean view of tenants, communication, guests, amenities, and payments."
      userName={userName}
    >
      {/* Dashboard header */}
      <section className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-violet-700">
            Manager Home
          </p>
          <h1 className="mt-2 text-3xl font-bold text-slate-950 sm:text-4xl">
            Welcome back, {userName}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            Track daily property work and open the module you need next.
          </p>
        </div>
      </section>

      {/* Error message */}
      {errorMessage && (
        <p className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">
          {errorMessage}
        </p>
      )}

      {/* Loading message */}
      {isDashboardLoading && (
        <p className="mt-5 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-slate-600 shadow-sm">
          Loading manager dashboard data...
        </p>
      )}

      {/* Top summary cards */}
      <section className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <ManagerSummaryCard
          icon={UsersRound}
          label="Tenants"
          value={tenants.length}
          helper="Active tenant profiles"
          colorClass="bg-violet-50 text-violet-700"
        />
        <ManagerSummaryCard
          icon={CalendarCheck}
          label="Amenity Queue"
          value={pendingAmenityCount}
          helper="Bookings and memberships waiting"
          colorClass="bg-amber-50 text-amber-700"
        />
        <ManagerSummaryCard
          icon={UserPlus}
          label="Guest Passes"
          value={activeGuestCount}
          helper="Active or upcoming visits"
          colorClass="bg-teal-50 text-teal-700"
        />
        <ManagerSummaryCard
          icon={CreditCard}
          label="Unpaid Dues"
          value={formatCurrency(unpaidAmount)}
          helper="Pending or overdue charges"
          colorClass="bg-rose-50 text-rose-700"
        />
      </section>

      {/* Main manager content */}
      <section className="mt-6 grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        {/* Quick manager actions */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div>
            <h2 className="text-xl font-bold text-slate-950">Quick Actions</h2>
            <p className="mt-1 text-sm text-slate-500">
              Open the main manager workflows from one place.
            </p>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <ManagerActionCard
              to="/manager/tenants"
              icon={UsersRound}
              title="Manage Tenants"
              description="Search tenants, update profile details, and review tenant records."
              colorClass="bg-violet-50 text-violet-700"
            />
            <ManagerActionCard
              to="/manager/communication"
              icon={MessageSquareText}
              title="Communication"
              description="Send documents and notifications to properties or selected tenants."
              colorClass="bg-emerald-50 text-emerald-700"
            />
            <ManagerActionCard
              to="/manager/amenities"
              icon={CalendarCheck}
              title="Amenities"
              description="Approve bookings and manage shared amenity memberships."
              colorClass="bg-amber-50 text-amber-700"
            />
            <ManagerActionCard
              to="/manager/payments"
              icon={CreditCard}
              title="Payments"
              description="Create tenant dues, cancel unpaid dues, and review Stripe history."
              colorClass="bg-rose-50 text-rose-700"
            />
          </div>
        </div>

        {/* Recent activity */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl font-bold text-slate-950">Recent Activity</h2>
              <p className="mt-1 text-sm text-slate-500">
                Latest communication, guest, and payment records.
              </p>
            </div>
            <Link
              to="/manager/communication"
              className="inline-flex items-center gap-2 text-sm font-bold text-violet-700 hover:text-violet-800"
            >
              Communication
              <ArrowRight size={16} />
            </Link>
          </div>

          <div className="mt-5 space-y-3">
            {latestActivity.length === 0 && (
              <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-sm font-semibold text-slate-500">
                No recent activity yet.
              </p>
            )}

            {latestActivity.map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="wrap-break-word font-bold text-slate-950">{item.title || 'Untitled'}</p>
                  <p className="mt-1 text-sm capitalize text-slate-500">{item.meta}</p>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <span className={`rounded-full px-3 py-1 text-xs font-bold ${item.colorClass}`}>
                    {item.label}
                  </span>
                  <span className="text-sm font-semibold text-slate-500">
                    {formatDashboardDate(item.date)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Secondary overview */}
      <section className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <FileText className="text-emerald-700" size={22} />
            <h2 className="text-lg font-bold text-slate-950">Communication Items</h2>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-950">
            {communicationActivity.length}
          </p>
          <p className="mt-2 text-sm text-slate-500">
            Recent documents and notifications visible to managers.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <BellRing className="text-amber-700" size={22} />
            <h2 className="text-lg font-bold text-slate-950">Amenity Requests</h2>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-950">
            {amenityBookings.length + memberships.length}
          </p>
          <p className="mt-2 text-sm text-slate-500">
            Booking and membership records across the property.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <CreditCard className="text-rose-700" size={22} />
            <h2 className="text-lg font-bold text-slate-950">Payment Records</h2>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-950">{payments.length}</p>
          <p className="mt-2 text-sm text-slate-500">
            Stripe checkout attempts and completed payments.
          </p>
        </div>
      </section>
    </PortalLayout>
  )
}

// Export component so it can be used in routes
export default ManagerDashboard
