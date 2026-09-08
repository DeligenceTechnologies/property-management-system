// Import React hooks for page state and loading data
import { useEffect, useMemo, useState } from 'react'

// Import navigation helper for redirects
import { Navigate } from 'react-router-dom'

// Import Redux selector to read the logged-in tenant profile
import { useSelector } from 'react-redux'

// Import icons for the maintenance page
import {
  ClipboardList,
  Clock3,
  CheckCircle2,
  CircleDot,
  Send,
  Wrench,
  X,
} from 'lucide-react'

// Import the shared portal layout
import PortalLayout from '../../../components/layout/PortalLayout'

// Import reusable polling hook for background refresh
import usePolling from '../../../hooks/usePolling'

// Import maintenance service helpers
import {
  MAINTENANCE_CATEGORIES,
  MAINTENANCE_LOCATIONS,
  MAINTENANCE_URGENCIES,
  getMaintenanceDecisionsForTenant,
  getMaintenanceDisplayStatus,
  submitMaintenanceComplaint,
} from '../../../services/maintenanceService'

// Small card used for top maintenance numbers
function MaintenanceSummaryCard({ icon: Icon, title, value, helper, colorClass }) {
  // Return one metric card
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start gap-4">
        <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${colorClass}`}>
          <Icon size={24} />
        </div>
        <div>
          <p className="text-sm font-bold text-slate-600">{title}</p>
          <p className="mt-2 text-2xl font-bold text-slate-950">{value}</p>
          <p className="mt-1 text-xs font-semibold text-slate-500">{helper}</p>
        </div>
      </div>
    </div>
  )
}

// Small badge for pending/completed complaint status
function MaintenanceStatusBadge({ status }) {
  // Completed rows use green; all other rows use amber
  const statusClass =
    status === 'Completed'
      ? 'bg-emerald-50 text-emerald-700'
      : 'bg-amber-50 text-amber-700'

  // Return rounded status badge
  return (
    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${statusClass}`}>
      {status}
    </span>
  )
}

