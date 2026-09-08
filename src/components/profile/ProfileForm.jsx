// Import React hooks for local form state
import { useEffect, useState } from 'react'

// Import Redux hooks for reading and updating profile state
import { useDispatch, useSelector } from 'react-redux'

// Import useNavigate to redirect users when needed
import { useNavigate } from 'react-router-dom'

// Import shared layout used by dashboard and documents
import PortalLayout from '../layout/PortalLayout'
import ThemeSettings from './ThemeSettings'

// Import Redux actions for updating profile
import { updateProfile, updateTenantOwnProfile } from '../../redux/slices/authSlice'

// Reusable input row for profile pages
function ProfileInput({ label, value, name, onChange, disabled = false, type = 'text' }) {
  // Return one labeled profile input
  return (
    <label>
      <span className="text-sm font-semibold text-slate-700">{label}</span>
      <input
        type={type}
        name={name}
        value={value || ''}
        onChange={onChange}
        disabled={disabled}
        className={`mt-2 h-12 w-full rounded-xl border px-4 text-sm outline-none ${
          disabled
            ? 'border-slate-200 bg-slate-100 text-slate-500'
            : 'border-slate-200 bg-white text-slate-900 focus:border-emerald-500'
        }`}
      />
    </label>
  )
}

// ProfileForm renders tenant or manager profile based on expectedRole
function ProfileForm({ expectedRole }) {
  // Dispatch lets this component update Redux and Supabase
  const dispatch = useDispatch()

  // Navigate sends the wrong role back to the correct page
  const navigate = useNavigate()

  // Get profile from Redux
  const { profile, loading, sessionChecked, error, isAuthenticated } = useSelector(
    (state) => state.auth,
  )

  // Local form values keep inputs controlled while editing
  const [formValues, setFormValues] = useState({})

  // Local success message after saving
  const [successMessage, setSuccessMessage] = useState('')

  // Copy Redux profile into local form when profile loads
  useEffect(() => {
    if (profile) {
      // Copy Redux profile into local editable state after async profile load
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFormValues(profile)
    }
  }, [profile])

  // Redirect when no user is logged in
  useEffect(() => {
    if (sessionChecked && !loading && !isAuthenticated) {
      navigate('/')
    }
  }, [isAuthenticated, loading, navigate, sessionChecked])

  // Redirect if user opens the wrong role profile page
  useEffect(() => {
    if (profile && profile.role !== expectedRole) {
      navigate(profile.role === 'manager' ? '/manager/profile' : '/tenant/profile')
    }
  }, [expectedRole, navigate, profile])

  // Update one local form field
  const handleInputChange = (event) => {
    // Update profile input before saving to Supabase
    setFormValues({
      ...formValues,
      [event.target.name]: event.target.value,
    })
  }

  // Save allowed fields for the current role
  const handleSubmit = async (event) => {
    event.preventDefault()

    // Stop when profile has not loaded yet
    if (!profile) {
      return
    }

    // Tenant can edit only personal contact fields
    const tenantUpdates = {
      phone: formValues.phone,
      emergency_contact: formValues.emergency_contact,
      total_family_members: formValues.total_family_members
        ? Number(formValues.total_family_members)
        : null,
    }

    // Manager can edit their own profile details
    const managerUpdates = {
      full_name: formValues.full_name,
      email: formValues.email,
      phone: formValues.phone,
      house_address: formValues.house_address,
      age: formValues.age ? Number(formValues.age) : null,
    }

    // Pick the correct Redux action by role
    const saveAction =
      expectedRole === 'manager'
        ? updateProfile({ userId: profile.id, updates: managerUpdates })
        : updateTenantOwnProfile({ updates: tenantUpdates })

    // Update profile in Supabase and Redux
    const result = await dispatch(saveAction)

    // Show success only when update finished correctly
    if (updateProfile.fulfilled.match(result) || updateTenantOwnProfile.fulfilled.match(result)) {
      setSuccessMessage('Profile updated successfully.')
    }
  }

  // Show loading while Redux is checking Supabase session
  if (loading || !sessionChecked || !profile) {
    return (
      <PortalLayout role={expectedRole} title="Profile" subtitle="Loading profile details.">
        <p className="text-lg font-bold text-slate-900">Loading profile...</p>
      </PortalLayout>
    )
  }

  // Return profile page UI
  return (
    <PortalLayout
      role={expectedRole}
      title="Profile"
      subtitle="View and update your account details."
      userName={profile.full_name || profile.email}
    >
      <ThemeSettings />
      <form
        onSubmit={handleSubmit}
        className="max-w-4xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        {/* Page helper text */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-950">
            {expectedRole === 'manager' ? 'Manager Profile' : 'Tenant Profile'}
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            {expectedRole === 'manager'
              ? 'Managers can update their own contact and personal profile details.'
              : 'Tenants can update contact details. Property details are managed by the manager.'}
          </p>
        </div>

        {/* Error message from Redux */}
        {error && (
          <p className="mb-5 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">
            {error}
          </p>
        )}

        {/* Success message */}
        {successMessage && (
          <p className="mb-5 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">
            {successMessage}
          </p>
        )}

        {/* Tenant profile fields */}
        {expectedRole === 'tenant' && (
          <div className="grid gap-5 md:grid-cols-2">
            <ProfileInput
              label="Full Name"
              name="full_name"
              value={formValues.full_name}
              onChange={handleInputChange}
              disabled
            />
            <ProfileInput
              label="Email"
              name="email"
              type="email"
              value={formValues.email}
              onChange={handleInputChange}
              disabled
            />
            <ProfileInput
              label="Property ID"
              name="building_id"
              value={formValues.building_id}
              onChange={handleInputChange}
              disabled
            />
            <ProfileInput
              label="Floor Number"
              name="floor"
              value={formValues.floor}
              onChange={handleInputChange}
              disabled
            />
            <ProfileInput
              label="Unit Number"
              name="flat_number"
              value={formValues.flat_number}
              onChange={handleInputChange}
              disabled
            />
            <ProfileInput
              label="Assigned parking space"
              name="parking_slot_allotted"
              value={formValues.parking_slot_allotted}
              onChange={handleInputChange}
              disabled
            />
            <ProfileInput
              label="Phone Number"
              name="phone"
              value={formValues.phone}
              onChange={handleInputChange}
            />
            <ProfileInput
              label="Emergency Contact Number"
              name="emergency_contact"
              value={formValues.emergency_contact}
              onChange={handleInputChange}
            />
            <ProfileInput
              label="Total Family Members"
              name="total_family_members"
              type="number"
              value={formValues.total_family_members}
              onChange={handleInputChange}
            />
          </div>
        )}

        {/* Manager profile fields */}
        {expectedRole === 'manager' && (
          <div className="grid gap-5 md:grid-cols-2">
            <ProfileInput
              label="Full Name"
              name="full_name"
              value={formValues.full_name}
              onChange={handleInputChange}
            />
            <ProfileInput
              label="Contact Number"
              name="phone"
              value={formValues.phone}
              onChange={handleInputChange}
            />
            <ProfileInput
              label="Email"
              name="email"
              type="email"
              value={formValues.email}
              onChange={handleInputChange}
            />
            <ProfileInput
              label="House Address"
              name="house_address"
              value={formValues.house_address}
              onChange={handleInputChange}
            />
            <ProfileInput
              label="Age"
              name="age"
              type="number"
              value={formValues.age}
              onChange={handleInputChange}
            />
          </div>
        )}

        {/* Save button */}
        <button
          type="submit"
          disabled={loading}
          className="mt-6 h-12 rounded-xl bg-emerald-600 px-6 text-sm font-bold text-white shadow-lg shadow-emerald-600/20 hover:bg-emerald-700 disabled:bg-emerald-300"
        >
          {loading ? 'Saving...' : 'Save Profile'}
        </button>
      </form>
    </PortalLayout>
  )
}

// Export component for tenant and manager profile pages
export default ProfileForm
