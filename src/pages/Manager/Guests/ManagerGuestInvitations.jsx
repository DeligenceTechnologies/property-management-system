// Import React hooks for local manager state
import { useEffect, useMemo, useState } from 'react'

// Import redirect helper
import { Navigate } from 'react-router-dom'

// Import Redux selector for manager identity
import { useSelector } from 'react-redux'

// Import shared layout and manager guest components
import PortalLayout from '../../../components/layout/PortalLayout'
import ManagerGuestDetailsModal from '../../../components/guests/ManagerGuestDetailsModal'
import ManagerGuestFilters from '../../../components/guests/ManagerGuestFilters'
import ManagerGuestTable from '../../../components/guests/ManagerGuestTable'

// Import reusable polling hook for background refresh
import usePolling from '../../../hooks/usePolling'

// Import guest service
import { getManagerGuestVisits } from '../../../services/guestService'

// Rows per page follows existing tenant pagination size
const PAGE_SIZE = 10

// ManagerGuestInvitations page starts here
function ManagerGuestInvitations() {
  // Read logged-in manager profile
  const { profile, loading, sessionChecked, isAuthenticated } = useSelector(
    (state) => state.auth,
  )

  // Local page state
  const [visits, setVisits] = useState([])
  const [filters, setFilters] = useState({
    tenantName: '',
    buildingId: '',
    flatNumber: '',
    visitDate: '',
    status: 'All',
  })
  const [page, setPage] = useState(1)
  const [selectedVisit, setSelectedVisit] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')

  // Load manager invitations from Supabase
  const loadInvitations = async (showLoading = false) => {
    if (showLoading) {
      setIsLoading(true)
    }

    const { visits: managerVisits, error } = await getManagerGuestVisits()

    if (error) {
      setErrorMessage(error.message)
      setIsLoading(false)
      return
    }

    setVisits(managerVisits)
    setIsLoading(false)
  }

  // Load manager invitations
  useEffect(() => {
    if (loading || !sessionChecked || !profile || profile.role !== 'manager') {
      return
    }

    loadInvitations(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, profile, sessionChecked])

  // Refresh manager guest invitations every 12 seconds without browser reload
  usePolling(() => loadInvitations(false), {
    enabled: sessionChecked && isAuthenticated && profile?.role === 'manager',
  })

  // Apply local manager filters
  const filteredVisits = useMemo(() => {
    return visits.filter((visit) => {
      const matchesTenant =
        !filters.tenantName ||
        visit.tenant_name.toLowerCase().includes(filters.tenantName.toLowerCase())
      const matchesBuilding =
        !filters.buildingId ||
        visit.building_id.toLowerCase().includes(filters.buildingId.toLowerCase())
      const matchesFlat =
        !filters.flatNumber ||
        visit.flat_number.toLowerCase().includes(filters.flatNumber.toLowerCase())
      const matchesDate =
        !filters.visitDate ||
        new Date(visit.valid_from).toISOString().slice(0, 10) === filters.visitDate
      const matchesStatus =
        filters.status === 'All' || visit.computed_status === filters.status

      return matchesTenant && matchesBuilding && matchesFlat && matchesDate && matchesStatus
    })
  }, [filters, visits])

  // Calculate current page rows
  const totalPages = Math.max(1, Math.ceil(filteredVisits.length / PAGE_SIZE))
  const currentPageVisits = filteredVisits.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  // Update filters and reset to first page
  const handleFilterChange = (nextFilters) => {
    setFilters(nextFilters)
    setPage(1)
  }

  // Auth loading
  if (loading || !sessionChecked) {
    return (
      <PortalLayout role="manager" title="Guest Invitations" subtitle="Loading guests.">
        <p className="text-lg font-bold text-slate-900">Loading guest invitations...</p>
      </PortalLayout>
    )
  }

  // Redirect logged-out users
  if (!isAuthenticated || !profile) {
    return <Navigate to="/" replace />
  }

  // Redirect tenants away from manager module
  if (profile.role !== 'manager') {
    return <Navigate to="/tenant" replace />
  }

  // Return manager page
  return (
    <PortalLayout
      role="manager"
      title="Guest Invitations"
      subtitle="Review guest passes created by tenants."
      userName={profile.full_name || profile.email}
    >
      <div>
        <p className="text-sm font-semibold uppercase tracking-wide text-violet-700">
          Manager Guests
        </p>
        <h1 className="mt-2 text-3xl font-bold text-slate-950">Guest Invitations</h1>
        <p className="mt-2 text-sm text-slate-500">
          See which tenant invited guests, for which property and unit, and when.
        </p>
      </div>

      {errorMessage && (
        <p className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">
          {errorMessage}
        </p>
      )}

      <div className="mt-6">
        <ManagerGuestFilters filters={filters} onFilterChange={handleFilterChange} />
      </div>

      <div className="mt-6">
        {isLoading ? (
          <p className="rounded-xl bg-white px-4 py-3 text-sm font-semibold text-slate-600 shadow-sm">
            Loading invitations...
          </p>
        ) : (
          <ManagerGuestTable visits={currentPageVisits} onViewDetails={setSelectedVisit} />
        )}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-semibold text-slate-500">
          Page {page} of {totalPages}
        </p>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setPage((currentPage) => Math.max(1, currentPage - 1))}
            disabled={page === 1}
            className="h-10 rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Previous
          </button>
          <button
            type="button"
            onClick={() => setPage((currentPage) => Math.min(totalPages, currentPage + 1))}
            disabled={page >= totalPages}
            className="h-10 rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>

      <ManagerGuestDetailsModal
        visit={selectedVisit}
        onClose={() => setSelectedVisit(null)}
      />
    </PortalLayout>
  )
}

// Export manager guest invitations page
export default ManagerGuestInvitations
