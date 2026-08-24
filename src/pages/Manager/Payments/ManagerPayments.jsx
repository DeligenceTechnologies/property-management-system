// Import React hooks for page data and form state
import { useEffect, useMemo, useState } from 'react'

// Import Navigate for auth redirects
import { Navigate } from 'react-router-dom'

// Import Redux selector to read the logged-in manager
import { useSelector } from 'react-redux'

// Import icons for actions
import { RotateCcw, Save, XCircle } from 'lucide-react'

// Import shared manager layout
import PortalLayout from '../../../components/layout/PortalLayout'

// Import reusable polling hook for background refresh
import usePolling from '../../../hooks/usePolling'

// Import tenant and payment service functions
import { getTenantProfiles } from '../../../services/documentService'
import {
  createPaymentDue,
  formatCurrency,
  formatPaymentDate,
  getManagerPaymentDues,
  getManagerPayments,
  getPaymentDueDisplayStatus,
  updatePaymentDueStatus,
} from '../../../services/paymentService'

// Payment categories match the database check constraint
const PAYMENT_CATEGORIES = [
  'Rent',
  'Water',
  'Electricity',
  'Maintenance',
  'Parking',
  'Amenity',
  'Late Fee',
  'Other',
]

// Small badge component for due and payment statuses
function StatusBadge({ status }) {
  // Pick readable colors for each status
  const statusClassMap = {
    pending: 'bg-amber-50 text-amber-700',
    overdue: 'bg-red-50 text-red-700',
    paid: 'bg-emerald-50 text-emerald-700',
    cancelled: 'bg-slate-100 text-slate-600',
    checkout_created: 'bg-violet-50 text-violet-700',
    failed: 'bg-red-50 text-red-700',
  }

  // Return one rounded badge
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-bold capitalize ${
        statusClassMap[status] || 'bg-slate-100 text-slate-600'
      }`}
    >
      {status.replaceAll('_', ' ')}
    </span>
  )
}

// ManagerPayments page starts here
function ManagerPayments() {
  // Read manager auth state from Redux
  const {
    profile: currentProfile,
    loading: authLoading,
    sessionChecked,
    isAuthenticated,
  } = useSelector((state) => state.auth)

  // State for tenants, dues, and payment history
  const [tenants, setTenants] = useState([])
  const [paymentDues, setPaymentDues] = useState([])
  const [payments, setPayments] = useState([])

  // State for loading and messages
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  // State for manager filters
  const [filters, setFilters] = useState({
    tenantId: '',
    category: 'all',
    status: 'all',
  })

  // State for the create due form
  const [formValues, setFormValues] = useState({
    tenantId: '',
    category: 'Rent',
    amount: '',
    dueDate: '',
    billingMonth: '',
    description: '',
  })

  // Load manager payment page data
  const loadPaymentData = async (activeFilters = filters) => {
    // Clear old errors before fetching fresh rows
    setErrorMessage('')

    // Load tenant dropdown, dues, and payment history together
    const [tenantResult, dueResult, paymentResult] = await Promise.all([
      getTenantProfiles(),
      getManagerPaymentDues(activeFilters),
      getManagerPayments(),
    ])

    // Show the first Supabase error
    if (tenantResult.error || dueResult.error || paymentResult.error) {
      setErrorMessage(
        tenantResult.error?.message ||
          dueResult.error?.message ||
          paymentResult.error?.message ||
          'Failed to load payment data.',
      )
    }

    // Save rows into local React state
    setTenants(tenantResult.tenants || [])
    setPaymentDues(dueResult.paymentDues || [])
    setPayments(paymentResult.payments || [])
    setIsLoading(false)
  }

  // useEffect loads data after manager auth is ready
  useEffect(() => {
    // Wait for Redux to finish checking Supabase session
    if (authLoading || !sessionChecked || !currentProfile || currentProfile.role !== 'manager') {
      return
    }

    // Load page data for managers
    const setupPage = async () => {
      setIsLoading(true)
      await loadPaymentData(filters)
    }

    // Call setup function
    setupPage()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, currentProfile, sessionChecked])

  // Refresh manager payment data every 12 seconds without refreshing the browser
  usePolling(() => loadPaymentData(filters), {
    enabled: sessionChecked && isAuthenticated && currentProfile?.role === 'manager',
  })

  // Calculate total unpaid amount from loaded due rows
  const totalUnpaidAmount = useMemo(
    () =>
      paymentDues
        .filter((due) => {
          const status = getPaymentDueDisplayStatus(due)
          return status === 'pending' || status === 'overdue'
        })
        .reduce((total, due) => total + Number(due.amount || 0), 0),
    [paymentDues],
  )

  // Calculate paid count for summary
  const paidDuesCount = useMemo(
    () => paymentDues.filter((due) => due.status === 'paid').length,
    [paymentDues],
  )

  // Function updates one create-form field
  const handleFormChange = (fieldName, value) => {
    // Controlled form state stores every input value
    setFormValues({
      ...formValues,
      [fieldName]: value,
    })
  }

  // Function updates filters and reloads dues
  const handleFilterChange = async (fieldName, value) => {
    // Build next filter object
    const nextFilters = {
      ...filters,
      [fieldName]: value,
    }

    // Save filters and reload due table
    setFilters(nextFilters)
    setIsLoading(true)
    await loadPaymentData(nextFilters)
  }

  // Function creates one new payment due for a tenant
  const handleCreateDue = async (event) => {
    event.preventDefault()

    // Reset messages before validation
    setErrorMessage('')
    setSuccessMessage('')

    // Validate required fields in beginner-friendly code
    if (!formValues.tenantId || !formValues.category || !formValues.amount || !formValues.dueDate) {
      setErrorMessage('Tenant, category, amount, and due date are required.')
      return
    }

    // Validate positive amount before sending to Supabase
    if (Number(formValues.amount) <= 0) {
      setErrorMessage('Amount must be greater than 0.')
      return
    }

    // Save loading state
    setIsSaving(true)

    // Create due through payment service
    const { error } = await createPaymentDue({
      formValues,
      managerId: currentProfile.id,
    })

    // Show insert error
    if (error) {
      setErrorMessage(error.message)
      setIsSaving(false)
      return
    }

    // Reset form after success
    setFormValues({
      tenantId: '',
      category: 'Rent',
      amount: '',
      dueDate: '',
      billingMonth: '',
      description: '',
    })

    // Refresh rows and show success
    await loadPaymentData(filters)
    setSuccessMessage('Payment due created successfully.')
    setIsSaving(false)
  }

  // Function changes unpaid due status
  const handleDueStatusChange = async (paymentDueId, status) => {
    // Reset messages and send update
    setErrorMessage('')
    setSuccessMessage('')

    const { error } = await updatePaymentDueStatus({
      paymentDueId,
      status,
    })

    // Show update error
    if (error) {
      setErrorMessage(error.message)
      return
    }

    // Refresh rows after status change
    await loadPaymentData(filters)
    setSuccessMessage(status === 'cancelled' ? 'Payment due cancelled.' : 'Payment due restored.')
  }

  // Show loading while auth is being checked
  if (authLoading || !sessionChecked) {
    return (
      <PortalLayout role="manager" title="Payments" userName={currentProfile?.full_name}>
        <p className="text-lg font-bold text-slate-900">Loading payments...</p>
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

  // Return manager payments page UI
  return (
    <PortalLayout
      role="manager"
      title="Payments"
      subtitle="Create tenant dues and review Stripe payment history."
      userName={currentProfile.full_name}
    >
      {/* Page header */}
      <section className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-violet-700">
            Manager Payments
          </p>
          <h1 className="mt-2 text-3xl font-bold text-slate-950">Rent & Payments</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            Create payment dues for tenants and check payment status after Stripe checkout.
          </p>
        </div>
      </section>

      {/* Messages */}
      {errorMessage && (
        <p className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">
          {errorMessage}
        </p>
      )}

      {successMessage && (
        <p className="mt-5 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">
          {successMessage}
        </p>
      )}

      {/* Summary cards */}
      <section className="mt-6 grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Visible Dues</p>
          <p className="mt-2 text-2xl font-bold text-slate-950">{paymentDues.length}</p>
          <p className="mt-2 text-xs font-semibold text-slate-500">Filtered manager view</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Unpaid Amount</p>
          <p className="mt-2 text-2xl font-bold text-slate-950">
            {formatCurrency(totalUnpaidAmount)}
          </p>
          <p className="mt-2 text-xs font-semibold text-slate-500">Pending and overdue only</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Paid Dues</p>
          <p className="mt-2 text-2xl font-bold text-slate-950">{paidDuesCount}</p>
          <p className="mt-2 text-xs font-semibold text-slate-500">Updated by Stripe webhook</p>
        </div>
      </section>

      {/* Create due form */}
      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-xl font-bold text-slate-950">Create Payment Due</h2>
        <p className="mt-1 text-sm text-slate-500">
          The tenant will see this due on their Rent & Payments page.
        </p>

        <form onSubmit={handleCreateDue} className="mt-5 grid gap-4 lg:grid-cols-3">
          {/* Tenant select */}
          <label>
            <span className="text-sm font-semibold text-slate-700">Tenant *</span>
            <select
              value={formValues.tenantId}
              onChange={(event) => handleFormChange('tenantId', event.target.value)}
              className="mt-2 h-12 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-violet-500"
            >
              <option value="">Select tenant</option>
              {tenants.map((tenant) => (
                <option key={tenant.id} value={tenant.id}>
                  {tenant.full_name} - Building {tenant.building_id || '-'} / Flat{' '}
                  {tenant.flat_number || '-'}
                </option>
              ))}
            </select>
          </label>

          {/* Category select */}
          <label>
            <span className="text-sm font-semibold text-slate-700">Category *</span>
            <select
              value={formValues.category}
              onChange={(event) => handleFormChange('category', event.target.value)}
              className="mt-2 h-12 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-violet-500"
            >
              {PAYMENT_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </label>

          {/* Amount input */}
          <label>
            <span className="text-sm font-semibold text-slate-700">Amount *</span>
            <input
              type="number"
              min="0"
              step="0.01"
              value={formValues.amount}
              onChange={(event) => handleFormChange('amount', event.target.value)}
              placeholder="1500.00"
              className="mt-2 h-12 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-violet-500"
            />
          </label>

          {/* Due date input */}
          <label>
            <span className="text-sm font-semibold text-slate-700">Due Date *</span>
            <input
              type="date"
              value={formValues.dueDate}
              onChange={(event) => handleFormChange('dueDate', event.target.value)}
              className="mt-2 h-12 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-violet-500"
            />
          </label>

          {/* Billing month input */}
          <label>
            <span className="text-sm font-semibold text-slate-700">Billing Month</span>
            <input
              type="date"
              value={formValues.billingMonth}
              onChange={(event) => handleFormChange('billingMonth', event.target.value)}
              className="mt-2 h-12 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-violet-500"
            />
          </label>

          {/* Description input */}
          <label>
            <span className="text-sm font-semibold text-slate-700">Description</span>
            <input
              type="text"
              value={formValues.description}
              onChange={(event) => handleFormChange('description', event.target.value)}
              placeholder="Monthly rent, parking charge, etc."
              className="mt-2 h-12 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-violet-500"
            />
          </label>

          {/* Submit button */}
          <div className="lg:col-span-3">
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-violet-700 px-5 text-sm font-bold text-white shadow-lg shadow-violet-700/20 hover:bg-violet-800 disabled:cursor-not-allowed disabled:bg-violet-300"
            >
              <Save size={18} />
              {isSaving ? 'Saving...' : 'Create Due'}
            </button>
          </div>
        </form>
      </section>

      {/* Filters */}
      <section className="mt-6 grid gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-3">
        <label>
          <span className="text-sm font-semibold text-slate-700">Tenant</span>
          <select
            value={filters.tenantId}
            onChange={(event) => handleFilterChange('tenantId', event.target.value)}
            className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-violet-500"
          >
            <option value="">All tenants</option>
            {tenants.map((tenant) => (
              <option key={tenant.id} value={tenant.id}>
                {tenant.full_name}
              </option>
            ))}
          </select>
        </label>

        <label>
          <span className="text-sm font-semibold text-slate-700">Category</span>
          <select
            value={filters.category}
            onChange={(event) => handleFilterChange('category', event.target.value)}
            className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-violet-500"
          >
            <option value="all">All categories</option>
            {PAYMENT_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </label>

        <label>
          <span className="text-sm font-semibold text-slate-700">Status</span>
          <select
            value={filters.status}
            onChange={(event) => handleFilterChange('status', event.target.value)}
            className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-violet-500"
          >
            <option value="all">All statuses</option>
            <option value="pending">Pending</option>
            <option value="paid">Paid</option>
            <option value="overdue">Overdue</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </label>
      </section>

      {/* Payment dues table */}
      <section className="mt-6 rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-5">
          <h2 className="text-xl font-bold text-slate-950">Payment Dues</h2>
          <p className="mt-1 text-sm text-slate-500">
            Managers can cancel unpaid dues. Paid status is controlled by Stripe webhook.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-[980px] w-full text-left">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-4">Tenant</th>
                <th className="px-5 py-4">Category</th>
                <th className="px-5 py-4">Amount</th>
                <th className="px-5 py-4">Due Date</th>
                <th className="px-5 py-4">Billing Month</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {!isLoading && paymentDues.length === 0 && (
                <tr>
                  <td
                    colSpan="7"
                    className="px-5 py-8 text-center text-sm font-semibold text-slate-500"
                  >
                    No payment dues found.
                  </td>
                </tr>
              )}

              {paymentDues.map((due) => {
                // Derive overdue for display without changing database every day
                const displayStatus = getPaymentDueDisplayStatus(due)
                const tenantName = due.tenant?.full_name || 'Tenant'

                // Return one due row
                return (
                  <tr key={due.id}>
                    <td className="px-5 py-4">
                      <p className="text-sm font-bold text-slate-900">{tenantName}</p>
                      <p className="mt-1 text-xs font-semibold text-slate-500">
                        Building {due.tenant?.building_id || '-'} / Flat{' '}
                        {due.tenant?.flat_number || '-'}
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <p className="text-sm font-bold text-slate-900">{due.category}</p>
                      <p className="mt-1 max-w-64 truncate text-xs font-semibold text-slate-500">
                        {due.description || '-'}
                      </p>
                    </td>
                    <td className="px-5 py-4 text-sm font-bold text-slate-900">
                      {formatCurrency(due.amount)}
                    </td>
                    <td className="px-5 py-4 text-sm text-slate-600">
                      {formatPaymentDate(due.due_date)}
                    </td>
                    <td className="px-5 py-4 text-sm text-slate-600">
                      {formatPaymentDate(due.billing_month)}
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge status={displayStatus} />
                    </td>
                    <td className="px-5 py-4">
                      {due.status === 'cancelled' && (
                        <button
                          type="button"
                          onClick={() => handleDueStatusChange(due.id, 'pending')}
                          className="inline-flex h-9 items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 text-xs font-bold text-slate-700 hover:bg-slate-50"
                        >
                          <RotateCcw size={15} />
                          Restore
                        </button>
                      )}

                      {due.status !== 'paid' && due.status !== 'cancelled' && (
                        <button
                          type="button"
                          onClick={() => handleDueStatusChange(due.id, 'cancelled')}
                          className="inline-flex h-9 items-center justify-center gap-2 rounded-xl border border-red-100 px-3 text-xs font-bold text-red-600 hover:bg-red-50"
                        >
                          <XCircle size={15} />
                          Cancel
                        </button>
                      )}

                      {due.status === 'paid' && (
                        <span className="text-xs font-bold text-slate-400">
                          Locked
                        </span>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Payment history table */}
      <section className="mt-6 rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-5">
          <h2 className="text-xl font-bold text-slate-950">Payment History</h2>
          <p className="mt-1 text-sm text-slate-500">
            Checkout attempts and completed Stripe payments.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-[760px] w-full text-left">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-4">Tenant</th>
                <th className="px-5 py-4">Category</th>
                <th className="px-5 py-4">Amount</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4">Paid At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payments.length === 0 && (
                <tr>
                  <td
                    colSpan="5"
                    className="px-5 py-8 text-center text-sm font-semibold text-slate-500"
                  >
                    No payment history found.
                  </td>
                </tr>
              )}

              {payments.map((payment) => (
                <tr key={payment.id}>
                  <td className="px-5 py-4">
                    <p className="text-sm font-bold text-slate-900">
                      {payment.tenant?.full_name || 'Tenant'}
                    </p>
                    <p className="mt-1 text-xs font-semibold text-slate-500">
                      Building {payment.tenant?.building_id || '-'} / Flat{' '}
                      {payment.tenant?.flat_number || '-'}
                    </p>
                  </td>
                  <td className="px-5 py-4 text-sm font-bold text-slate-900">
                    {payment.category}
                  </td>
                  <td className="px-5 py-4 text-sm text-slate-600">
                    {formatCurrency(payment.amount)}
                  </td>
                  <td className="px-5 py-4">
                    <StatusBadge status={payment.status} />
                  </td>
                  <td className="px-5 py-4 text-sm text-slate-600">
                    {formatPaymentDate(payment.paid_at)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </PortalLayout>
  )
}

// Export page for React Router
export default ManagerPayments
