// Import React hooks
import { useEffect, useMemo, useState } from 'react'

// Import router helpers
import { Navigate } from 'react-router-dom'

// Import Redux selector for manager profile
import { useSelector } from 'react-redux'

// Import amenity components and layout
import DeclineReasonModal from '../../../components/amenities/DeclineReasonModal'
import ManagerBookingTable from '../../../components/amenities/ManagerBookingTable'
import ManagerMembershipTable from '../../../components/amenities/ManagerMembershipTable'
import PortalLayout from '../../../components/layout/PortalLayout'

// Import reusable polling hook for background refresh
import usePolling from '../../../hooks/usePolling'

// Import manager service functions
import {
  approveAmenityBooking,
  approveMembership,
  declineAmenityBooking,
  declineMembership,
  getAmenityRequestStatus,
  getManagerAmenityBookings,
  getManagerMembershipRequests,
} from '../../../services/amenityService'

// Import existing tenant profile helper for tenant display names
import { getTenantProfiles } from '../../../services/documentService'

// Manager page tab options
const MANAGER_TABS = [
  { id: 'pending_bookings', label: 'Pending Bookings' },
  { id: 'approved_bookings', label: 'Approved Bookings' },
  { id: 'declined_bookings', label: 'Declined Bookings' },
  { id: 'membership_requests', label: 'Membership Requests' },
  { id: 'active_memberships', label: 'Active Memberships' },
  { id: 'declined_memberships', label: 'Declined Memberships' },
]

