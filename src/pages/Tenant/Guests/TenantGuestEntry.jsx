// Import React hooks for local guest module state
import { useEffect, useState } from 'react'

// Import routing helpers
import { Navigate } from 'react-router-dom'

// Import Redux selector for logged-in tenant profile
import { useSelector } from 'react-redux'

// Import shared portal layout
import PortalLayout from '../../../components/layout/PortalLayout'

// Import guest components
import GuestHistory from '../../../components/guests/GuestHistory'
import GuestPassCard from '../../../components/guests/GuestPassCard'
import GuestVisitForm from '../../../components/guests/GuestVisitForm'

// Import guest service functions
import {
  cancelGuestVisit,
  createGuestVisit,
  getTenantGuestVisits,
  MAX_GUEST_COUNT,
} from '../../../services/guestService'

// Empty guest object for array state
const EMPTY_GUEST = {
  fullName: '',
  phone: '',
  vehicleNumber: '',
  age: '',
}

// Create default datetime-local values for a same-day visit
function getDefaultVisitWindow() {
  // Round to future-ish local times for a friendly default
  const from = new Date()
  from.setHours(from.getHours() + 1, 0, 0, 0)

  const to = new Date(from)
  to.setHours(to.getHours() + 8)

  return {
    validFrom: from.toISOString().slice(0, 16),
    validUntil: to.toISOString().slice(0, 16),
  }
}

