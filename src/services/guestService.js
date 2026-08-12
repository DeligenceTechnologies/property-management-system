// Import shared Supabase client
import { supabase } from './supabaseClient'

// Maximum guest count allowed by UI and database check
export const MAX_GUEST_COUNT = 10

// Calculate display status from database status and visit time window
export function getGuestVisitStatus(visit) {
  // Cancelled status always wins over time-based status
  if (visit.status === 'cancelled') {
    return 'Cancelled'
  }

  // Compare current time with visit window
  const now = new Date()
  const validFrom = new Date(visit.valid_from)
  const validUntil = new Date(visit.valid_until)

  // Future pass is upcoming
  if (now < validFrom) {
    return 'Upcoming'
  }

  // Past pass is expired
  if (now > validUntil) {
    return 'Expired'
  }

  // Current valid window is active
  return 'Active'
}

// Build QR verification URL from the current website origin and secure token
export function buildGuestVerificationUrl(qrToken) {
  // QR contains only this URL/token, never guest personal information
  return `${window.location.origin}/guest/verify/${qrToken}`
}

// Create a secure random token for the QR pass
function createSecureQrToken() {
  // crypto.randomUUID() uses browser cryptographic randomness
  if (window.crypto?.randomUUID) {
    return window.crypto.randomUUID()
  }

  // Fallback for older browsers still uses random bytes
  const randomBytes = new Uint8Array(16)
  window.crypto.getRandomValues(randomBytes)
  return Array.from(randomBytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

// Normalize guest rows before saving them to Supabase
function buildGuestMemberRows(visitId, guests) {
  // map() converts each form guest object into one database row
  return guests.map((guest) => ({
    guest_visit_id: visitId,
    full_name: guest.fullName.trim(),
    phone: guest.phone.trim(),
    vehicle_number: guest.vehicleNumber.trim() || null,
    age: guest.age ? Number(guest.age) : null,
  }))
}

// Create one guest visit and its guest member rows
export async function createGuestVisit({ profile, validFrom, validUntil, guests }) {
  // Generate token before insert, but QR is shown only after Supabase save succeeds
  const qrToken = createSecureQrToken()

  // Parent row stores visit window and tenant property details from Redux profile
  const { data: visit, error: visitError } = await supabase
    .from('guest_visits')
    .insert({
      tenant_id: profile.id,
      building_id: profile.building_id,
      flat_number: profile.flat_number,
      valid_from: validFrom,
      valid_until: validUntil,
      guest_count: guests.length,
      qr_token: qrToken,
      status: 'active',
    })
    .select('*')
    .single()

  // Stop before creating child rows if parent insert fails
  if (visitError) {
    return { visit: null, error: visitError }
  }

  // Create one guest_members row per guest
  const memberRows = buildGuestMemberRows(visit.id, guests)
  const { data: members, error: membersError } = await supabase
    .from('guest_members')
    .insert(memberRows)
    .select('*')

  // If member insert fails, cancel the visit so the QR cannot be used
  if (membersError) {
    await supabase
      .from('guest_visits')
      .update({ status: 'cancelled', cancelled_at: new Date().toISOString() })
      .eq('id', visit.id)

    return { visit: null, error: membersError }
  }

  // Return visit with guest members attached for UI
  return {
    visit: {
      ...visit,
      guest_members: members || [],
    },
    error: null,
  }
}

// Load guest visits owned by the current tenant
export async function getTenantGuestVisits() {
  // RLS ensures tenant only receives their own visits
  const { data, error } = await supabase
    .from('guest_visits')
    .select('*, guest_members(*)')
    .order('created_at', { ascending: false })

  // Add computed status on the frontend for display
  const visits = (data || []).map((visit) => ({
    ...visit,
    computed_status: getGuestVisitStatus(visit),
  }))

  return { visits, error }
}

// Cancel one guest visit
export async function cancelGuestVisit(visitId) {
  // Database policy ensures tenants can update only their own visits
  const { error } = await supabase
    .from('guest_visits')
    .update({
      status: 'cancelled',
      cancelled_at: new Date().toISOString(),
    })
    .eq('id', visitId)

  return { error }
}

// Load manager guest invitations
export async function getManagerGuestVisits() {
  // Manager RLS policy allows reading all visits and members
  const { data, error } = await supabase
    .from('guest_visits')
    .select('*, guest_members(*), tenant:profiles(full_name)')
    .order('created_at', { ascending: false })

  // Normalize rows for manager tables
  const visits = (data || []).map((visit) => ({
    ...visit,
    tenant_name: visit.tenant?.full_name || 'Unknown Tenant',
    computed_status: getGuestVisitStatus(visit),
  }))

  return { visits, error }
}

// Verify one QR token using safe RPC
export async function getGuestVisitByToken(token) {
  // RPC returns minimal safe pass data, not the full database row
  const { data, error } = await supabase
    .rpc('verify_guest_pass', {
      input_token: token,
    })
    .maybeSingle()

  if (error) {
    return { pass: null, error }
  }

  if (!data) {
    return { pass: null, error: null }
  }

  return { pass: data, error: null }
}