// ManagerAmenities page starts here
function ManagerAmenities() {
  // Read logged-in manager details from Redux
  const { profile, loading, sessionChecked, isAuthenticated } = useSelector(
    (state) => state.auth,
  )

  // Store page data and UI state locally
  const [bookings, setBookings] = useState([])
  const [memberships, setMemberships] = useState([])
  const [tenants, setTenants] = useState([])
  const [activeTab, setActiveTab] = useState('pending_bookings')
  const [isPageLoading, setIsPageLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [declineTarget, setDeclineTarget] = useState(null)
  const [declineReason, setDeclineReason] = useState('')

  // Load all manager amenity data
  const loadManagerAmenityData = async (showLoading = false) => {
    setErrorMessage('')

    if (showLoading) {
      setIsPageLoading(true)
    }

    const [bookingResult, membershipResult, tenantResult] = await Promise.all([
      getManagerAmenityBookings(),
      getManagerMembershipRequests(),
      getTenantProfiles(),
    ])

    if (bookingResult.error || membershipResult.error || tenantResult.error) {
      setErrorMessage(
        bookingResult.error?.message ||
          membershipResult.error?.message ||
          tenantResult.error?.message ||
          'Failed to load manager amenities.',
      )
    }

    setBookings(bookingResult.bookings || [])
    setMemberships(membershipResult.memberships || [])
    setTenants(tenantResult.tenants || [])
    setIsPageLoading(false)
  }

  // Load data when manager auth is ready
  useEffect(() => {
    if (loading || !sessionChecked || !profile || profile.role !== 'manager') {
      return
    }

    Promise.resolve().then(() => loadManagerAmenityData(true))
  }, [loading, profile, sessionChecked])

  // Refresh manager amenity requests every 12 seconds without browser reload
  usePolling(() => loadManagerAmenityData(false), {
    enabled: sessionChecked && isAuthenticated && profile?.role === 'manager',
  })

  // Build quick lookup by tenant id
  const tenantsById = useMemo(() => {
    return tenants.reduce((lookup, tenant) => {
      lookup[tenant.id] = tenant
      return lookup
    }, {})
  }, [tenants])

  // Add computed display status to bookings
  const decoratedBookings = useMemo(
    () =>
      bookings.map((booking) => ({
        ...booking,
        display_status: getAmenityRequestStatus(booking, 'booking'),
      })),
    [bookings],
  )

  // Add computed display status to memberships
  const decoratedMemberships = useMemo(
    () =>
      memberships.map((membership) => ({
        ...membership,
        display_status: getAmenityRequestStatus(membership, 'membership'),
      })),
    [memberships],
  )

  // Filter rows for current tab
  const pendingBookings = decoratedBookings.filter((booking) => booking.status === 'pending')
  const approvedBookings = decoratedBookings.filter((booking) => booking.status === 'approved')
  const declinedBookings = decoratedBookings.filter((booking) => booking.status === 'declined')
  const pendingMemberships = decoratedMemberships.filter(
    (membership) => membership.status === 'pending',
  )
  const activeMemberships = decoratedMemberships.filter(
    (membership) => membership.status === 'active',
  )
  const declinedMemberships = decoratedMemberships.filter(
    (membership) => membership.status === 'declined',
  )

  // Approve booking
  const handleApproveBooking = async (booking) => {
    setErrorMessage('')
    setSuccessMessage('')
    setIsSubmitting(true)
    const { error } = await approveAmenityBooking(booking.id)
    setIsSubmitting(false)

    if (error) {
      setErrorMessage(error.message)
      return
    }

    setSuccessMessage('Booking approved.')
    await loadManagerAmenityData()
  }

  // Approve membership
  const handleApproveMembership = async (membership) => {
    setErrorMessage('')
    setSuccessMessage('')
    setIsSubmitting(true)
    const { error } = await approveMembership(membership.id)
    setIsSubmitting(false)

    if (error) {
      setErrorMessage(error.message)
      return
    }

    setSuccessMessage('Membership approved and activated.')
    await loadManagerAmenityData()
  }

  // Open decline modal for booking or membership
  const handleOpenDecline = (kind, row) => {
    setDeclineTarget({ kind, row })
    setDeclineReason('')
  }

  // Close decline modal
  const handleCloseDecline = () => {
    setDeclineTarget(null)
    setDeclineReason('')
  }

  // Confirm decline after manager enters reason
  const handleConfirmDecline = async () => {
    setErrorMessage('')
    setSuccessMessage('')

    if (!declineReason.trim()) {
      setErrorMessage('Decline reason is required.')
      return
    }

    setIsSubmitting(true)
    const result =
      declineTarget.kind === 'booking'
        ? await declineAmenityBooking({
            bookingId: declineTarget.row.id,
            reason: declineReason.trim(),
          })
        : await declineMembership({
            membershipId: declineTarget.row.id,
            reason: declineReason.trim(),
          })
    setIsSubmitting(false)

    if (result.error) {
      setErrorMessage(result.error.message)
      return
    }

    setSuccessMessage('Request declined.')
    handleCloseDecline()
    await loadManagerAmenityData()
  }

  // Show loading while auth is checked
  if (loading || !sessionChecked) {
    return (
      <PortalLayout role="manager" title="Amenities Management" subtitle="Loading amenities.">
        <p className="text-lg font-bold text-slate-900">Loading amenities...</p>
      </PortalLayout>
    )
  }

  // Redirect logged-out users
  if (!isAuthenticated || !profile) {
    return <Navigate to="/" replace />
  }

  // Redirect tenants away
  if (profile.role !== 'manager') {
    return <Navigate to="/tenant" replace />
  }

  return (
    <PortalLayout
      role="manager"
      title="Amenities Management"
      subtitle="Approve bookings and shared amenity memberships."
      userName={profile.full_name}
    >
      <section>
        <p className="text-sm font-bold uppercase tracking-wide text-violet-700">
          Manager Amenities
        </p>
        <h1 className="mt-2 text-3xl font-bold text-slate-950 sm:text-4xl">
          Amenities Management
        </h1>
        <p className="mt-2 text-base font-semibold text-slate-500">
          Review exclusive booking requests and shared membership requests.
        </p>
      </section>

      {errorMessage && (
        <p className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-sm font-bold text-red-600">
          {errorMessage}
        </p>
      )}

      {successMessage && (
        <p className="mt-5 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-700">
          {successMessage}
        </p>
      )}

      {isSubmitting && (
        <p className="mt-5 rounded-xl bg-white px-4 py-3 text-sm font-bold text-slate-600 shadow-sm">
          Saving manager action...
        </p>
      )}

      {isPageLoading && (
        <p className="mt-5 rounded-xl bg-white px-4 py-3 text-sm font-bold text-slate-600 shadow-sm">
          Loading amenity requests...
        </p>
      )}

      <section className="mt-6 flex gap-3 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
        {MANAGER_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`shrink-0 rounded-xl px-4 py-3 text-sm font-bold ${
              activeTab === tab.id
                ? 'bg-violet-600 text-white shadow-lg shadow-violet-600/20'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </section>

      <section className="mt-6">
        {activeTab === 'pending_bookings' && (
          <ManagerBookingTable
            bookings={pendingBookings}
            tenantsById={tenantsById}
            onApprove={handleApproveBooking}
            onDecline={(booking) => handleOpenDecline('booking', booking)}
          />
        )}

        {activeTab === 'approved_bookings' && (
          <ManagerBookingTable
            bookings={approvedBookings}
            tenantsById={tenantsById}
            onApprove={handleApproveBooking}
            onDecline={(booking) => handleOpenDecline('booking', booking)}
          />
        )}

        {activeTab === 'declined_bookings' && (
          <ManagerBookingTable
            bookings={declinedBookings}
            tenantsById={tenantsById}
            onApprove={handleApproveBooking}
            onDecline={(booking) => handleOpenDecline('booking', booking)}
          />
        )}

        {activeTab === 'membership_requests' && (
          <ManagerMembershipTable
            memberships={pendingMemberships}
            tenantsById={tenantsById}
            onApprove={handleApproveMembership}
            onDecline={(membership) => handleOpenDecline('membership', membership)}
          />
        )}

        {activeTab === 'active_memberships' && (
          <ManagerMembershipTable
            memberships={activeMemberships}
            tenantsById={tenantsById}
            onApprove={handleApproveMembership}
            onDecline={(membership) => handleOpenDecline('membership', membership)}
          />
        )}

        {activeTab === 'declined_memberships' && (
          <ManagerMembershipTable
            memberships={declinedMemberships}
            tenantsById={tenantsById}
            onApprove={handleApproveMembership}
            onDecline={(membership) => handleOpenDecline('membership', membership)}
          />
        )}
      </section>

      {declineTarget && (
        <DeclineReasonModal
          title={
            declineTarget.kind === 'booking'
              ? 'Decline Booking'
              : 'Decline Membership'
          }
          reason={declineReason}
          isSubmitting={isSubmitting}
          onReasonChange={setDeclineReason}
          onClose={handleCloseDecline}
          onConfirm={handleConfirmDecline}
        />
      )}
    </PortalLayout>
  )
}

// Export manager amenities page
export default ManagerAmenities
