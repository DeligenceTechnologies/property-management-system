// Import the shared Supabase client
import { supabase } from './supabaseClient'

// Format money in Canadian dollars for the tenant UI
export function formatCurrency(amount) {
  // Intl.NumberFormat keeps currency formatting consistent across the page
  return new Intl.NumberFormat('en-CA', {
    style: 'currency',
    currency: 'CAD',
  }).format(Number(amount || 0))
}

// Format a database date into a short readable date
export function formatPaymentDate(dateValue) {
  // Return dash when Supabase has no date value
  if (!dateValue) {
    return '-'
  }

  // Browser locale formatting is enough for this beginner project
  return new Date(dateValue).toLocaleDateString()
}

// Decide the live display status for a due
export function getPaymentDueDisplayStatus(paymentDue) {
  // Paid and cancelled are final saved states
  if (paymentDue.status === 'paid' || paymentDue.status === 'cancelled') {
    return paymentDue.status
  }

  // Overdue can be safely derived from due_date when the due is still unpaid
  const today = new Date()
  const todayDateOnly = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  const dueDate = new Date(`${paymentDue.due_date}T00:00:00`)

  // Show overdue without needing the database row to be manually changed every day
  if (dueDate < todayDateOnly) {
    return 'overdue'
  }

  // Otherwise the charge is still pending
  return 'pending'
}

// Load payment dues visible to the current tenant
export async function getTenantPaymentDues() {
  // RLS makes sure tenants only receive their own dues
  const { data, error } = await supabase
    .from('payment_dues')
    .select('*')
    .neq('status', 'cancelled')
    .order('due_date', { ascending: true })

  // Return a consistent object shape to the page
  return { paymentDues: data || [], error }
}

// Load payment history visible to the current tenant
export async function getTenantPayments() {
  // RLS makes sure tenants only receive their own payment rows
  const { data, error } = await supabase
    .from('payments')
    .select('*')
    .order('created_at', { ascending: false })

  // Return a consistent object shape to the page
  return { payments: data || [], error }
}

// Ask the secure Edge Function to create a Stripe Checkout Session
export async function createPaymentCheckoutSession(paymentDueId) {
  // React sends only the due id; the Edge Function loads the real amount from Supabase
  const { data, error } = await supabase.functions.invoke('create-checkout-session', {
    body: {
      paymentDueId,
    },
  })

  // Return the Stripe hosted checkout URL or an error
  return { checkoutSession: data, error }
}

// Load all payment dues for the manager page
export async function getManagerPaymentDues(filters = {}) {
  // Managers can read all rows through the manager RLS policy
  let query = supabase
    .from('payment_dues')
    .select(
      `
        *,
        tenant:profiles!payment_dues_tenant_id_fkey (
          id,
          full_name,
          email,
          building_id,
          flat_number
        )
      `,
    )

  // Filter by tenant when the manager selects one
  if (filters.tenantId) {
    query = query.eq('tenant_id', filters.tenantId)
  }

  // Filter by status when the manager chooses a status
  if (filters.status && filters.status !== 'all') {
    query = query.eq('status', filters.status)
  }

  // Filter by category when the manager chooses a category
  if (filters.category && filters.category !== 'all') {
    query = query.eq('category', filters.category)
  }

  // Latest-created dues appear first
  const { data, error } = await query.order('created_at', { ascending: false })

  // Return dues to the manager page
  return { paymentDues: data || [], error }
}

// Load all payment history for the manager page
export async function getManagerPayments() {
  // Managers can read payment history through the manager RLS policy
  const { data, error } = await supabase
    .from('payments')
    .select(
      `
        *,
        tenant:profiles!payments_tenant_id_fkey (
          id,
          full_name,
          email,
          building_id,
          flat_number
        )
      `,
    )
    .order('created_at', { ascending: false })

  // Return payment history to the manager page
  return { payments: data || [], error }
}

// Load payment dues and history for one tenant selected by a manager
export async function getPaymentsForSelectedTenant(tenantId) {
  // Reuse the manager dues query, but filter to one selected tenant
  const { paymentDues, error: duesError } = await getManagerPaymentDues({
    tenantId,
    category: 'all',
    status: 'all',
  })

  // Stop early if dues could not load
  if (duesError) {
    return { paymentDues: [], payments: [], error: duesError }
  }

  // Managers can read payment history, filtered to the selected tenant
  const { data, error: paymentsError } = await supabase
    .from('payments')
    .select('*')
    .eq('tenant_id', tenantId)
    .order('created_at', { ascending: false })

  // Return both datasets to the selected tenant profile page
  return {
    paymentDues,
    payments: data || [],
    error: paymentsError,
  }
}

// Create one payment due from the manager portal
export async function createPaymentDue({ formValues, managerId }) {
  // Insert only manager-controlled due fields
  const { error } = await supabase.from('payment_dues').insert({
    tenant_id: formValues.tenantId,
    category: formValues.category,
    description: formValues.description.trim() || null,
    amount: Number(formValues.amount),
    due_date: formValues.dueDate,
    billing_month: formValues.billingMonth || null,
    status: 'pending',
    created_by: managerId,
  })

  // Return insert error if Supabase rejects the row
  return { error }
}

// Update payment due status from the manager portal
export async function updatePaymentDueStatus({ paymentDueId, status }) {
  // Manager can cancel or restore unpaid dues, but paid dues should come from Stripe webhook
  const { error } = await supabase
    .from('payment_dues')
    .update({ status })
    .eq('id', paymentDueId)
    .neq('status', 'paid')

  // Return update result to the manager page
  return { error }
}
