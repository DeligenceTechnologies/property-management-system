// Import React local state hook for the modal form
import { useState } from 'react'

// Import X icon for the close button
import { X } from 'lucide-react'

// Empty form values keep the reset logic simple
const EMPTY_TENANT_FORM = {
  full_name: '',
  email: '',
  phone: '',
  building_id: '',
  floor: '',
  flat_number: '',
  emergency_contact: '',
  total_family_members: '',
  parking_slot_allotted: '',
}

// AddTenantModal lets a manager invite a tenant without creating a password
function AddTenantModal({ isOpen, isSubmitting, errorMessage, onClose, onSubmit }) {
  // State stores every input value before sending it to the Edge Function
  const [tenantForm, setTenantForm] = useState(EMPTY_TENANT_FORM)

  // State stores simple frontend validation messages
  const [validationMessage, setValidationMessage] = useState('')

  // Do not render anything when modal is closed
  if (!isOpen) {
    return null
  }

  // Update one form field when the manager types
  const handleInputChange = (event) => {
    setTenantForm({
      ...tenantForm,
      [event.target.name]: event.target.value,
    })
  }

  // Validate required fields before calling Supabase
  const validateForm = () => {
    const requiredFields = [
      ['full_name', 'Full Name'],
      ['email', 'Email'],
      ['phone', 'Phone Number'],
      ['building_id', 'Property ID'],
      ['floor', 'Floor Number'],
      ['flat_number', 'Unit Number'],
    ]

    // Find the first required field that is still empty
    const missingField = requiredFields.find(([fieldName]) => !tenantForm[fieldName].trim())

    // Stop if a required field is missing
    if (missingField) {
      return `${missingField[1]} is required.`
    }

    // Keep email validation beginner-friendly and easy to understand
    if (!tenantForm.email.includes('@')) {
      return 'Enter a valid email address.'
    }

    // Total family members is optional, but if entered it should be a valid number
    if (
      tenantForm.total_family_members &&
      Number.isNaN(Number(tenantForm.total_family_members))
    ) {
      return 'Total Family Members must be a number.'
    }

    // Empty string means the form is valid
    return ''
  }

  // Submit form to parent page, which calls the tenant service
  const handleSubmit = async (event) => {
    event.preventDefault()

    // Run frontend validation first to avoid unnecessary Edge Function calls
    const nextValidationMessage = validateForm()

    if (nextValidationMessage) {
      setValidationMessage(nextValidationMessage)
      return
    }

    // Clear validation before sending data
    setValidationMessage('')

    // Send clean values to the parent component
    const wasCreated = await onSubmit({
      ...tenantForm,
      email: tenantForm.email.trim().toLowerCase(),
      total_family_members: tenantForm.total_family_members
        ? Number(tenantForm.total_family_members)
        : null,
    })

    // Reset the form only after successful creation
    if (wasCreated) {
      setTenantForm(EMPTY_TENANT_FORM)
    }
  }

  // Shared input styling keeps the form visually consistent
  const inputClass =
    'mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-violet-500 disabled:cursor-not-allowed disabled:bg-slate-100'

  // Return modal UI
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 px-4 py-6">
      {/* Modal card starts */}
      <form
        onSubmit={handleSubmit}
        className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6"
      >
        {/* Modal header */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-violet-700">
              Add Tenant
            </p>
            <h2 className="mt-1 text-2xl font-bold text-slate-950">
              Create & Invite Tenant
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              The tenant will receive a Supabase invitation email and create their own
              password securely.
            </p>
          </div>

          {/* Close button */}
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-xl border border-slate-200 p-2 text-slate-500 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            aria-label="Close add tenant modal"
          >
            <X size={18} />
          </button>
        </div>

        {/* Validation or API error */}
        {(validationMessage || errorMessage) && (
          <p className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">
            {validationMessage || errorMessage}
          </p>
        )}

        {/* Tenant form fields */}
        <div className="mt-6 grid gap-5 md:grid-cols-2">
          <label>
            <span className="text-sm font-semibold text-slate-700">Full Name *</span>
            <input
              type="text"
              name="full_name"
              value={tenantForm.full_name}
              onChange={handleInputChange}
              disabled={isSubmitting}
              className={inputClass}
            />
          </label>

          <label>
            <span className="text-sm font-semibold text-slate-700">Email *</span>
            <input
              type="email"
              name="email"
              value={tenantForm.email}
              onChange={handleInputChange}
              disabled={isSubmitting}
              className={inputClass}
            />
          </label>

          <label>
            <span className="text-sm font-semibold text-slate-700">Phone Number *</span>
            <input
              type="text"
              name="phone"
              value={tenantForm.phone}
              onChange={handleInputChange}
              disabled={isSubmitting}
              className={inputClass}
            />
          </label>

          <label>
            <span className="text-sm font-semibold text-slate-700">Property ID *</span>
            <input
              type="text"
              name="building_id"
              value={tenantForm.building_id}
              onChange={handleInputChange}
              disabled={isSubmitting}
              className={inputClass}
            />
          </label>

          <label>
            <span className="text-sm font-semibold text-slate-700">Floor Number *</span>
            <input
              type="text"
              name="floor"
              value={tenantForm.floor}
              onChange={handleInputChange}
              disabled={isSubmitting}
              className={inputClass}
            />
          </label>

          <label>
            <span className="text-sm font-semibold text-slate-700">Unit Number *</span>
            <input
              type="text"
              name="flat_number"
              value={tenantForm.flat_number}
              onChange={handleInputChange}
              disabled={isSubmitting}
              className={inputClass}
            />
          </label>

          <label>
            <span className="text-sm font-semibold text-slate-700">
              Emergency Contact Number
            </span>
            <input
              type="text"
              name="emergency_contact"
              value={tenantForm.emergency_contact}
              onChange={handleInputChange}
              disabled={isSubmitting}
              className={inputClass}
            />
          </label>

          <label>
            <span className="text-sm font-semibold text-slate-700">
              Total Family Members
            </span>
            <input
              type="number"
              name="total_family_members"
              value={tenantForm.total_family_members}
              onChange={handleInputChange}
              disabled={isSubmitting}
              className={inputClass}
            />
          </label>

          <label className="md:col-span-2">
            <span className="text-sm font-semibold text-slate-700">
              Assigned parking space / Parking Number
            </span>
            <input
              type="text"
              name="parking_slot_allotted"
              value={tenantForm.parking_slot_allotted}
              onChange={handleInputChange}
              disabled={isSubmitting}
              className={inputClass}
            />
          </label>
        </div>

        {/* Modal actions */}
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="h-11 rounded-xl border border-slate-200 bg-white px-5 text-sm font-bold text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={isSubmitting}
            className="h-11 rounded-xl bg-violet-700 px-5 text-sm font-bold text-white shadow-lg shadow-violet-700/20 hover:bg-violet-800 disabled:cursor-not-allowed disabled:bg-violet-300"
          >
            {isSubmitting ? 'Creating Tenant...' : 'Create & Invite Tenant'}
          </button>
        </div>
      </form>
    </div>
  )
}

// Export modal so ManageTenants can open it
export default AddTenantModal