// Popup shown after the webhook returns a request id and status
function MaintenanceResponsePopup({ response, onClose }) {
  // Do not render popup until there is a webhook response
  if (!response) {
    return null
  }

  // Return centered popup with close button
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 px-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-bold uppercase tracking-wide text-emerald-700">
              Request Submitted
            </p>
            <h2 className="mt-2 text-2xl font-bold text-slate-950">
              Your request has been submitted successfully.
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-50"
            aria-label="Close popup"
          >
            <X size={20} />
          </button>
        </div>

        <div className="mt-5 space-y-3 rounded-2xl bg-slate-50 p-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
              Request ID
            </p>
            <p className="mt-1 text-lg font-bold text-slate-950">
              {response.request_id || '-'}
            </p>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
              Status
            </p>
            <p className="mt-2">
              <MaintenanceStatusBadge status={response.displayStatus} />
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

// Small select input used by the complaint form
function FormSelect({ label, name, value, options, onChange }) {
  // Return one labeled select field
  return (
    <label className="block">
      <span className="text-sm font-bold text-slate-700">{label}</span>
      <select
        name={name}
        value={value}
        onChange={onChange}
        className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  )
}

// TenantMaintenance page starts here
function TenantMaintenance() {
  // Read auth/profile state from Redux
  const { profile, loading, sessionChecked, isAuthenticated } = useSelector(
    (state) => state.auth,
  )

  // State for complaint rows loaded from Final_decision
  const [complaints, setComplaints] = useState([])

  // State for loading and submit feedback
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [webhookResponse, setWebhookResponse] = useState(null)

  // State for request id returned by the webhook before Supabase refresh catches up
  const [lastSubmittedRequestId, setLastSubmittedRequestId] = useState('')

  // State for the maintenance form
  const [formValues, setFormValues] = useState({
    category: 'Electrical',
    urgency: 'Medium',
    location: 'Kitchen',
    complaint: '',
  })

  // Load complaint history for the current tenant from Supabase
  const loadComplaints = async () => {
    // Stop if profile is not ready
    if (!profile?.id) {
      return
    }

    // Clear old errors before loading
    setErrorMessage('')

    // Fetch rows from Final_decision where tenant_id equals logged-in profile id
    const { complaints: tenantComplaints, error } = await getMaintenanceDecisionsForTenant(
      profile.id,
    )

    // Show Supabase error if loading fails
    if (error) {
      setErrorMessage(error.message)
      setIsLoading(false)
      return
    }

    // Save complaint rows in page state
    setComplaints(tenantComplaints)
    setIsLoading(false)
  }

  // Load the page after auth session is ready
  useEffect(() => {
    // Wait until Redux finishes checking the session
    if (loading || !sessionChecked || !profile || profile.role !== 'tenant') {
      return
    }

    // Load complaint history
    loadComplaints()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, profile, sessionChecked])

  // Refresh maintenance status every 12 seconds without refreshing the browser
  usePolling(loadComplaints, {
    enabled: sessionChecked && isAuthenticated && profile?.role === 'tenant',
  })

  // Calculate top stats from Supabase rows
  const maintenanceStats = useMemo(() => {
    // Count completed rows
    const completedCount = complaints.filter(
      (complaint) => complaint.displayStatus === 'Completed',
    ).length

    // Count pending rows
    const pendingCount = complaints.length - completedCount

    // Return all summary values
    return {
      total: complaints.length,
      pending: pendingCount,
      completed: completedCount,
      latest: complaints[0]?.requestId || lastSubmittedRequestId || '-',
    }
  }, [complaints, lastSubmittedRequestId])

  // Pick the most recent complaint for the right-side card
  const recentComplaint = complaints[0] || null

  // Update form state when a field changes
  const handleFormChange = (event) => {
    // Pull name and value from the changed field
    const { name, value } = event.target

    // Save the changed value
    setFormValues((currentValues) => ({
      ...currentValues,
      [name]: value,
    }))
  }

  // Submit complaint to webhook
  const handleSubmitComplaint = async (event) => {
    event.preventDefault()

    // Clear old feedback messages
    setErrorMessage('')
    setSuccessMessage('')
    setWebhookResponse(null)

    // Stop if complaint details are empty
    if (!formValues.complaint.trim()) {
      setErrorMessage('Please describe the maintenance request before submitting.')
      return
    }

    // Show button loading
    setIsSubmitting(true)

    // Send payload to Make.com webhook
    const { data, error } = await submitMaintenanceComplaint({
      currentProfile: profile,
      formValues: {
        ...formValues,
        complaint: formValues.complaint.trim(),
      },
    })

    // Stop loading after webhook returns
    setIsSubmitting(false)

    // Show error if webhook failed
    if (error) {
      setErrorMessage(error.message)
      return
    }

    // Store returned request id in memory for immediate display
    setLastSubmittedRequestId(data?.request_id || '')

    // Show popup with the request details returned by the webhook
    setWebhookResponse({
      request_id: data?.request_id || '-',
      status: data?.status || 'Pending',
      displayStatus: getMaintenanceDisplayStatus(data?.status),
    })

    // Show simple success message
    setSuccessMessage('Your request has been submitted successfully.')

    // Clear only the complaint textarea
    setFormValues((currentValues) => ({
      ...currentValues,
      complaint: '',
    }))

    // Reload Supabase rows so the latest Final_decision status appears
    await loadComplaints()
  }

  // Show loading while Redux checks the session
  if (loading || !sessionChecked) {
    return (
      <PortalLayout role="tenant" title="Maintenance" subtitle="Loading maintenance page.">
        <p className="text-lg font-bold text-slate-900">Loading...</p>
      </PortalLayout>
    )
  }

  // Redirect logged-out users
  if (!isAuthenticated || !profile) {
    return <Navigate to="/" replace />
  }

  // Redirect managers away from tenant page
  if (profile.role !== 'tenant') {
    return <Navigate to="/manager" replace />
  }

  // Return tenant maintenance UI
  return (
    <PortalLayout
      role="tenant"
      title="Maintenance"
      subtitle="Raise a maintenance request and track its status."
      userName={profile.full_name}
    >
      {/* Popup shown after Make.com returns request details */}
      <MaintenanceResponsePopup
        response={webhookResponse}
        onClose={() => setWebhookResponse(null)}
      />

      {/* Page title */}
      <section>
        <p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">
          Tenant Maintenance
        </p>
        <h1 className="mt-2 text-3xl font-bold text-slate-950 sm:text-4xl">
          Maintenance Requests
        </h1>
        <p className="mt-2 text-sm font-semibold text-slate-500">
          Send maintenance issues to the property team with category, urgency, and location.
        </p>
      </section>

      {/* Feedback messages */}
      {successMessage && (
        <p className="mt-5 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-700">
          {successMessage}
        </p>
      )}
      {errorMessage && (
        <p className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-sm font-bold text-red-600">
          {errorMessage}
        </p>
      )}

      {/* Top summary cards */}
      <section className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MaintenanceSummaryCard
          icon={ClipboardList}
          title="Total Requests"
          value={maintenanceStats.total}
          helper="From Final_decision"
          colorClass="bg-violet-50 text-violet-700"
        />
        <MaintenanceSummaryCard
          icon={Clock3}
          title="Pending"
          value={maintenanceStats.pending}
          helper="Not completed yet"
          colorClass="bg-amber-50 text-amber-700"
        />
        <MaintenanceSummaryCard
          icon={CheckCircle2}
          title="Completed"
          value={maintenanceStats.completed}
          helper="Status is COMPLETED"
          colorClass="bg-emerald-50 text-emerald-700"
        />
        <MaintenanceSummaryCard
          icon={CircleDot}
          title="Latest Request"
          value={maintenanceStats.latest}
          helper="Most recent request id"
          colorClass="bg-sky-50 text-sky-700"
        />
      </section>

      {/* Form and recent complaint card */}
      <section className="mt-6 grid gap-5 xl:grid-cols-[1.35fr_1fr]">
        {/* Complaint form starts */}
        <form
          onSubmit={handleSubmitComplaint}
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
              <Wrench size={28} />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-slate-950">
                Raise a New Maintenance Request
              </h2>
              <p className="mt-1 text-sm font-semibold text-slate-500">
                Select the issue type, urgency, and location before submitting.
              </p>
            </div>
          </div>

          {/* Select fields */}
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            <FormSelect
              label="Category"
              name="category"
              value={formValues.category}
              options={MAINTENANCE_CATEGORIES}
              onChange={handleFormChange}
            />
            <FormSelect
              label="Urgency"
              name="urgency"
              value={formValues.urgency}
              options={MAINTENANCE_URGENCIES}
              onChange={handleFormChange}
            />
            <FormSelect
              label="Location"
              name="location"
              value={formValues.location}
              options={MAINTENANCE_LOCATIONS}
              onChange={handleFormChange}
            />
          </div>

          {/* Complaint textarea */}
          <label className="mt-5 block">
            <span className="text-sm font-bold text-slate-700">Describe the Issue</span>
            <textarea
              name="complaint"
              value={formValues.complaint}
              onChange={handleFormChange}
              rows="7"
              placeholder="Example: Kitchen sink pipe is leaking under the cabinet since this morning."
              className="mt-2 w-full resize-none rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
            />
          </label>

          {/* Submit button */}
          <div className="mt-5 flex justify-end">
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-700/20 transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-70"
            >
              <Send size={18} />
              {isSubmitting ? 'Submitting...' : 'Submit Request'}
            </button>
          </div>
        </form>

        {/* Recent complaint card starts */}
        <aside className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
              <ClipboardList size={28} />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-slate-950">Recent Maintenance Request</h2>
              <p className="mt-1 text-sm font-semibold text-slate-500">
                Latest status for this tenant from Final_decision.
              </p>
            </div>
          </div>

          {/* Recent complaint details */}
          <div className="mt-6 rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-4">
            {recentComplaint ? (
              <div className="space-y-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                    Request ID
                  </p>
                  <p className="mt-1 text-xl font-bold text-slate-950">
                    {recentComplaint.requestId || '-'}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                    Status
                  </p>
                  <p className="mt-2">
                    <MaintenanceStatusBadge status={recentComplaint.displayStatus} />
                  </p>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                      Category
                    </p>
                    <p className="mt-1 text-sm font-bold text-slate-700">
                      {recentComplaint.category || '-'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                      Urgency
                    </p>
                    <p className="mt-1 text-sm font-bold text-slate-700">
                      {recentComplaint.urgency || '-'}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-sm font-bold text-slate-500">
                {lastSubmittedRequestId
                  ? `Request ${lastSubmittedRequestId} was submitted. Waiting for Final_decision row.`
                  : 'No maintenance request submitted yet.'}
              </p>
            )}
          </div>
        </aside>
      </section>

      {/* All complaint history */}
      <section className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-5">
          <h2 className="text-2xl font-bold text-slate-950">My Requests</h2>
          <p className="mt-1 text-sm font-semibold text-slate-500">
            All maintenance decisions loaded from Final_decision for your tenant id.
          </p>
        </div>

        {/* Responsive table wrapper */}
        <div className="overflow-x-auto">
          <table className="min-w-[560px] w-full text-left">
            <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-4">Request ID</th>
                <th className="px-5 py-4">Category</th>
                <th className="px-5 py-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm font-semibold text-slate-600">
              {isLoading ? (
                <tr>
                  <td colSpan="3" className="px-5 py-8 text-center text-slate-500">
                    Loading maintenance requests...
                  </td>
                </tr>
              ) : complaints.length === 0 ? (
                <tr>
                  <td colSpan="3" className="px-5 py-8 text-center text-slate-500">
                    No requests found yet.
                  </td>
                </tr>
              ) : (
                complaints.map((complaint) => (
                  <tr key={`${complaint.requestId}-${complaint.timestamp}`}>
                    <td className="px-5 py-4 font-bold text-slate-950">
                      {complaint.requestId || '-'}
                    </td>
                    <td className="px-5 py-4">{complaint.category || '-'}</td>
                    <td className="px-5 py-4">
                      <MaintenanceStatusBadge status={complaint.displayStatus} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </PortalLayout>
  )
}

// Export TenantMaintenance so the route can render it
export default TenantMaintenance
