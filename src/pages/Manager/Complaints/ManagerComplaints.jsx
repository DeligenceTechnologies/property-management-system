// Import React hooks for loading complaints and calculating page stats
import { useEffect, useMemo, useState } from 'react'

// Import Navigate for auth redirects
import { Navigate } from 'react-router-dom'

// Import Redux selector to read the logged-in manager profile
import { useSelector } from 'react-redux'

// Import icons for cards and buttons
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Clock3,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react'

// Import shared manager layout
import PortalLayout from '../../../components/layout/PortalLayout'

// Import reusable polling hook for background refresh
import usePolling from '../../../hooks/usePolling'

// Import tenant profile helper so manager can see flat numbers
import { getTenantProfiles } from '../../../services/documentService'

// Import maintenance service functions
import {
  getAllMaintenanceDecisionsForManager,
  getManagerApprovalComplaints,
  updateManagerApprovalDecision,
} from '../../../services/maintenanceService'

// Small summary card for complaint numbers
function ComplaintSummaryCard({ icon: Icon, label, value, helper, colorClass }) {
  // Return one summary card
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start gap-4">
        <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${colorClass}`}>
          <Icon size={24} />
        </div>
        <div>
          <p className="text-sm font-bold text-slate-600">{label}</p>
          <p className="mt-2 text-3xl font-bold text-slate-950">{value}</p>
          <p className="mt-1 text-xs font-semibold text-slate-500">{helper}</p>
        </div>
      </div>
    </div>
  )
}

// Small badge for complaint status values
function ComplaintStatusBadge({ status }) {
  // Decide badge style from status text
  const normalizedStatus = String(status || '').toUpperCase()
  const statusClass =
    normalizedStatus === 'COMPLETED'
      ? 'bg-emerald-50 text-emerald-700'
      : normalizedStatus === 'DISAPPROVED'
        ? 'bg-red-50 text-red-700'
        : 'bg-amber-50 text-amber-700'

  // Return rounded status badge
  return (
    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${statusClass}`}>
      {status || 'Pending'}
    </span>
  )
}

