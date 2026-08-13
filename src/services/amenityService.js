// Import the shared Supabase client
import { supabase } from './supabaseClient'

// Predefined booking time slots for exclusive amenities
export const AMENITY_TIME_SLOTS = [
  '09:00 - 11:00',
  '11:00 - 13:00',
  '16:00 - 18:00',
  '18:00 - 20:00',
]

// Configuration keeps repeated amenity UI details in one place
export const AMENITY_CONFIG = [
  {
    id: 'party_hall',
    name: 'Party Hall',
    type: 'booking',
    description: 'Seats 60',
    capacity: 60,
    iconName: 'landmark',
  },
  {
    id: 'meeting_room',
    name: 'Meeting Room',
    type: 'booking',
    description: 'Seats 10',
    capacity: 10,
    iconName: 'users',
  },
  {
    id: 'swimming_pool',
    name: 'Swimming Pool',
    type: 'membership',
    description: 'Shared Membership',
    plans: ['Monthly', 'Seasonal', 'Yearly'],
    iconName: 'waves',
  },
  {
    id: 'gym',
    name: 'Gym',
    type: 'membership',
    description: 'Shared Membership',
    plans: ['Monthly', 'Quarterly', 'Yearly'],
    iconName: 'dumbbell',
  },
  {
    id: 'garden_lawn',
    name: 'Garden Lawn',
    type: 'booking',
    description: 'Open Area',
    capacity: null,
    iconName: 'leaf',
  },
  {
    id: 'guest_room',
    name: 'Guest Room',
    type: 'booking',
    description: 'Per Night',
    capacity: null,
    iconName: 'bed',
  },
]

// Helper returns fallback config when Supabase rows are not loaded yet
export function getAmenityConfig(amenityId) {
  return AMENITY_CONFIG.find((amenity) => amenity.id === amenityId)
}

// Helper merges database rows with UI configuration
function decorateAmenities(amenities) {
  return AMENITY_CONFIG.map((configAmenity) => {
    const databaseAmenity = amenities.find((amenity) => amenity.id === configAmenity.id)

    return {
      ...configAmenity,
      ...databaseAmenity,
      type: databaseAmenity?.amenity_type || configAmenity.type,
      iconName: configAmenity.iconName,
      plans: configAmenity.plans,
    }
  })
}

// Helper formats Supabase rows with display names
function decorateRequestRow(requestRow) {
  const amenityConfig = getAmenityConfig(requestRow.amenity_id)

  return {
    ...requestRow,
    amenity_name: amenityConfig?.name || requestRow.amenity_id,
  }
}

// Helper calculates live display status for bookings and memberships
export function getAmenityRequestStatus(requestRow, requestKind) {
  const today = new Date()
  const todayDateOnly = new Date(today.getFullYear(), today.getMonth(), today.getDate())

  if (requestKind === 'booking') {
    const bookingDate = new Date(`${requestRow.booking_date}T00:00:00`)

    if (requestRow.status === 'approved' && bookingDate < todayDateOnly) {
      return 'completed'
    }
  }

  if (requestKind === 'membership') {
    const membershipEnd = requestRow.membership_end
      ? new Date(`${requestRow.membership_end}T00:00:00`)
      : null

    if (requestRow.status === 'active' && membershipEnd && membershipEnd < todayDateOnly) {
      return 'expired'
    }
  }

  return requestRow.status
}

// Load amenities from Supabase
export async function getAmenities() {
  const { data, error } = await supabase
    .from('amenities')
    .select('*')
    .eq('is_active', true)

  return { amenities: decorateAmenities(data || []), error }
}

// Load approved slots that should be disabled for one amenity and date
export async function getUnavailableSlots({ amenityId, bookingDate }) {
  if (!amenityId || !bookingDate) {
    return { slots: [], error: null }
  }

  const { data, error } = await supabase
    .from('amenity_bookings')
    .select('time_slot')
    .eq('amenity_id', amenityId)
    .eq('booking_date', bookingDate)
    .eq('status', 'approved')

  const slots = (data || []).map((row) => row.time_slot)

  return { slots, error }
}

