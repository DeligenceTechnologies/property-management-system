// Import React hooks for loading payment data
import { useEffect, useMemo, useState } from 'react'

// Import navigation helpers for redirects
import { Link, Navigate } from 'react-router-dom'

// Import Redux selector to read the logged-in tenant profile
import { useSelector } from 'react-redux'

// Import icons for payment cards and buttons
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  ReceiptText,
  WalletCards,
} from 'lucide-react'

// Import the shared tenant portal layout
import PortalLayout from '../../../components/layout/PortalLayout'

// Import reusable polling hook for background refresh
import usePolling from '../../../hooks/usePolling'

// Import payment service functions
import {
  createPaymentCheckoutSession,
  formatCurrency,
  formatPaymentDate,
  getPaymentDueDisplayStatus,
  getTenantPaymentDues,
  getTenantPayments,
} from '../../../services/paymentService'

// Small status badge for payment due and payment history rows
function PaymentStatusBadge({ status }) {
  // Pick simple colors based on status
  const statusClasses = {
    pending: 'bg-amber-50 text-amber-700',
    overdue: 'bg-red-50 text-red-700',
    paid: 'bg-emerald-50 text-emerald-700',
    cancelled: 'bg-slate-100 text-slate-600',
    checkout_created: 'bg-violet-50 text-violet-700',
    failed: 'bg-red-50 text-red-700',
  }

  // Return one rounded status label
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-bold capitalize ${
        statusClasses[status] || 'bg-slate-100 text-slate-600'
      }`}
    >
      {status.replaceAll('_', ' ')}
    </span>
  )
}

// TenantPayments page starts here
function TenantPayments() {
  // Read auth/profile state from Redux
  const { profile, loading, sessionChecked, isAuthenticated } = useSelector(
    (state) => state.auth,
  )

  // State for payment dues and history rows
  const [paymentDues, setPaymentDues] = useState([])
  const [payments, setPayments] = useState([])
  const [selectedCategory, setSelectedCategory] = useState('all')

  // State for loading and action feedback
  const [isLoading, setIsLoading] = useState(true)
  const [payingDueId, setPayingDueId] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  // Load tenant payment dues and payment history from Supabase
  const loadPaymentsPage = async (showLoading = false) => {
    // Stop if tenant profile is not ready
    if (!profile || profile.role !== 'tenant') {
      return
    }

    // Clear old loading errors before fetching fresh rows
    setErrorMessage('')

    // Only show the loading message on the first page load
    if (showLoading) {
      setIsLoading(true)
    }

    // Load dues and history together
    const [duesResult, paymentsResult] = await Promise.all([
      getTenantPaymentDues(),
      getTenantPayments(),
    ])

    // Show the first available error
    if (duesResult.error || paymentsResult.error) {
      setErrorMessage(
        duesResult.error?.message ||
          paymentsResult.error?.message ||
          'Failed to load payment data.',
      )
    }

    // Save rows to local state
    setPaymentDues(duesResult.paymentDues || [])
    setPayments(paymentsResult.payments || [])
    setIsLoading(false)
  }

  // Load dues and payments after tenant auth is ready
  useEffect(() => {
    // Wait until Redux has checked the Supabase session
    if (loading || !sessionChecked || !profile || profile.role !== 'tenant') {
      return
    }

    // Call the loader
    loadPaymentsPage(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, profile, sessionChecked])

  // Refresh tenant payment data every 12 seconds without refreshing the browser
  usePolling(() => loadPaymentsPage(false), {
    enabled: sessionChecked && isAuthenticated && profile?.role === 'tenant',
  })

  // Build one clean category list from both dues and payment history.
  const paymentCategories = useMemo(() => {
    const categoriesByValue = new Map()
    const allPaymentRows = [...paymentDues, ...payments]

    allPaymentRows.forEach((payment) => {
      const label = payment.category?.trim()
      if (!label) return

      const value = label.toLocaleLowerCase()
      if (!categoriesByValue.has(value)) {
        categoriesByValue.set(value, label)
      }
    })

    return Array.from(categoriesByValue, ([value, label]) => ({ value, label })).sort(
      (first, second) => first.label.localeCompare(second.label),
    )
  }, [paymentDues, payments])

  // Apply the selected category to dues and payment history.
  const filteredPaymentDues = useMemo(() => {
    if (selectedCategory === 'all') return paymentDues

    return paymentDues.filter(
      (due) => due.category?.trim().toLocaleLowerCase() === selectedCategory,
    )
  }, [paymentDues, selectedCategory])

  const filteredPayments = useMemo(() => {
    if (selectedCategory === 'all') return payments

    return payments.filter(
      (payment) => payment.category?.trim().toLocaleLowerCase() === selectedCategory,
    )
  }, [payments, selectedCategory])

  // Calculate the visible unpaid dues
  const unpaidDues = useMemo(
    () =>
      filteredPaymentDues.filter(
        (due) => due.status !== 'paid' && due.status !== 'cancelled',
      ),
    [filteredPaymentDues],
  )

  // Calculate total amount still due
  const totalPendingAmount = useMemo(
    () =>
      unpaidDues.reduce((total, due) => {
        return total + Number(due.amount || 0)
      }, 0),
    [unpaidDues],
  )

  // Find the next due by date
  const nextDue = unpaidDues[0] || null

  // Start Stripe Checkout for one payment due
  const handlePayNow = async (paymentDue) => {
    // Clear old errors before starting the request
    setErrorMessage('')
    setPayingDueId(paymentDue.id)

    // Ask the Edge Function to create a Stripe Checkout URL
    const { checkoutSession, error } = await createPaymentCheckoutSession(paymentDue.id)

    // Stop and show error if the Edge Function fails
    if (error || !checkoutSession?.checkoutUrl) {
      setErrorMessage(error?.message || checkoutSession?.message || 'Could not start checkout.')
      setPayingDueId('')
      return
    }

    // Redirect tenant to Stripe-hosted checkout
    window.location.assign(checkoutSession.checkoutUrl)
  }

  // Show loading while Redux checks auth
  if (loading || !sessionChecked) {
    return (
      <PortalLayout role="tenant" title="Rent & Payments" subtitle="Loading payments.">
        <p className="text-lg font-bold text-slate-900">Loading payments...</p>
      </PortalLayout>
    )
  }

  // Redirect logged-out users to login
  if (!isAuthenticated || !profile) {
    return <Navigate to="/" replace />
  }

  // Redirect managers away from tenant payments
  if (profile.role !== 'tenant') {
    return <Navigate to="/manager" replace />
  }

  // Return tenant payments UI
  return (
    <PortalLayout
      role="tenant"
      title="Rent & Payments"
      subtitle="View dues and pay securely through Stripe test checkout."
      userName={profile.full_name}
    >
      {/* Page header */}
      <section className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">
            Tenant Payments
          </p>
          <h1 className="mt-2 text-3xl font-bold text-slate-950">Rent & Payments</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            Pay rent and property charges using Stripe test mode. No real money is charged.
          </p>
        </div>
      </section>

      {/* Error message */}
      {errorMessage && (
        <p className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">
          {errorMessage}
        </p>
      )}

      {/* Loading message */}
      {isLoading && (
        <p className="mt-5 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-slate-600 shadow-sm">
          Loading payment dues and history...
        </p>
      )}

      {/* Summary cards */}
      <section className="mt-6 grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
              <WalletCards size={24} />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-500">Amount Due</p>
              <p className="mt-2 text-2xl font-bold text-slate-950">
                {formatCurrency(totalPendingAmount)}
              </p>
              <p className="mt-2 text-xs font-semibold text-slate-500">
                {unpaidDues.length} unpaid charge{unpaidDues.length === 1 ? '' : 's'}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
              <ReceiptText size={24} />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-500">Next Due Date</p>
              <p className="mt-2 text-2xl font-bold text-slate-950">
                {nextDue ? formatPaymentDate(nextDue.due_date) : '-'}
              </p>
              <p className="mt-2 text-xs font-semibold text-slate-500">
                {nextDue ? nextDue.category : 'No pending dues'}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
              <CheckCircle2 size={24} />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-500">Paid Payments</p>
              <p className="mt-2 text-2xl font-bold text-slate-950">
                {filteredPayments.filter((payment) => payment.status === 'paid').length}
              </p>
              <p className="mt-2 text-xs font-semibold text-slate-500">
                Completed through Stripe
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Payment dues table */}
      <section className="mt-6 rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-5">
          <h2 className="text-xl font-bold text-slate-950">Payment Dues</h2>
          <p className="mt-1 text-sm text-slate-500">
            These amounts come from Supabase, not from the browser.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-215 w-full text-left">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3">
                  <div className="flex items-center gap-3">
                    <span>Category</span>
                    <select
                      aria-label="Filter payments by category"
                      value={selectedCategory}
                      onChange={(event) => setSelectedCategory(event.target.value)}
                      className="h-8 min-w-32 rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold normal-case tracking-normal text-slate-700 outline-none focus:border-emerald-500"
                    >
                      <option value="all">All categories</option>
                      {paymentCategories.map((category) => (
                        <option key={category.value} value={category.value}>
                          {category.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </th>
                <th className="px-5 py-4">Description</th>
                <th className="px-5 py-4">Billing Month</th>
                <th className="px-5 py-4">Due Date</th>
                <th className="px-5 py-4">Amount</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredPaymentDues.length === 0 && (
                <tr>
                  <td
                    colSpan="7"
                    className="px-5 py-8 text-center text-sm font-semibold text-slate-500"
                  >
                    {selectedCategory === 'all'
                      ? 'No payment dues found.'
                      : 'No payment dues found for this category.'}
                  </td>
                </tr>
              )}

              {filteredPaymentDues.map((due) => {
                // Calculate display status for this due
                const displayStatus = getPaymentDueDisplayStatus(due)
                const canPay = displayStatus === 'pending' || displayStatus === 'overdue'

                // Return one payment due row
                return (
                  <tr key={due.id} className="align-middle">
                    <td className="px-5 py-4 text-sm font-bold text-slate-900">
                      <span>{due.category}</span>
                      {due.schedule_id && (
                        <span className="mt-1 flex items-center gap-1 text-xs font-semibold text-emerald-700">
                          <CalendarClock size={13} />
                          Recurring monthly
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4 text-sm text-slate-600">
                      {due.description || '-'}
                    </td>
                    <td className="px-5 py-4 text-sm text-slate-600">
                      {formatPaymentDate(due.billing_month)}
                    </td>
                    <td className="px-5 py-4 text-sm text-slate-600">
                      {formatPaymentDate(due.due_date)}
                    </td>
                    <td className="px-5 py-4 text-sm font-bold text-slate-900">
                      {formatCurrency(due.amount)}
                    </td>
                    <td className="px-5 py-4">
                      <PaymentStatusBadge status={displayStatus} />
                    </td>
                    <td className="px-5 py-4">
                      <button
                        type="button"
                        onClick={() => handlePayNow(due)}
                        disabled={!canPay || payingDueId === due.id}
                        className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-bold text-white shadow-lg shadow-emerald-600/20 hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none"
                      >
                        <CreditCard size={16} />
                        {payingDueId === due.id ? 'Opening...' : 'Pay Now'}
                      </button>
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
            Stripe checkout attempts and completed payments appear here.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-190 w-full text-left">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-4">Category</th>
                <th className="px-5 py-4">Amount</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4">Paid At</th>
                <th className="px-5 py-4">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredPayments.length === 0 && (
                <tr>
                  <td
                    colSpan="5"
                    className="px-5 py-8 text-center text-sm font-semibold text-slate-500"
                  >
                    {selectedCategory === 'all'
                      ? 'No payment history found.'
                      : 'No payment history found for this category.'}
                  </td>
                </tr>
              )}

              {filteredPayments.map((payment) => (
                <tr key={payment.id}>
                  <td className="px-5 py-4 text-sm font-bold text-slate-900">
                    {payment.category}
                  </td>
                  <td className="px-5 py-4 text-sm text-slate-600">
                    {formatCurrency(payment.amount)}
                  </td>
                  <td className="px-5 py-4">
                    <PaymentStatusBadge status={payment.status} />
                  </td>
                  <td className="px-5 py-4 text-sm text-slate-600">
                    {formatPaymentDate(payment.paid_at)}
                  </td>
                  <td className="px-5 py-4 text-sm text-slate-600">
                    {formatPaymentDate(payment.created_at)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Back to dashboard link */}
      <Link
        to="/tenant"
        className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-emerald-700 hover:text-emerald-800"
      >
        Back to dashboard
        <ArrowRight size={16} />
      </Link>
    </PortalLayout>
  )
}

// Export page for React Router
export default TenantPayments
