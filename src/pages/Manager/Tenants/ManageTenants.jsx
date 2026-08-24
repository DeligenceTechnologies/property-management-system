// Import React hooks for local page state
import { useEffect, useState } from 'react'

// Import navigation hook for redirects
import { useNavigate } from 'react-router-dom'

// Import Redux selector to read logged-in manager
import { useSelector } from 'react-redux'

// Import plus icon for add tenant placeholder button
import { Plus } from 'lucide-react'

// Import shared layout and tenant components
import AddTenantModal from '../../../components/tenants/AddTenantModal'
import PortalLayout from '../../../components/layout/PortalLayout'
import TenantFilters from '../../../components/tenants/TenantFilters'
import TenantTable from '../../../components/tenants/TenantTable'

// Import reusable polling hook for background refresh
import usePolling from '../../../hooks/usePolling'

// Import tenant service functions
import { getTenants, inviteTenant, TENANTS_PAGE_SIZE } from '../../../services/tenantService'

// ManageTenants page starts here
function ManageTenants() {
  // Navigate redirects non-managers away from this page
  const navigate = useNavigate()

  // Read logged-in auth/profile state from Redux
  const {
    profile: currentProfile,
    loading: authLoading,
    sessionChecked,
    isAuthenticated,
  } = useSelector((state) => state.auth)

  // State for tenant rows
  const [tenants, setTenants] = useState([])

  // State for total tenant count from Supabase
  const [totalCount, setTotalCount] = useState(0)

  // State for current page number
  const [page, setPage] = useState(1)

  // State for filters
  const [filters, setFilters] = useState({
    tenantName: '',
    buildingId: '',
    flatNumber: '',
  })

  // State for loading and messages
  const [isLoading, setIsLoading] = useState(true)
  const [isAddTenantModalOpen, setIsAddTenantModalOpen] = useState(false)
  const [isInvitingTenant, setIsInvitingTenant] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [inviteErrorMessage, setInviteErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  // Calculate total pages for pagination controls
  const totalPages = Math.max(1, Math.ceil(totalCount / TENANTS_PAGE_SIZE))

  // Function to load tenant list
  const loadTenants = async (activeFilters = filters, activePage = page) => {
    // Ask tenantService for one filtered page of tenant rows
    const { tenants: tenantRows, count, error } = await getTenants({
      filters: activeFilters,
      page: activePage,
    })

    // Show error if Supabase blocks or fails the query
    if (error) {
      setErrorMessage(error.message)
      setIsLoading(false)
      return
    }

    // Save tenants and count in local state
    setTenants(tenantRows)
    setTotalCount(count)
    setIsLoading(false)
  }

  // useEffect verifies that only managers can see this page
  useEffect(() => {
    // Wait for Redux session check before redirecting
    if (authLoading || !sessionChecked) {
      return
    }

    // Redirect logged-out users to login
    if (!isAuthenticated || !currentProfile) {
      navigate('/')
      return
    }

    // Redirect tenants away from manager pages
    if (currentProfile.role !== 'manager') {
      navigate('/tenant')
      return
    }

    // Async setup function loads first tenant page for managers
    const setupTenants = async () => {
      await loadTenants(filters, page)
    }

    // Call setup function
    setupTenants()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, currentProfile, isAuthenticated, navigate, sessionChecked])

  // Refresh tenant list every 12 seconds without browser reload
  usePolling(() => loadTenants(filters, page), {
    enabled: sessionChecked && isAuthenticated && currentProfile?.role === 'manager',
  })

  // Function to update filters and reset back to first page
  const handleFilterChange = async (nextFilters) => {
    // Filter changes should start from page one
    setFilters(nextFilters)
    setPage(1)
    await loadTenants(nextFilters, 1)
  }

  // Function to go to previous page
  const handlePreviousPage = async () => {
    // Stop when already on first page
    if (page === 1) {
      return
    }

    // Load previous page
    const nextPage = page - 1
    setPage(nextPage)
    await loadTenants(filters, nextPage)
  }

  // Function to go to next page
  const handleNextPage = async () => {
    // Stop when already on last page
    if (page >= totalPages) {
      return
    }

    // Load next page
    const nextPage = page + 1
    setPage(nextPage)
    await loadTenants(filters, nextPage)
  }

  // Function to create and invite a tenant through the secure Edge Function
  const handleInviteTenant = async (tenantData) => {
    // Reset messages before sending the form
    setInviteErrorMessage('')
    setSuccessMessage('')
    setIsInvitingTenant(true)

    // tenantService calls Supabase Edge Function, not Admin API directly from React
    const { result, error } = await inviteTenant(tenantData)

    // Show a clean message if the Edge Function rejects the request
    if (error) {
      setInviteErrorMessage(error.message)
      setIsInvitingTenant(false)
      return false
    }

    // Refresh tenant list so the new tenant appears immediately
    await loadTenants(filters, page)

    // Close modal and show success on the page
    setIsAddTenantModalOpen(false)
    setSuccessMessage(
      result?.message ||
        `Tenant created successfully. Invitation email sent to ${tenantData.email}.`,
    )
    setIsInvitingTenant(false)
    return true
  }

  // Show loading page while auth or tenant data is loading
  if (authLoading || isLoading) {
    return (
      <PortalLayout role="manager" title="Manage Tenants" userName={currentProfile?.full_name}>
        <p className="text-lg font-bold text-slate-900">Loading tenants...</p>
      </PortalLayout>
    )
  }

  // Return manager tenant list page
  return (
    <PortalLayout
      role="manager"
      title="Manage Tenants"
      subtitle="View, filter, and open tenant profiles."
      userName={currentProfile?.full_name}
    >
      {/* Page header actions */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-violet-700">
            Manage Tenants
          </p>
          <h1 className="mt-2 text-3xl font-bold text-slate-950">Tenants</h1>
          <p className="mt-2 text-sm text-slate-500">
            Search tenant profiles and open a tenant to manage details and documents.
          </p>
        </div>

        {/* Add tenant opens a secure invitation modal */}
        <button
          type="button"
          onClick={() => {
            setInviteErrorMessage('')
            setSuccessMessage('')
            setIsAddTenantModalOpen(true)
          }}
          className="flex h-12 items-center justify-center gap-2 rounded-xl bg-violet-700 px-5 text-sm font-bold text-white shadow-lg shadow-violet-700/20 hover:bg-violet-800"
        >
          <Plus size={18} />
          Add Tenant
        </button>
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

      {/* Filters */}
      <div className="mt-6">
        <TenantFilters filters={filters} onFilterChange={handleFilterChange} />
      </div>

      {/* Tenant table */}
      <div className="mt-6">
        <TenantTable tenants={tenants} />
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

      {/* Add Tenant modal */}
      <AddTenantModal
        isOpen={isAddTenantModalOpen}
        isSubmitting={isInvitingTenant}
        errorMessage={inviteErrorMessage}
        onClose={() => {
          if (!isInvitingTenant) {
            setIsAddTenantModalOpen(false)
            setInviteErrorMessage('')
          }
        }}
        onSubmit={handleInviteTenant}
      />
    </PortalLayout>
  )
}

// Export manager tenant list page
export default ManageTenants
