// Import React hooks for state and page lifecycle
import { useEffect, useState } from 'react'

// Import route hooks for redirects and dynamic tenant id
import { useNavigate, useParams } from 'react-router-dom'

// Import Redux selector to read current manager
import { useSelector } from 'react-redux'

// Import shared layout and tenant components
import PortalLayout from '../../../components/layout/PortalLayout'
import TenantNotificationSection from '../../../components/notifications/TenantNotificationSection'
import TenantDetailsForm from '../../../components/tenants/TenantDetailsForm'
import TenantDocumentsSection from '../../../components/tenants/TenantDocumentsSection'
import TenantPaymentsSection from '../../../components/tenants/TenantPaymentsSection'

// Import reusable polling hook for background refresh
import usePolling from '../../../hooks/usePolling'

// Import tenant service functions
import { getTenantById, updateTenantByManager } from '../../../services/tenantService'

// TenantDetails page starts here
function TenantDetails() {
  // useParams reads :tenantId from /manager/tenants/:tenantId
  const { tenantId } = useParams()

  // Navigate redirects invalid access away from this manager page
  const navigate = useNavigate()

  // Read logged-in manager from Redux
  const {
    currentUser,
    profile: currentProfile,
    loading: authLoading,
    sessionChecked,
    isAuthenticated,
  } = useSelector((state) => state.auth)

  // State for tenant profile from Supabase
  const [tenant, setTenant] = useState(null)

  // State for editable form values
  const [tenantValues, setTenantValues] = useState({})

  // State for loading and saving
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [isEditingDetails, setIsEditingDetails] = useState(false)

  // State for page messages
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  // Function to load selected tenant
  const loadTenant = async () => {
    // tenantId comes from the dynamic route
    const { tenant: selectedTenant, error } = await getTenantById(tenantId)

    // Show error if Supabase fails
    if (error) {
      setErrorMessage(error.message)
      setIsLoading(false)
      return
    }

    // Show clear message if tenant id does not point to a tenant row
    if (!selectedTenant) {
      setErrorMessage('Tenant not found.')
      setIsLoading(false)
      return
    }

    // Save tenant and copy it into controlled form values
    setTenant(selectedTenant)
    setTenantValues(selectedTenant)
    setIsLoading(false)
  }

  // useEffect verifies manager access and loads the tenant
  useEffect(() => {
    // Wait until Redux has checked the session
    if (authLoading || !sessionChecked) {
      return
    }

    // Redirect logged-out users to login
    if (!isAuthenticated || !currentUser || !currentProfile) {
      navigate('/')
      return
    }

    // Redirect tenants away from manager pages
    if (currentProfile.role !== 'manager') {
      navigate('/tenant')
      return
    }

    // Async setup function loads tenant details for manager
    const setupTenant = async () => {
      await loadTenant()
    }

    // Call setup function
    setupTenant()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, currentProfile, currentUser, isAuthenticated, navigate, sessionChecked, tenantId])

  // Refresh selected tenant details every 12 seconds while the form is not being edited
  usePolling(loadTenant, {
    enabled:
      sessionChecked &&
      isAuthenticated &&
      currentProfile?.role === 'manager' &&
      !isEditingDetails,
  })

  // Function to update one form input
  const handleInputChange = (event) => {
    // Ignore input changes until manager clicks Edit Details
    if (!isEditingDetails) {
      return
    }

    // Controlled input update
    setTenantValues({
      ...tenantValues,
      [event.target.name]: event.target.value,
    })
  }

  // Function to save tenant details
  const handleSubmit = async (event) => {
    event.preventDefault()

    // Do not save while the form is in read-only mode
    if (!isEditingDetails) {
      return
    }

    // Reset messages and show saving state
    setErrorMessage('')
    setSuccessMessage('')
    setIsSaving(true)

    // Update only the selected tenant row
    const { tenant: updatedTenant, error } = await updateTenantByManager(
      tenantId,
      tenantValues,
    )

    // Show error if Supabase blocks update
    if (error) {
      setErrorMessage(error.message)
      setIsSaving(false)
      return
    }

    // Save updated tenant locally
    setTenant(updatedTenant)
    setTenantValues(updatedTenant)
    setSuccessMessage('Tenant details updated successfully.')
    setIsEditingDetails(false)
    setIsSaving(false)
  }

  // Function to unlock tenant details form
  const handleStartEditing = () => {
    setErrorMessage('')
    setSuccessMessage('')
    setIsEditingDetails(true)
  }

  // Function to cancel edits and restore last saved tenant data
  const handleCancelEditing = () => {
    setTenantValues(tenant)
    setErrorMessage('')
    setSuccessMessage('')
    setIsEditingDetails(false)
  }

  // Show loading screen while auth or tenant data is loading
  if (authLoading || isLoading) {
    return (
      <PortalLayout role="manager" title="Tenant Details" userName={currentProfile?.full_name}>
        <p className="text-lg font-bold text-slate-900">Loading tenant...</p>
      </PortalLayout>
    )
  }

  // Return tenant details page
  return (
    <PortalLayout
      role="manager"
      title={tenant?.full_name || 'Tenant Details'}
      subtitle="Manage selected tenant details and documents."
      userName={currentProfile?.full_name}
    >
      <div className="space-y-6">
        {/* Tenant details form */}
        <TenantDetailsForm
          tenantValues={tenantValues}
          isEditing={isEditingDetails}
          isSaving={isSaving}
          successMessage={successMessage}
          errorMessage={errorMessage}
          onStartEditing={handleStartEditing}
          onCancelEditing={handleCancelEditing}
          onInputChange={handleInputChange}
          onSubmit={handleSubmit}
        />

        {/* Selected tenant payments */}
        {tenant && (
          <TenantPaymentsSection tenant={tenant} currentProfile={currentProfile} />
        )}

        {/* Selected tenant documents */}
        {tenant && (
          <TenantDocumentsSection
            tenant={tenant}
            currentUser={currentUser}
            currentProfile={currentProfile}
          />
        )}

        {/* Selected tenant notifications */}
        {tenant && (
          <TenantNotificationSection tenant={tenant} currentUser={currentUser} />
        )}
      </div>
    </PortalLayout>
  )
}

// Export selected tenant details page
export default TenantDetails
