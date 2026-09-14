import { supabase } from './supabaseClient'
import { formatCurrency } from './paymentService'

// Fetch five from each source, then keep only the newest five across the whole portal.
// Existing RLS policies still enforce tenant access on every query.
export async function getRecentTenantUpdates(profile) {
  let audience = `and(scope.eq.personal,tenant_id.eq.${profile.id})`
  if (profile.building_id) audience += `,and(scope.eq.building,building_id.eq.${profile.building_id})`
  audience += ',and(scope.eq.building,target_all_buildings.eq.true)'

  const results = await Promise.all([
    supabase.from('documents').select('id, document_name, document_type, uploaded_at')
      .eq('visible_to_tenant', true).eq('status', 'active').or(audience)
      .order('uploaded_at', { ascending: false }).order('id').limit(5),
    supabase.from('payment_dues').select('id, category, amount, due_date, created_at')
      .eq('tenant_id', profile.id).in('status', ['pending', 'overdue'])
      .order('created_at', { ascending: false }).order('id').limit(5),
    supabase.from('notifications').select('id, title, message, created_at')
      .eq('visible_to_tenant', true).or(audience)
      .order('created_at', { ascending: false }).order('id').limit(5),
  ])
  const error = results.find((result) => result.error)?.error
  if (error) return { updates: [], error }

  const [documents, payments, notices] = results.map((result) => result.data || [])
  const updates = [
    ...documents.map((row) => ({
      id: `document-${row.id}`, kind: 'Document', title: row.document_name,
      message: `New ${row.document_type || 'document'} available.`,
      date: row.uploaded_at, path: '/tenant/documents',
    })),
    ...payments.map((row) => ({
      id: `payment-${row.id}`, kind: 'Payment due', title: `${row.category} payment due`,
      message: `${formatCurrency(row.amount)}${row.due_date ? ` · Due ${new Date(`${row.due_date}T00:00:00`).toLocaleDateString()}` : ''}`,
      date: row.created_at, path: '/tenant/payments',
    })),
    ...notices.map((row) => ({
      id: `notice-${row.id}`, kind: 'Notice', title: row.title, message: row.message,
      date: row.created_at, path: '/tenant/notifications',
    })),
  ].sort((a, b) => (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0) || a.id.localeCompare(b.id))
    .slice(0, 5)

  return { updates, error: null }
}
