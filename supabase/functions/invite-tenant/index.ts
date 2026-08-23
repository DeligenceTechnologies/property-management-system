// Supabase Edge Functions run on Deno, not inside the React browser app
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.111.0'

// CORS headers allow the React app to call this Edge Function from the browser
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// These profile columns match the existing PMS profiles table usage in React
const PROFILE_COLUMNS = [
  'id',
  'full_name',
  'email',
  'role',
  'phone',
  'building_id',
  'floor',
  'flat_number',
  'emergency_contact',
  'total_family_members',
  'parking_slot_allotted',
  'account_status',
]

// Helper returns a JSON response with a status code
function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json',
    },
  })
}

// Helper validates required tenant fields before calling Admin Auth
function validateTenantPayload(payload: Record<string, unknown>) {
  const requiredFields = [
    'full_name',
    'email',
    'phone',
    'building_id',
    'floor',
    'flat_number',
  ]

  // Find first required value that is missing or blank
  const missingField = requiredFields.find((fieldName) => {
    const fieldValue = payload[fieldName]
    return typeof fieldValue !== 'string' || fieldValue.trim().length === 0
  })

  if (missingField) {
    return `${missingField} is required.`
  }

  if (typeof payload.email !== 'string' || !payload.email.includes('@')) {
    return 'A valid tenant email is required.'
  }

  return ''
}

// Edge Function starts here
Deno.serve(async (request) => {
  // Browser sends OPTIONS before POST; answer it so the real request is allowed
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  // Only POST should create invitations
  if (request.method !== 'POST') {
    return jsonResponse({ message: 'Method not allowed.' }, 405)
  }

  // Read secrets from Supabase Edge Function environment, never from React
  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')
  const supabaseServiceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  const siteUrl = Deno.env.get('SITE_URL') || 'http://localhost:5173'

  // Stop if the function was not configured correctly
  if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceRoleKey) {  
    return jsonResponse({ message: 'Edge Function environment is not configured.' }, 500)
  }

  // The Authorization header contains the logged-in manager access token
  const authorizationHeader = request.headers.get('Authorization') || ''

  if (!authorizationHeader.startsWith('Bearer ')) {
    return jsonResponse({ message: 'Missing manager access token.' }, 401)
  }

  // Client with anon key verifies the caller as the real logged-in user
  const userClient = createClient(supabaseUrl, supabaseAnonKey, {
    global: {
      headers: {
        Authorization: authorizationHeader,
      },
    },
  })

  // Admin client uses service role key only inside this server-side function
  const adminClient = createClient(supabaseUrl, supabaseServiceRoleKey)

  // Verify the manager token belongs to a real Supabase Auth user
  const { data: callerData, error: callerError } = await userClient.auth.getUser()

  if (callerError || !callerData.user) {
    return jsonResponse({ message: 'Invalid or expired manager session.' }, 401)
  }

  // Check the caller profile so tenants cannot create users
  const { data: callerProfile, error: callerProfileError } = await userClient
    .from('profiles')
    .select('id, role')
    .eq('id', callerData.user.id)
    .single()

  if (callerProfileError || !callerProfile) {
    return jsonResponse({ message: 'Caller profile was not found.' }, 403)
  }

  if (callerProfile.role !== 'manager') {
    return jsonResponse({ message: 'Only managers can invite tenants.' }, 403)
  }

  // Read tenant form payload from React
  const tenantPayload = await request.json()
  const validationMessage = validateTenantPayload(tenantPayload)

  if (validationMessage) {
    return jsonResponse({ message: validationMessage }, 400)
  }

  // Normalize email once so Auth and profiles use the same value
  const tenantEmail = String(tenantPayload.email).trim().toLowerCase()

  // Check profiles first to avoid overwriting an existing manager or tenant profile
  const { data: existingProfiles, error: existingProfileError } = await adminClient
    .from('profiles')
    .select('id, role, email')
    .eq('email', tenantEmail)
    .limit(1)

  if (existingProfileError) {
    return jsonResponse({ message: existingProfileError.message }, 500)
  }

  if (existingProfiles && existingProfiles.length > 0) {
    return jsonResponse({ message: 'An account with this email already exists.' }, 409)
  }

  // inviteUserByEmail creates a Supabase Auth user and sends the invitation email
  const { data: inviteData, error: inviteError } = await adminClient.auth.admin
    .inviteUserByEmail(tenantEmail, {
      redirectTo: `${siteUrl}/set-password`,
      data: {
        full_name: String(tenantPayload.full_name).trim(),
        role: 'tenant',
      },
    })

  // Duplicate Auth users normally fail here
  if (inviteError || !inviteData.user) {
    return jsonResponse(
      { message: inviteError?.message || 'Tenant invitation failed.' },
      inviteError?.status || 400,
    )
  }

  // The Auth user id becomes profiles.id so Redux can load the correct tenant profile
  const tenantProfile = {
    id: inviteData.user.id,
    full_name: String(tenantPayload.full_name).trim(),
    email: tenantEmail,
    role: 'tenant',
    phone: String(tenantPayload.phone).trim(),
    building_id: String(tenantPayload.building_id).trim(),
    floor: String(tenantPayload.floor).trim(),
    flat_number: String(tenantPayload.flat_number).trim(),
    emergency_contact: tenantPayload.emergency_contact
      ? String(tenantPayload.emergency_contact).trim()
      : null,
    total_family_members: tenantPayload.total_family_members
      ? Number(tenantPayload.total_family_members)
      : null,
    parking_slot_allotted: tenantPayload.parking_slot_allotted
      ? String(tenantPayload.parking_slot_allotted).trim()
      : null,
    account_status: 'invited',
  }

  // Create the app profile row in the main PMS profiles table
  const { data: createdProfile, error: profileError } = await adminClient
    .from('profiles')
    .insert(tenantProfile)
    .select(PROFILE_COLUMNS.join(', '))
    .single()

  // If Auth invite worked but profile insert failed, try to remove the Auth user
  if (profileError) {
    await adminClient.auth.admin.deleteUser(inviteData.user.id)

    return jsonResponse(
      {
        message:
          'Invitation was created, but profile creation failed. The invited Auth user was cleaned up. Please try again.',
        details: profileError.message,
      },
      500,
    )
  }

  // Return clean success data to React
  return jsonResponse({
    message: `Tenant created successfully. Invitation email sent to ${tenantEmail}.`,
    tenant: createdProfile,
  })
})