// TenantGuestEntry page starts here
function TenantGuestEntry() {
  // Read current tenant identity from Redux
  const { profile, loading, sessionChecked, isAuthenticated } = useSelector(
    (state) => state.auth,
  )

  // Date/time state
  const defaultWindow = getDefaultVisitWindow()
  const [validFrom, setValidFrom] = useState(defaultWindow.validFrom)
  const [validUntil, setValidUntil] = useState(defaultWindow.validUntil)

  // Array state for multiple guests
  const [numberOfGuests, setNumberOfGuests] = useState(1)
  const [guests, setGuests] = useState([{ ...EMPTY_GUEST }])

  // Local module state, no guest Redux slice needed yet
  const [visits, setVisits] = useState([])
  const [selectedPass, setSelectedPass] = useState(null)
  const [historyFilter, setHistoryFilter] = useState('All')
  const [isSaving, setIsSaving] = useState(false)
  const [isLoadingVisits, setIsLoadingVisits] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  // Load tenant guest history
  const loadVisits = async () => {
    const { visits: tenantVisits, error } = await getTenantGuestVisits()

    if (error) {
      setErrorMessage(error.message)
      setIsLoadingVisits(false)
      return
    }

    setVisits(tenantVisits)
    setIsLoadingVisits(false)
  }

  // Load visits after auth is ready
  useEffect(() => {
    if (loading || !sessionChecked || !profile || profile.role !== 'tenant') {
      return
    }

    // Defer the async state updates outside the synchronous effect body
    Promise.resolve().then(loadVisits)
  }, [loading, profile, sessionChecked])

  // Synchronize number of guests with guest objects
  const syncGuestsToCount = (nextCount) => {
    setGuests((currentGuests) => {
      // Add missing guest objects
      if (nextCount > currentGuests.length) {
        const missingGuests = Array.from(
          { length: nextCount - currentGuests.length },
          () => ({ ...EMPTY_GUEST }),
        )

        return [...currentGuests, ...missingGuests]
      }

      // Remove extra guest objects safely
      return currentGuests.slice(0, nextCount)
    })
  }

  // Function to update number of guests
  const handleNumberOfGuestsChange = (value) => {
    // Keep count inside allowed range
    const nextCount = Math.min(
      MAX_GUEST_COUNT,
      Math.max(1, Number(value) || 1),
    )

    setNumberOfGuests(nextCount)
    syncGuestsToCount(nextCount)
  }

  // Add Guest Details button increases both number and array length
  const handleAddGuest = () => {
    if (numberOfGuests >= MAX_GUEST_COUNT) {
      return
    }

    const nextCount = numberOfGuests + 1
    setNumberOfGuests(nextCount)
    syncGuestsToCount(nextCount)
  }

  // Function to update one guest inside array state
  const handleGuestChange = (guestIndex, fieldName, value) => {
    // map() creates a new array and updates only one guest object
    setGuests((currentGuests) =>
      currentGuests.map((guest, index) =>
        index === guestIndex
          ? {
              ...guest,
              [fieldName]: value,
            }
          : guest,
      ),
    )
  }

  // Validate form before saving to Supabase
  const validateForm = () => {
    if (!validFrom) {
      return 'Visit From is required.'
    }

    if (!validUntil) {
      return 'Visit To is required.'
    }

    if (new Date(validUntil) <= new Date(validFrom)) {
      return 'Visit To must be after Visit From.'
    }

    const rangeHours = (new Date(validUntil) - new Date(validFrom)) / (1000 * 60 * 60)

    if (rangeHours > 72) {
      return 'Visit window cannot be longer than 72 hours.'
    }

    const missingGuest = guests.find(
      (guest) => !guest.fullName.trim() || !guest.phone.trim(),
    )

    if (missingGuest) {
      return 'Every guest needs a full name and phone number.'
    }

    return ''
  }

  // Submit form, save visit, save members, then show QR pass
  const handleSubmit = async (event) => {
    event.preventDefault()
    setErrorMessage('')
    setSuccessMessage('')

    const validationError = validateForm()

    if (validationError) {
      setErrorMessage(validationError)
      return
    }

    // Save visit before generating/showing QR
    setIsSaving(true)
    const { visit, error } = await createGuestVisit({
      profile,
      validFrom: new Date(validFrom).toISOString(),
      validUntil: new Date(validUntil).toISOString(),
      guests,
    })

    if (error) {
      setErrorMessage(error.message)
      setIsSaving(false)
      return
    }

    setSelectedPass(visit)
    setSuccessMessage('Guest pass created successfully.')
    await loadVisits()
    setIsSaving(false)
  }

  // Cancel a guest pass
  const handleCancelPass = async (visit) => {
    const shouldCancel = window.confirm('Cancel this guest pass?')

    if (!shouldCancel) {
      return
    }

    const { error } = await cancelGuestVisit(visit.id)

    if (error) {
      setErrorMessage(error.message)
      return
    }

    setSelectedPass(null)
    setSuccessMessage('Guest pass cancelled.')
    await loadVisits()
  }

  // Reset form for another pass
  const handleCreateAnother = () => {
    const nextWindow = getDefaultVisitWindow()
    setValidFrom(nextWindow.validFrom)
    setValidUntil(nextWindow.validUntil)
    setNumberOfGuests(1)
    setGuests([{ ...EMPTY_GUEST }])
    setSelectedPass(null)
    setErrorMessage('')
    setSuccessMessage('')
  }

  // Loading state for auth
  if (loading || !sessionChecked) {
    return (
      <PortalLayout role="tenant" title="Guest Entry" subtitle="Loading guest access.">
        <p className="text-lg font-bold text-slate-900">Loading guest entry...</p>
      </PortalLayout>
    )
  }

  // Redirect logged-out users
  if (!isAuthenticated || !profile) {
    return <Navigate to="/" replace />
  }

  // Redirect managers away from tenant module
  if (profile.role !== 'tenant') {
    return <Navigate to="/manager" replace />
  }

  // Return page UI
  return (
    <PortalLayout
      role="tenant"
      title="Guest Entry"
      subtitle="Invite guests and generate secure QR passes."
      userName={profile.full_name || profile.email}
    >
      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-6">
          <GuestVisitForm
            validFrom={validFrom}
            validUntil={validUntil}
            numberOfGuests={numberOfGuests}
            guests={guests}
            isSaving={isSaving}
            errorMessage={errorMessage}
            maxGuests={MAX_GUEST_COUNT}
            onValidFromChange={setValidFrom}
            onValidUntilChange={setValidUntil}
            onNumberOfGuestsChange={handleNumberOfGuestsChange}
            onGuestChange={handleGuestChange}
            onAddGuest={handleAddGuest}
            onSubmit={handleSubmit}
          />

          {successMessage && (
            <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">
              {successMessage}
            </p>
          )}
        </div>

        <div className="space-y-6">
          {selectedPass && (
            <GuestPassCard
              visit={selectedPass}
              onCancel={handleCancelPass}
              onCreateAnother={handleCreateAnother}
            />
          )}

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-xl font-bold text-slate-950">QR Security</h2>
            <p className="mt-3 text-sm leading-6 text-slate-500">
              The QR code stores only a secure verification link with a random token.
              It does not store guest names, phone numbers, building, flat, or age.
            </p>
            <p className="mt-3 text-sm leading-6 text-slate-500">
              The QR image can still exist after expiry, but verification returns
              Upcoming, Active, Expired, or Cancelled based on the saved visit window.
            </p>
          </section>
        </div>
      </div>

      <div className="mt-6">
        {isLoadingVisits ? (
          <p className="rounded-xl bg-white px-4 py-3 text-sm font-semibold text-slate-600 shadow-sm">
            Loading guest passes...
          </p>
        ) : (
          <GuestHistory
            visits={visits}
            activeFilter={historyFilter}
            onFilterChange={setHistoryFilter}
            onViewPass={setSelectedPass}
            onCancel={handleCancelPass}
          />
        )}
      </div>
    </PortalLayout>
  )
}

// Export tenant guest page
export default TenantGuestEntry
