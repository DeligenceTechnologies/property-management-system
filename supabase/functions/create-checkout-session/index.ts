// Supabase Edge Functions run on Deno, outside the React browser app
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.111.0'

// CORS headers allow the React app to call this function
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// Helper returns JSON with a status code
function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json',
    },
  })
}

// Helper converts a dollar amount into Stripe's smallest currency unit
function convertAmountToCents(amount: number) {
  return Math.round(amount * 100)
}

// Edge Function starts here
Deno.serve(async (request) => {
  // Browser sends OPTIONS before POST; answer it so the real request is allowed
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  // Only POST should create checkout sessions
  if (request.method !== 'POST') {
    return jsonResponse({ message: 'Method not allowed.' }, 405)
  }

  // Read server-side secrets from Supabase, never from React
  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')
  const supabaseServiceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  const stripeSecretKey = Deno.env.get('STRIPE_SECRET_KEY')
  const siteUrl = Deno.env.get('SITE_URL') || 'http://localhost:5173'

  // Stop if the function environment is missing required values
  if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceRoleKey || !stripeSecretKey) {
    return jsonResponse({ message: 'Payment function environment is not configured.' }, 500)
  }

  // The Authorization header contains the logged-in tenant access token
  const authorizationHeader = request.headers.get('Authorization') || ''

  if (!authorizationHeader.startsWith('Bearer ')) {
    return jsonResponse({ message: 'Missing tenant access token.' }, 401)
  }

  // User client verifies the caller using their normal Supabase session
  const userClient = createClient(supabaseUrl, supabaseAnonKey, {
    global: {
      headers: {
        Authorization: authorizationHeader,
      },
    },
  })

  // Admin client writes checkout metadata using service role on the server only
  const adminClient = createClient(supabaseUrl, supabaseServiceRoleKey)

  // Verify that the access token belongs to a real Supabase Auth user
  const { data: userData, error: userError } = await userClient.auth.getUser()

  if (userError || !userData.user) {
    return jsonResponse({ message: 'Invalid or expired tenant session.' }, 401)
  }

  // Load the app profile so only tenants can start tenant payments
  const { data: profile, error: profileError } = await userClient
    .from('profiles')
    .select('id, full_name, email, role')
    .eq('id', userData.user.id)
    .single()

  if (profileError || !profile) {
    return jsonResponse({ message: 'Tenant profile was not found.' }, 403)
  }

  if (profile.role !== 'tenant') {
    return jsonResponse({ message: 'Only tenants can pay tenant dues.' }, 403)
  }

  // React sends only the payment due id, not amount
  const payload = await request.json()
  const paymentDueId = typeof payload.paymentDueId === 'string' ? payload.paymentDueId : ''

  if (!paymentDueId) {
    return jsonResponse({ message: 'paymentDueId is required.' }, 400)
  }

  // Load the real due from Supabase using tenant id and due id
  const { data: paymentDue, error: paymentDueError } = await userClient
    .from('payment_dues')
    .select('id, tenant_id, category, description, amount, due_date, status')
    .eq('id', paymentDueId)
    .eq('tenant_id', profile.id)
    .single()

  if (paymentDueError || !paymentDue) {
    return jsonResponse({ message: 'Payment due was not found.' }, 404)
  }

  if (paymentDue.status === 'paid') {
    return jsonResponse({ message: 'This payment due is already paid.' }, 409)
  }

  if (paymentDue.status === 'cancelled') {
    return jsonResponse({ message: 'This payment due was cancelled.' }, 409)
  }

  // Stripe needs the amount in cents for CAD
  const amountInCents = convertAmountToCents(Number(paymentDue.amount))

  if (!Number.isFinite(amountInCents) || amountInCents <= 0) {
    return jsonResponse({ message: 'Payment due amount is invalid.' }, 400)
  }

  // Build form data for Stripe Checkout API
  const checkoutParams = new URLSearchParams()
  checkoutParams.set('mode', 'payment')
  checkoutParams.set('success_url', `${siteUrl}/tenant/payments?checkout=success`)
  checkoutParams.set('cancel_url', `${siteUrl}/tenant/payments?checkout=cancelled`)
  checkoutParams.set('client_reference_id', paymentDue.id)
  checkoutParams.set('customer_email', profile.email || userData.user.email || '')
  checkoutParams.set('line_items[0][quantity]', '1')
  checkoutParams.set('line_items[0][price_data][currency]', 'cad')
  checkoutParams.set('line_items[0][price_data][unit_amount]', String(amountInCents))
  checkoutParams.set(
    'line_items[0][price_data][product_data][name]',
    `${paymentDue.category} Payment`,
  )
  checkoutParams.set(
    'line_items[0][price_data][product_data][description]',
    paymentDue.description || `Due date: ${paymentDue.due_date}`,
  )
  checkoutParams.set('metadata[payment_due_id]', paymentDue.id)
  checkoutParams.set('metadata[tenant_id]', profile.id)
  checkoutParams.set('payment_intent_data[metadata][payment_due_id]', paymentDue.id)
  checkoutParams.set('payment_intent_data[metadata][tenant_id]', profile.id)

  // Create the Stripe Checkout Session using the secret key on the server
  const stripeResponse = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${stripeSecretKey}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: checkoutParams,
  })

  // Parse Stripe response body
  const stripeSession = await stripeResponse.json()

  if (!stripeResponse.ok) {
    return jsonResponse(
      {
        message: stripeSession.error?.message || 'Stripe Checkout Session could not be created.',
      },
      400,
    )
  }

  // Save the checkout attempt so the tenant can see history
  const { error: paymentInsertError } = await adminClient.from('payments').insert({
    tenant_id: profile.id,
    payment_due_id: paymentDue.id,
    amount: paymentDue.amount,
    category: paymentDue.category,
    status: 'checkout_created',
    stripe_checkout_session_id: stripeSession.id,
  })

  if (paymentInsertError) {
    return jsonResponse({ message: paymentInsertError.message }, 500)
  }

  // Return only what React needs for redirect
  return jsonResponse({
    checkoutUrl: stripeSession.url,
    checkoutSessionId: stripeSession.id,
  })
})