// ManagerComplaints page starts here
function ManagerComplaints() {
  // Read auth state from Redux
  const {
    profile: currentProfile,
    loading: authLoading,
    sessionChecked,
    isAuthenticated,
  } = useSelector((state) => state.auth)

  // State for page data
  const [complaints, setComplaints] = useState([])
  const [approvals, setApprovals] = useState([])
  const [tenantsById, setTenantsById] = useState({})

  // State for loading and action feedback
  const [isLoading, setIsLoading] = useState(true)
  const [actionRequestId, setActionRequestId] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [activeTab, setActiveTab] = useState('all')

  // Load all complaint information for the manager page
  const loadComplaintData = async () => {
    // Clear old messages before loading
    setErrorMessage('')

    // Load tenants, all complaint decisions, and manager approval rows together
    const [tenantResult, complaintResult, approvalResult] = await Promise.all([
      getTenantProfiles(),
      getAllMaintenanceDecisionsForManager(),
      getManagerApprovalComplaints(),
    ])

    // Show the first Supabase error
    if (tenantResult.error || complaintResult.error || approvalResult.error) {
      setErrorMessage(
        tenantResult.error?.message ||
          complaintResult.error?.message ||
          approvalResult.error?.message ||
          'Failed to load maintenance requests.',
      )
    }

    // Build tenant lookup by id for flat number and property details
    const tenantLookup = {}
    ;(tenantResult.tenants || []).forEach((tenant) => {
      tenantLookup[tenant.id] = tenant
    })

    // Save rows to local page state
    setTenantsById(tenantLookup)
    setComplaints(complaintResult.complaints || [])
    setApprovals(approvalResult.approvals || [])
    setIsLoading(false)
  }

  // Load data once the manager session is ready
  useEffect(() => {
    // Wait until Redux has checked the session
    if (authLoading || !sessionChecked || !currentProfile || currentProfile.role !== 'manager') {
      return
    }

    // Load complaint rows
    const setupPage = async () => {
      setIsLoading(true)
      await loadComplaintData()
    }

    // Call setup function
    setupPage()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, currentProfile, sessionChecked])

  // Refresh manager complaint rows every 12 seconds without page reload
  usePolling(loadComplaintData, {
    enabled: sessionChecked && isAuthenticated && currentProfile?.role === 'manager',
  })

  // Calculate page summary numbers
  const complaintStats = useMemo(() => {
    // Count completed rows from Final_decision
    const completedCount = complaints.filter(
      (complaint) => String(complaint.status).toUpperCase() === 'COMPLETED',
    ).length

    // Count all not completed rows
    const pendingCount = complaints.length - completedCount

    // Count approval rows that are not decided yet
    const approvalNeededCount = approvals.filter((approval) => {
      return String(approval.decision || '').toLowerCase() !== 'yes'
    }).length

    // Return all stats
    return {
      total: complaints.length,
      approvalNeeded: approvalNeededCount,
      pending: pendingCount,
      completed: completedCount,
    }
  }, [approvals, complaints])

  // Keep solved complaints in one derived list
  const solvedComplaints = useMemo(() => {
    // Solved means Final_decision.status is COMPLETED
    return complaints.filter((complaint) => {
      return String(complaint.status || '').toUpperCase() === 'COMPLETED'
    })
  }, [complaints])

  // Keep unsolved complaints in one derived list
  const unsolvedComplaints = useMemo(() => {
    // Unsolved means Final_decision.status is not COMPLETED
    return complaints.filter((complaint) => {
      return String(complaint.status || '').toUpperCase() !== 'COMPLETED'
    })
  }, [complaints])

  // Decide which complaint rows should be shown in the complaint table
  const visibleComplaints = useMemo(() => {
    // Solved tab shows only completed complaints
    if (activeTab === 'solved') {
      return solvedComplaints
    }

    // Unsolved tab shows all complaints that are not completed
    if (activeTab === 'unsolved') {
      return unsolvedComplaints
    }

    // Default tab shows all complaints
    return complaints
  }, [activeTab, complaints, solvedComplaints, unsolvedComplaints])

  // Decide table title based on selected tab
  const complaintTableTitle =
    activeTab === 'solved'
      ? 'Solved Maintenance Requests'
      : activeTab === 'unsolved'
        ? 'Unsolved Maintenance Requests'
        : 'All Tenant Maintenance Requests'

  // Decide empty message based on selected tab
  const complaintEmptyMessage =
    activeTab === 'solved'
      ? 'No solved maintenance requests found.'
      : activeTab === 'unsolved'
        ? 'No unsolved maintenance requests found.'
        : 'No tenant maintenance requests found.'

  // Approve or disapprove one manager approval request
  const handleApprovalAction = async (requestId, approved) => {
    // Clear old feedback
    setErrorMessage('')
    setSuccessMessage('')

    // Stop if request id is missing
    if (!requestId) {
      setErrorMessage('Request id is missing.')
      return
    }

    // Track row action loading
    setActionRequestId(requestId)

    // Update decision_1 and checks in Supabase
    const { error } = await updateManagerApprovalDecision({
      requestId,
      approved,
    })

    // Show error if update fails
    if (error) {
      setErrorMessage(error.message)
      setActionRequestId('')
      return
    }

    // Reload fresh rows after update
    await loadComplaintData()

    // Show success message
    setSuccessMessage(approved ? 'Maintenance Request approved.' : 'Maintenance Request disapproved.')
    setActionRequestId('')
  }

  // Show loading shell while auth checks
  if (authLoading || !sessionChecked) {
    return (
      <PortalLayout role="manager" title="Maintenance Requests" subtitle="Loading maintenance requests.">
        <p className="text-lg font-bold text-slate-900">Loading...</p>
      </PortalLayout>
    )
  }

  // Redirect logged-out users
  if (!isAuthenticated || !currentProfile) {
    return <Navigate to="/" replace />
  }

  // Redirect tenants away from manager page
  if (currentProfile.role !== 'manager') {
    return <Navigate to="/tenant" replace />
  }

  // Return manager complaints UI
  return (
    <PortalLayout
      role="manager"
      title="Maintenance Requests"
      subtitle="Review tenant maintenance requests, approval cases, and status."
      userName={currentProfile.full_name}
    >
      {/* Page title */}
      <section>
        <p className="text-sm font-semibold uppercase tracking-wide text-violet-700">
          Manager Maintenance Requests
        </p>
        <h1 className="mt-2 text-3xl font-bold text-slate-950 sm:text-4xl">
          Maintenance Requests Center
        </h1>
        <p className="mt-2 text-sm font-semibold text-slate-500">
          Track maintenance request status and approve escalated cases before they continue.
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

      {/* Summary cards */}
      <section className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <ComplaintSummaryCard
          icon={ClipboardList}
          label="Total Maintenance Requests"
          value={complaintStats.total}
          helper="From Final_decision"
          colorClass="bg-violet-50 text-violet-700"
        />
        <ComplaintSummaryCard
          icon={AlertTriangle}
          label="Manager Approval Needed"
          value={complaintStats.approvalNeeded}
          helper="From MANAGER_APPROVAL"
          colorClass="bg-amber-50 text-amber-700"
        />
        <ComplaintSummaryCard
          icon={Clock3}
          label="Pending Maintenance Requests"
          value={complaintStats.pending}
          helper="Not completed"
          colorClass="bg-sky-50 text-sky-700"
        />
        <ComplaintSummaryCard
          icon={CheckCircle2}
          label="Completed Maintenance Requests"
          value={complaintStats.completed}
          helper="Status is COMPLETED"
          colorClass="bg-emerald-50 text-emerald-700"
        />
      </section>

      {/* Page tabs choose which table is visible */}
      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <button
            type="button"
            onClick={() => setActiveTab('all')}
            className={`rounded-xl px-5 py-3 text-sm font-bold transition ${
              activeTab === 'all'
                ? 'bg-violet-700 text-white shadow-lg shadow-violet-700/20'
                : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
            }`}
          >
            All Maintenance Requests
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('unsolved')}
            className={`rounded-xl px-5 py-3 text-sm font-bold transition ${
              activeTab === 'unsolved'
                ? 'bg-violet-700 text-white shadow-lg shadow-violet-700/20'
                : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
            }`}
          >
            Unsolved Maintenance Requests
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('solved')}
            className={`rounded-xl px-5 py-3 text-sm font-bold transition ${
              activeTab === 'solved'
                ? 'bg-violet-700 text-white shadow-lg shadow-violet-700/20'
                : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
            }`}
          >
            Solved Maintenance Requests
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('approval')}
            className={`rounded-xl px-5 py-3 text-sm font-bold transition ${
              activeTab === 'approval'
                ? 'bg-violet-700 text-white shadow-lg shadow-violet-700/20'
                : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
            }`}
          >
            Manager Approval
          </button>
        </div>
      </section>

      {/* Manager approval table */}
      {activeTab === 'approval' && (
      <section className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-5">
          <h2 className="text-2xl font-bold text-slate-950">Manager Approval</h2>
          <p className="mt-1 text-sm font-semibold text-slate-500">
            Approve cases from MANAGER_APPROVAL(escalate). Approve sets decision_1 to Yes
            and checks to PENDING.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-[1100px] w-full text-left">
            <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-4">Request ID</th>
                <th className="px-5 py-4">Tenant</th>
                <th className="px-5 py-4">Unit</th>
                <th className="px-5 py-4">Property</th>
                <th className="px-5 py-4">Category</th>
                <th className="px-5 py-4">Urgency</th>
                <th className="px-5 py-4">Reason</th>
                <th className="px-5 py-4">Decision</th>
                <th className="px-5 py-4">Checks</th>
                <th className="px-5 py-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm font-semibold text-slate-600">
              {isLoading ? (
                <tr>
                  <td colSpan="10" className="px-5 py-8 text-center text-slate-500">
                    Loading approval requests...
                  </td>
                </tr>
              ) : approvals.length === 0 ? (
                <tr>
                  <td colSpan="10" className="px-5 py-8 text-center text-slate-500">
                    No manager approval requests found.
                  </td>
                </tr>
              ) : (
                approvals.map((approval) => {
                  // Find tenant profile so flat number is visible even if approval table lacks it
                  const tenant = tenantsById[approval.tenantId]

                  // Use tenant profile property values as fallbacks
                  const flatNumber = tenant?.flat_number || '-'
                  const buildingId = approval.buildingId || tenant?.building_id || '-'

                  // Return one approval row
                  return (
                    <tr key={`${approval.requestId}-${approval.timestamp}`}>
                      <td className="px-5 py-4 font-bold text-slate-950">
                        {approval.requestId || '-'}
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-bold text-slate-900">
                          {approval.tenantName || tenant?.full_name || 'Tenant'}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {approval.tenantEmail || tenant?.email || '-'}
                        </p>
                      </td>
                      <td className="px-5 py-4">{flatNumber}</td>
                      <td className="px-5 py-4">{buildingId}</td>
                      <td className="px-5 py-4">{approval.category || '-'}</td>
                      <td className="px-5 py-4">{approval.urgency || '-'}</td>
                      <td className="max-w-xs px-5 py-4">
                        <p className="line-clamp-2">{approval.reasonOfEscalate || '-'}</p>
                      </td>
                      <td className="px-5 py-4">{approval.decision || '-'}</td>
                      <td className="px-5 py-4">
                        <ComplaintStatusBadge status={approval.checks || 'Pending'} />
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => handleApprovalAction(approval.requestId, true)}
                            disabled={actionRequestId === approval.requestId}
                            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            <ThumbsUp size={14} />
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => handleApprovalAction(approval.requestId, false)}
                            disabled={actionRequestId === approval.requestId}
                            className="inline-flex items-center gap-2 rounded-xl bg-red-50 px-3 py-2 text-xs font-bold text-red-700 ring-1 ring-red-100 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            <ThumbsDown size={14} />
                            Disapprove
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
      )}

      {/* Complaint status table */}
      {activeTab !== 'approval' && (
      <section className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-5">
          <h2 className="text-2xl font-bold text-slate-950">{complaintTableTitle}</h2>
          <p className="mt-1 text-sm font-semibold text-slate-500">
            Maintenance Request status rows loaded from Final_decision.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-[900px] w-full text-left">
            <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-4">Request ID</th>
                <th className="px-5 py-4">Tenant</th>
                <th className="px-5 py-4">Unit</th>
                <th className="px-5 py-4">Property</th>
                <th className="px-5 py-4">Category</th>
                <th className="px-5 py-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm font-semibold text-slate-600">
              {isLoading ? (
                <tr>
                  <td colSpan="6" className="px-5 py-8 text-center text-slate-500">
                    Loading maintenance requests...
                  </td>
                </tr>
              ) : visibleComplaints.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-5 py-8 text-center text-slate-500">
                    {complaintEmptyMessage}
                  </td>
                </tr>
              ) : (
                visibleComplaints.map((complaint) => {
                  // Use tenant profile as fallback when Final_decision is missing flat details
                  const tenant = tenantsById[complaint.tenantId]

                  // Return one complaint row
                  return (
                    <tr key={`${complaint.requestId}-${complaint.timestamp}`}>
                      <td className="px-5 py-4 font-bold text-slate-950">
                        {complaint.requestId || '-'}
                      </td>
                      <td className="px-5 py-4">
                        {complaint.tenantName || tenant?.full_name || 'Tenant'}
                      </td>
                      <td className="px-5 py-4">
                        {complaint.flatNumber || tenant?.flat_number || '-'}
                      </td>
                      <td className="px-5 py-4">
                        {complaint.buildingId || tenant?.building_id || '-'}
                      </td>
                      <td className="px-5 py-4">{complaint.category || '-'}</td>
                      <td className="px-5 py-4">
                        <ComplaintStatusBadge status={complaint.status || 'Pending'} />
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
      )}
    </PortalLayout>
  )
}

// Export ManagerComplaints so AppRoutes can render it
export default ManagerComplaints
