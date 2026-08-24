// Import React hooks for loading the selected tenant's payment data
import { useEffect, useMemo, useState } from 'react'

// Import Link so manager can open the full payments page
import { Link } from 'react-router-dom'

// Import payment icons
import { ArrowRight, CreditCard, Plus, ReceiptText, Save, X } from 'lucide-react'

// Import reusable polling hook for background refresh
import usePolling from '../../hooks/usePolling'

// Import payment service helpers
import {
  formatCurrency,
  formatPaymentDate,
  createPaymentDue,
  getPaymentDueDisplayStatus,
  getPaymentsForSelectedTenant,
} from '../../services/paymentService'

// Payment categories match the database allowed values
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

// Empty form used when manager creates a new due for this tenant
const EMPTY_DUE_FORM = {
  category: 'Rent',
  amount: '',
  dueDate: '',
  billingMonth: '',
  description: '',
}

// Small status badge for payment rows
function PaymentStatusBadge({ status }) {
  // Color map keeps badge styling readable
  const statusClassMap = {
    pending: 'bg-amber-50 text-amber-700',
    overdue: 'bg-red-50 text-red-700',
    paid: 'bg-emerald-50 text-emerald-700',
    cancelled: 'bg-slate-100 text-slate-600',
    checkout_created: 'bg-violet-50 text-violet-700',
    failed: 'bg-red-50 text-red-700',
  }

  // Return one small status pill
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

// TenantPaymentsSection shows payment info on the manager selected tenant profile page
function TenantPaymentsSection({ tenant, currentProfile }) {
  // State for selected tenant payment dues
  const [paymentDues, setPaymentDues] = useState([])

  // State for selected tenant payment history
  const [payments, setPayments] = useState([])

  // State for loading and error messages
  const [isLoading, setIsLoading] = useState(true)
  const [isSavingDue, setIsSavingDue] = useState(false)
  const [isAddDueFormOpen, setIsAddDueFormOpen] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  // State for the selected tenant add-due form
  const [dueFormValues, setDueFormValues] = useState(EMPTY_DUE_FORM)

  // Load selected tenant payment data
  const loadPayments = async (showLoading = false) => {
    if (showLoading) {
      setIsLoading(true)
    }

    setErrorMessage('')

    // Ask the payment service for selected tenant payment data
    const { paymentDues: dueRows, payments: paymentRows, error } =
      await getPaymentsForSelectedTenant(tenant.id)

    // Show Supabase error if payment tables or policies are not ready
    if (error) {
      setErrorMessage(error.message)
      setIsLoading(false)
      return
    }

    // Save rows locally
    setPaymentDues(dueRows)
    setPayments(paymentRows)
    setIsLoading(false)
  }

  // Load payment data when selected tenant changes
  useEffect(() => {
    // Schedule async loading after this render finishes
    Promise.resolve().then(() => {
      loadPayments(true)
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tenant.id])

  // Refresh selected tenant payments every 12 seconds without browser reload
  usePolling(() => loadPayments(false), {
    enabled: Boolean(tenant?.id),
  })

  // Calculate unpaid amount for this selected tenant
  const unpaidAmount = useMemo(
    () =>
      paymentDues
        .filter((due) => {
          const status = getPaymentDueDisplayStatus(due)
          return status === 'pending' || status === 'overdue'
        })
        .reduce((total, due) => total + Number(due.amount || 0), 0),
    [paymentDues],
  )

  // Keep the section compact by showing latest rows only
  const latestDues = paymentDues.slice(0, 3)
  const latestPayments = payments.slice(0, 3)

  // Function updates one add-due form field
  const handleDueFormChange = (fieldName, value) => {
    // Controlled form state keeps React as the source of truth
    setDueFormValues({
      ...dueFormValues,
      [fieldName]: value,
    })
  }

  // Function creates a new due for this selected tenant
  const handleCreateDue = async (event) => {
    event.preventDefault()

    // Clear old messages before validating
    setErrorMessage('')
    setSuccessMessage('')

    // Validate required fields before calling Supabase
    if (!dueFormValues.category || !dueFormValues.amount || !dueFormValues.dueDate) {
      setErrorMessage('Category, amount, and due date are required.')
      return
    }

    // Amount must be positive
    if (Number(dueFormValues.amount) <= 0) {
      setErrorMessage('Amount must be greater than 0.')
      return
    }

    // Stop if manager profile is missing
    if (!currentProfile?.id) {
      setErrorMessage('Manager profile was not found.')
      return
    }

    // Save loading state
    setIsSavingDue(true)

    // Create due for this exact tenant
    const { error } = await createPaymentDue({
      formValues: {
        ...dueFormValues,
        tenantId: tenant.id,
      },
      managerId: currentProfile.id,
    })

    // Show Supabase error
    if (error) {
      setErrorMessage(error.message)
      setIsSavingDue(false)
      return
    }

    // Reset form and refresh the payment card
    setDueFormValues(EMPTY_DUE_FORM)
    setIsAddDueFormOpen(false)
    setSuccessMessage('Payment due added for this tenant.')
    await loadPayments()
    setIsSavingDue(false)
  }

  // Return payments card
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      {/* Section header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-950">Payments</h2>
          <p className="mt-2 text-sm text-slate-500">
            Review dues and Stripe payment history for this tenant.
          </p>
        </div>

        {/* Section actions */}
        <div className="flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={() => {
              setErrorMessage('')
              setSuccessMessage('')
              setIsAddDueFormOpen((currentValue) => !currentValue)
            }}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-violet-700 px-4 text-sm font-bold text-white shadow-lg shadow-violet-700/20 hover:bg-violet-800"
          >
            {isAddDueFormOpen ? <X size={16} /> : <Plus size={16} />}
            {isAddDueFormOpen ? 'Close Form' : 'Add Due'}
          </button>

          {/* Link to full manager payments page */}
          <Link
            to="/manager/payments"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-violet-100 px-4 text-sm font-bold text-violet-700 hover:bg-violet-50"
          >
            Open Payments
            <ArrowRight size={16} />
          </Link>
        </div>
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

      {/* Loading message */}
      {isLoading && (
        <p className="mt-5 rounded-xl bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-500">
          Loading payments...
        </p>
      )}

      {/* Add due form */}
      {isAddDueFormOpen && (
        <form
          onSubmit={handleCreateDue}
          className="mt-5 grid gap-4 rounded-2xl border border-violet-100 bg-violet-50/40 p-4 lg:grid-cols-3"
        >
          {/* Category select */}
          <label>
            <span className="text-sm font-semibold text-slate-700">Category *</span>
            <select
              value={dueFormValues.category}
              onChange={(event) => handleDueFormChange('category', event.target.value)}
              className="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-violet-500"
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
              value={dueFormValues.amount}
              onChange={(event) => handleDueFormChange('amount', event.target.value)}
              placeholder="1500.00"
              className="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-violet-500"
            />
          </label>

          {/* Due date input */}
          <label>
            <span className="text-sm font-semibold text-slate-700">Due Date *</span>
            <input
              type="date"
              value={dueFormValues.dueDate}
              onChange={(event) => handleDueFormChange('dueDate', event.target.value)}
              className="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-violet-500"
            />
          </label>

          {/* Billing month input */}
          <label>
            <span className="text-sm font-semibold text-slate-700">Billing Month</span>
            <input
              type="date"
              value={dueFormValues.billingMonth}
              onChange={(event) => handleDueFormChange('billingMonth', event.target.value)}
              className="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-violet-500"
            />
          </label>

          {/* Description input */}
          <label className="lg:col-span-2">
            <span className="text-sm font-semibold text-slate-700">Description</span>
            <input
              type="text"
              value={dueFormValues.description}
              onChange={(event) => handleDueFormChange('description', event.target.value)}
              placeholder="Monthly rent, parking charge, etc."
              className="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-violet-500"
            />
          </label>

          {/* Submit button */}
          <div className="lg:col-span-3">
            <button
              type="submit"
              disabled={isSavingDue}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-violet-700 px-4 text-sm font-bold text-white shadow-lg shadow-violet-700/20 hover:bg-violet-800 disabled:cursor-not-allowed disabled:bg-violet-300"
            >
              <Save size={16} />
              {isSavingDue ? 'Saving...' : 'Create Due'}
            </button>
          </div>
        </form>
      )}

      {/* Summary cards */}
      <div className="mt-5 grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
              <CreditCard size={22} />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                Unpaid Amount
              </p>
              <p className="mt-1 text-xl font-bold text-slate-950">
                {formatCurrency(unpaidAmount)}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
            Total Dues
          </p>
          <p className="mt-2 text-xl font-bold text-slate-950">{paymentDues.length}</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
            Paid Payments
          </p>
          <p className="mt-2 text-xl font-bold text-slate-950">
            {payments.filter((payment) => payment.status === 'paid').length}
          </p>
        </div>
      </div>

      {/* Compact dues and history columns */}
      <div className="mt-5 grid gap-4 xl:grid-cols-2">
        {/* Latest dues */}
        <div className="rounded-2xl border border-slate-200">
          <div className="border-b border-slate-100 px-4 py-3">
            <h3 className="font-bold text-slate-950">Latest Dues</h3>
          </div>
          <div className="divide-y divide-slate-100">
            {!isLoading && latestDues.length === 0 && (
              <p className="px-4 py-5 text-sm font-semibold text-slate-500">
                No dues created for this tenant.
              </p>
            )}

            {latestDues.map((due) => {
              // Calculate live status for each due
              const displayStatus = getPaymentDueDisplayStatus(due)

              // Return one compact due row
              return (
                <div
                  key={due.id}
                  className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="text-sm font-bold text-slate-950">{due.category}</p>
                    <p className="mt-1 text-xs font-semibold text-slate-500">
                      Due {formatPaymentDate(due.due_date)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <p className="text-sm font-bold text-slate-900">
                      {formatCurrency(due.amount)}
                    </p>
                    <PaymentStatusBadge status={displayStatus} />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Latest payment history */}
        <div className="rounded-2xl border border-slate-200">
          <div className="border-b border-slate-100 px-4 py-3">
            <h3 className="font-bold text-slate-950">Latest Payment History</h3>
          </div>
          <div className="divide-y divide-slate-100">
            {!isLoading && latestPayments.length === 0 && (
              <p className="px-4 py-5 text-sm font-semibold text-slate-500">
                No payment history for this tenant.
              </p>
            )}

            {latestPayments.map((payment) => (
              <div
                key={payment.id}
                className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                    <ReceiptText size={20} />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-950">{payment.category}</p>
                    <p className="mt-1 text-xs font-semibold text-slate-500">
                      {formatPaymentDate(payment.created_at)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <p className="text-sm font-bold text-slate-900">
                    {formatCurrency(payment.amount)}
                  </p>
                  <PaymentStatusBadge status={payment.status} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

// Export section for manager selected tenant page
export default TenantPaymentsSection