// Create one tenant booking request
export async function createAmenityBooking({ profile, formValues }) {
  // Check approved slots again before insert so tenant cannot request an already approved slot
  const { slots, error: slotError } = await getUnavailableSlots({
    amenityId: formValues.amenityId,
    bookingDate: formValues.bookingDate,
  })

  // Stop if slot lookup fails
  if (slotError) {
    return { error: slotError }
  }

  // Stop if this exact slot is already approved
  if (slots.includes(formValues.timeSlot)) {
    return {
      error: {
        message: 'This slot is already booked. Please choose another time.',
      },
    }
  }

  const { error } = await supabase.from('amenity_bookings').insert({
    tenant_id: profile.id,
    building_id: profile.building_id,
    flat_number: profile.flat_number,
    amenity_id: formValues.amenityId,
    booking_date: formValues.bookingDate,
    time_slot: formValues.timeSlot,
    guest_count: formValues.guestCount || null,
    purpose: formValues.purpose.trim(),
    status: 'pending',
  })

  return { error }
}

// Create one tenant membership request
export async function createMembershipRequest({ profile, formValues }) {
  const { error } = await supabase.from('amenity_memberships').insert({
    tenant_id: profile.id,
    building_id: profile.building_id,
    flat_number: profile.flat_number,
    amenity_id: formValues.amenityId,
    plan: formValues.plan,
    requested_start_date: formValues.startDate,
    note: formValues.note.trim() || null,
    status: 'pending',
  })

  return { error }
}

// Load booking requests for the logged-in tenant
export async function getTenantAmenityBookings() {
  const { data, error } = await supabase
    .from('amenity_bookings')
    .select('*')
    .order('created_at', { ascending: false })

  return { bookings: (data || []).map(decorateRequestRow), error }
}

// Load membership requests for the logged-in tenant
export async function getTenantMemberships() {
  const { data, error } = await supabase
    .from('amenity_memberships')
    .select('*')
    .order('created_at', { ascending: false })

  return { memberships: (data || []).map(decorateRequestRow), error }
}

// Cancel tenant booking request
export async function cancelAmenityBooking(bookingId) {
  const { error } = await supabase
    .from('amenity_bookings')
    .update({ status: 'cancelled' })
    .eq('id', bookingId)

  return { error }
}

// Cancel tenant membership request
export async function cancelMembershipRequest(membershipId) {
  const { error } = await supabase
    .from('amenity_memberships')
    .update({ status: 'cancelled' })
    .eq('id', membershipId)

  return { error }
}

// Load all bookings for manager page
export async function getManagerAmenityBookings() {
  const { data, error } = await supabase
    .from('amenity_bookings')
    .select('*')
    .order('created_at', { ascending: false })

  return { bookings: (data || []).map(decorateRequestRow), error }
}

// Load all memberships for manager page
export async function getManagerMembershipRequests() {
  const { data, error } = await supabase
    .from('amenity_memberships')
    .select('*')
    .order('created_at', { ascending: false })

  return { memberships: (data || []).map(decorateRequestRow), error }
}

// Manager approves one booking through a secure database function
export async function approveAmenityBooking(bookingId) {
  const { error } = await supabase.rpc('approve_amenity_booking', {
    input_booking_id: bookingId,
  })

  return { error }
}

// Manager declines one booking through a secure database function
export async function declineAmenityBooking({ bookingId, reason }) {
  const { error } = await supabase.rpc('decline_amenity_booking', {
    input_booking_id: bookingId,
    input_reason: reason,
  })

  return { error }
}

// Manager approves one membership through a secure database function
export async function approveMembership(membershipId) {
  const { error } = await supabase.rpc('approve_amenity_membership', {
    input_membership_id: membershipId,
  })

  return { error }
}

// Manager declines one membership through a secure database function
export async function declineMembership({ membershipId, reason }) {
  const { error } = await supabase.rpc('decline_amenity_membership', {
    input_membership_id: membershipId,
    input_reason: reason,
  })

  return { error }
}
