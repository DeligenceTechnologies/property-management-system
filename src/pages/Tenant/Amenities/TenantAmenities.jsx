// Import React hooks
import { useEffect, useMemo, useState } from 'react'

// Import router helpers
import { Navigate } from 'react-router-dom'

// Import Redux selector for logged-in tenant profile
import { useSelector } from 'react-redux'

// Import shared layout and amenity components
import AmenityGrid from '../../../components/amenities/AmenityGrid'
import BookingForm from '../../../components/amenities/BookingForm'
import MembershipForm from '../../../components/amenities/MembershipForm'
import TenantAmenityRequests from '../../../components/amenities/TenantAmenityRequests'
import PortalLayout from '../../../components/layout/PortalLayout'

// Import reusable polling hook for background refresh
import usePolling from '../../../hooks/usePolling'

// Import amenity service functions
import {
  AMENITY_CONFIG,
  cancelAmenityBooking,
  cancelMembershipRequest,
  createAmenityBooking,
  createMembershipRequest,
  getAmenities,
  getAmenityRequestStatus,
  getTenantAmenityBookings,
  getTenantMemberships,
  getUnavailableSlots,
} from '../../../services/amenityService'

// Helper creates today's date for date inputs
function getTodayDate() {
  return new Date().toISOString().slice(0, 10)
}

// Helper builds initial booking form state
function getInitialBookingValues(selectedAmenityId) {
  return {
    amenityId: selectedAmenityId,
    bookingDate: getTodayDate(),
    timeSlot: '',
    guestCount: '',
    purpose: '',
  }
}

// Helper builds initial membership form state
function getInitialMembershipValues(selectedAmenity) {
  return {
    amenityId: selectedAmenity.id,
    plan: selectedAmenity.plans?.[0] || 'Monthly',
    startDate: getTodayDate(),
    note: '',
  }
}

