// Import the shared Supabase client
import { supabase } from './supabaseClient'

// Keep tenant page size in one place for consistent pagination
export const TENANTS_PAGE_SIZE = 10

// Function to load tenant rows for the manager tenant list page
export async function getTenants({ filters, page, pageSize = TENANTS_PAGE_SIZE }) {
  // Start a profiles query and ask Supabase for the total count
  let query = supabase
    .from('profiles')
    .select('id, full_name, building_id, flat_number, account_status', { count: 'exact' })
    .eq('role', 'tenant')

  // Filter by tenant name when manager types a name
  if (filters.tenantName) {
    query = query.ilike('full_name', `%${filters.tenantName}%`)
  }

  // Filter by building id when manager types a building
  if (filters.buildingId) {
    query = query.ilike('building_id', `%${filters.buildingId}%`)
  }

  // Filter by flat number when manager types a flat
  if (filters.flatNumber) {
    query = query.ilike('flat_number', `%${filters.flatNumber}%`)
  }

  // Convert page number into Supabase range indexes
  const from = (page - 1) * pageSize
  const to = from + pageSize - 1

  // Always show tenant names alphabetically and only one page of rows
  const { data, error, count } = await query
    .order('full_name', { ascending: true })
    .range(from, to)

  // Return a consistent shape for the page component
  return { tenants: data || [], count: count || 0, error }
}

// Function to call the secure Supabase Edge Function that invites a tenant
export async function inviteTenant(tenantData) {
  // React is allowed to use the public anon client, but never the service_role key.
  // The Edge Function receives the logged-in manager session and does admin work safely.
  const { data, error } = await supabase.functions.invoke('invite-tenant', {
    body: tenantData,
  })

  // Return a consistent shape to the page
  return { result: data, error }
}

// Function to load one tenant profile by route id
export async function getTenantById(tenantId) {
  // Managers need the full tenant profile for the details form
  const { data, error } = await supabase
    .from('profiles')
    .select(
      'id, full_name, email, role, building_id, floor, flat_number, parking_slot_allotted, phone, emergency_contact, total_family_members',
    )
    .eq('id', tenantId)
    .eq('role', 'tenant')
    .maybeSingle()

  // Return tenant profile to the details page
  return { tenant: data, error }
}

// Function to update tenant details from the manager tenant details page
export async function updateTenantByManager(tenantId, updates) {
  // Only allow fields the manager is supposed to edit
  const allowedUpdates = {
    full_name: updates.full_name || '',
    email: updates.email || null,
    building_id: updates.building_id || null,
    floor: updates.floor || null,
    flat_number: updates.flat_number || null,
    parking_slot_allotted: updates.parking_slot_allotted || null,
    phone: updates.phone || null,
    emergency_contact: updates.emergency_contact || null,
    total_family_members: updates.total_family_members
      ? Number(updates.total_family_members)
      : null,
  }

  // Update only rows that are still tenant rows, never manager rows
  const { data, error } = await supabase
    .from('profiles')
    .update(allowedUpdates)
    .eq('id', tenantId)
    .eq('role', 'tenant')
    .select(
      'id, full_name, email, role, building_id, floor, flat_number, parking_slot_allotted, phone, emergency_contact, total_family_members',
    )

  // Stop if no tenant row was updated
  if (!error && (!data || data.length === 0)) {
    return {
      tenant: null,
      error: new Error('Tenant was not updated. Check manager update RLS policy.'),
    }
  }

  // Return updated tenant
  return { tenant: data?.[0] || null, error }
}