// TenantAmenities page starts here
function TenantAmenities() {
  // Read current tenant profile from Redux
  const { profile, loading, sessionChecked, isAuthenticated } = useSelector(
    (state) => state.auth,
  )

  // Store amenities, selected card, forms, unavailable slots, and request lists locally
  const [amenities, setAmenities] = useState(AMENITY_CONFIG)
  const [selectedAmenity, setSelectedAmenity] = useState(AMENITY_CONFIG[0])
  const [bookingValues, setBookingValues] = useState(getInitialBookingValues(AMENITY_CONFIG[0].id))
  const [membershipValues, setMembershipValues] = useState(
    getInitialMembershipValues(AMENITY_CONFIG[2]),
  )
  const [unavailableSlots, setUnavailableSlots] = useState([])
  const [bookingRequests, setBookingRequests] = useState([])
  const [membershipRequests, setMembershipRequests] = useState([])
  const [isPageLoading, setIsPageLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  // Load tenant amenity data
  const loadTenantAmenityData = async (showLoading = false) => {
    setErrorMessage('')

    if (showLoading) {
      setIsPageLoading(true)
    }

    const [amenityResult, bookingResult, membershipResult] = await Promise.all([
      getAmenities(),
      getTenantAmenityBookings(),
      getTenantMemberships(),
    ])

    if (amenityResult.error || bookingResult.error || membershipResult.error) {
      setErrorMessage(
        amenityResult.error?.message ||
          bookingResult.error?.message ||
          membershipResult.error?.message ||
          'Failed to load amenities.',
      )
    }

    setAmenities(amenityResult.amenities || AMENITY_CONFIG)
    setBookingRequests(bookingResult.bookings || [])
    setMembershipRequests(membershipResult.memberships || [])
    setIsPageLoading(false)
  }

  // Load initial page data after tenant auth is ready
  useEffect(() => {
    if (loading || !sessionChecked || !profile || profile.role !== 'tenant') {
      return
    }

    Promise.resolve().then(() => loadTenantAmenityData(true))
  }, [loading, profile, sessionChecked])

  // Refresh tenant amenity requests every 12 seconds without browser reload
  usePolling(() => loadTenantAmenityData(false), {
    enabled: sessionChecked && isAuthenticated && profile?.role === 'tenant',
  })

  // Load disabled slots whenever selected booking amenity or date changes
  useEffect(() => {
    if (!selectedAmenity || selectedAmenity.type !== 'booking') {
      Promise.resolve().then(() => setUnavailableSlots([]))
      return
    }

    const loadSlots = async () => {
      const { slots, error } = await getUnavailableSlots({
        amenityId: selectedAmenity.id,
        bookingDate: bookingValues.bookingDate,
      })

      if (error) {
        setErrorMessage(error.message)
      }

      setUnavailableSlots(slots || [])
    }

    Promise.resolve().then(loadSlots)
  }, [selectedAmenity, bookingValues.bookingDate])

  // Combine booking and membership rows for My Requests
  const combinedRequests = useMemo(() => {
    const bookingRows = bookingRequests.map((booking) => {
      const displayStatus = getAmenityRequestStatus(booking, 'booking')

      return {
        ...booking,
        kind: 'booking',
        display_status: displayStatus,
        canCancel: displayStatus === 'pending' || displayStatus === 'approved',
      }
    })

    const membershipRows = membershipRequests.map((membership) => {
      const displayStatus = getAmenityRequestStatus(membership, 'membership')

      return {
        ...membership,
        kind: 'membership',
        display_status: displayStatus,
        canCancel: displayStatus === 'pending',
      }
    })

    return [...bookingRows, ...membershipRows].sort(
      (firstRequest, secondRequest) =>
        new Date(secondRequest.created_at) - new Date(firstRequest.created_at),
    )
  }, [bookingRequests, membershipRequests])

  // Handle selecting amenity card
  const handleAmenitySelect = (amenity) => {
    setSelectedAmenity(amenity)
    setErrorMessage('')
    setSuccessMessage('')

    if (amenity.type === 'booking') {
      setBookingValues(getInitialBookingValues(amenity.id))
    } else {
      setMembershipValues(getInitialMembershipValues(amenity))
    }
  }

  // Update one booking form field
  const handleBookingChange = (fieldName, value) => {
    setBookingValues((currentValues) => ({
      ...currentValues,
      [fieldName]: value,
    }))
  }

  // Update one membership form field
  const handleMembershipChange = (fieldName, value) => {
    setMembershipValues((currentValues) => ({
      ...currentValues,
      [fieldName]: value,
    }))
  }

  // Submit booking request
  const handleBookingSubmit = async (event) => {
    event.preventDefault()
    setErrorMessage('')
    setSuccessMessage('')

    if (!profile.building_id || !profile.flat_number) {
      setErrorMessage('Building and flat number are required in your profile before booking.')
      return
    }

    if (!bookingValues.bookingDate || !bookingValues.timeSlot || !bookingValues.purpose.trim()) {
      setErrorMessage('Date, time slot, and purpose are required.')
      return
    }

    if (unavailableSlots.includes(bookingValues.timeSlot)) {
      setErrorMessage('This slot is already booked. Please choose another slot.')
      return
    }

    setIsSubmitting(true)
    const { error } = await createAmenityBooking({ profile, formValues: bookingValues })
    setIsSubmitting(false)

    if (error) {
      setErrorMessage(error.message)
      return
    }

    setSuccessMessage('Amenity booking request sent to manager.')
    setBookingValues(getInitialBookingValues(selectedAmenity.id))
    await loadTenantAmenityData()
  }

  // Submit membership request
  const handleMembershipSubmit = async (event) => {
    event.preventDefault()
    setErrorMessage('')
    setSuccessMessage('')

    if (!profile.building_id || !profile.flat_number) {
      setErrorMessage('Building and flat number are required in your profile before requesting access.')
      return
    }

    if (!membershipValues.plan || !membershipValues.startDate) {
      setErrorMessage('Plan and start date are required.')
      return
    }

    setIsSubmitting(true)
    const { error } = await createMembershipRequest({ profile, formValues: membershipValues })
    setIsSubmitting(false)

    if (error) {
      setErrorMessage(error.message)
      return
    }

    setSuccessMessage('Membership request sent to manager.')
    setMembershipValues(getInitialMembershipValues(selectedAmenity))
    await loadTenantAmenityData()
  }

  // Cancel tenant request
  const handleCancelRequest = async (request) => {
    setErrorMessage('')
    setSuccessMessage('')

    const result =
      request.kind === 'booking'
        ? await cancelAmenityBooking(request.id)
        : await cancelMembershipRequest(request.id)

    if (result.error) {
      setErrorMessage(result.error.message)
      return
    }

    setSuccessMessage('Amenity request cancelled.')
    await loadTenantAmenityData()
  }

  // Show auth loading state
  if (loading || !sessionChecked) {
    return (
      <PortalLayout role="tenant" title="Amenities" subtitle="Loading amenities.">
        <p className="text-lg font-bold text-slate-900">Loading amenities...</p>
      </PortalLayout>
    )
  }

  // Redirect logged-out users
  if (!isAuthenticated || !profile) {
    return <Navigate to="/" replace />
  }

  // Redirect non-tenants away
  if (profile.role !== 'tenant') {
    return <Navigate to="/manager" replace />
  }

  return (
    <PortalLayout
      role="tenant"
      title="Amenities"
      subtitle="Book amenities and request shared memberships."
      userName={profile.full_name}
    >
      <section>
        <p className="text-sm font-bold uppercase tracking-wide text-emerald-700">
          Amenities
        </p>
        <h1 className="mt-2 text-3xl font-bold text-slate-950 sm:text-4xl">
          Book an Amenity
        </h1>
        <p className="mt-2 text-base font-semibold text-slate-500">
          All booking and membership requests are sent to the manager for approval.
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

      {isPageLoading && (
        <p className="mt-5 rounded-xl bg-white px-4 py-3 text-sm font-bold text-slate-600 shadow-sm">
          Loading amenity requests...
        </p>
      )}

      <AmenityGrid
        amenities={amenities}
        selectedAmenity={selectedAmenity}
        onSelectAmenity={handleAmenitySelect}
      />

      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        {selectedAmenity.type === 'booking' ? (
          <BookingForm
            selectedAmenity={selectedAmenity}
            bookingValues={bookingValues}
            unavailableSlots={unavailableSlots}
            isSubmitting={isSubmitting}
            onChange={handleBookingChange}
            onSubmit={handleBookingSubmit}
          />
        ) : (
          <MembershipForm
            selectedAmenity={selectedAmenity}
            membershipValues={membershipValues}
            isSubmitting={isSubmitting}
            onChange={handleMembershipChange}
            onSubmit={handleMembershipSubmit}
          />
        )}

        <TenantAmenityRequests requests={combinedRequests} onCancel={handleCancelRequest} />
      </section>
    </PortalLayout>
  )
}

// Export page for React Router
export default TenantAmenities
