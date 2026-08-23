// Supabase Edge Functions run on Deno, outside the React browser app
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.111.0'

// Helper returns JSON with a status code
function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
    },
  })
}

// Helper converts an ArrayBuffer signature into lowercase hex
function arrayBufferToHex(buffer: ArrayBuffer) {
  return Array.from(new Uint8Array(buffer))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

// Helper compares signatures without exiting early on the first mismatch
function safeCompare(leftValue: string, rightValue: string) {
  if (leftValue.length !== rightValue.length) {
    return false
  }

  let difference = 0

  for (let index = 0; index < leftValue.length; index += 1) {
    difference |= leftValue.charCodeAt(index) ^ rightValue.charCodeAt(index)
  }

  return difference === 0
}

// Verify Stripe webhook signature using the raw request body
async function verifyStripeSignature({
  rawBody,
  signatureHeader,
  webhookSecret,
}: {
  rawBody: string
  signatureHeader: string
  webhookSecret: string
}) {
  // Stripe header contains timestamp and one or more v1 signatures
  const signatureParts = signatureHeader.split(',')
  const timestamp = signatureParts
    .find((part) => part.startsWith('t='))
    ?.replace('t=', '')
  const signatures = signatureParts
    .filter((part) => part.startsWith('v1='))
    .map((part) => part.replace('v1=', ''))

  if (!timestamp || signatures.length === 0) {
    return false
  }

  // Reject very old webhook attempts
  const timestampMs = Number(timestamp) * 1000
  const fiveMinutesMs = 5 * 60 * 1000

  if (!Number.isFinite(timestampMs) || Math.abs(Date.now() - timestampMs) > fiveMinutesMs) {
    return false
  }

  // Stripe signs "timestamp.rawBody"
  const signedPayload = `${timestamp}.${rawBody}`
  const encoder = new TextEncoder()
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    encoder.encode(webhookSecret),
    {
      name: 'HMAC',
      hash: 'SHA-256',
    },
    false,
    ['sign'],
  )

  const expectedSignatureBuffer = await crypto.subtle.sign(
    'HMAC',
    cryptoKey,
    encoder.encode(signedPayload),
  )
  const expectedSignature = arrayBufferToHex(expectedSignatureBuffer)

  // Accept if any Stripe v1 signature matches
  return signatures.some((signature) => safeCompare(signature, expectedSignature))
}

// Edge Function starts here
Deno.serve(async (request) => {
  // Stripe sends POST webhook events
  if (request.method !== 'POST') {
    return jsonResponse({ message: 'Method not allowed.' }, 405)
  }

  // Read server-side secrets from Supabase
  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const supabaseServiceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  const stripeWebhookSecret = Deno.env.get('STRIPE_WEBHOOK_SECRET')

  // Stop if the function environment is missing required values
  if (!supabaseUrl || !supabaseServiceRoleKey || !stripeWebhookSecret) {
    return jsonResponse({ message: 'Webhook function environment is not configured.' }, 500)
  }

  // Stripe signature verification needs the raw body before JSON parsing
  const rawBody = await request.text()
  const signatureHeader = request.headers.get('stripe-signature') || ''

  // Verify this request really came from Stripe
  const isVerified = await verifyStripeSignature({
    rawBody,
    signatureHeader,
    webhookSecret: stripeWebhookSecret,
  })

  if (!isVerified) {
    return jsonResponse({ message: 'Invalid Stripe signature.' }, 400)
  }

  // Parse the verified event
  const stripeEvent = JSON.parse(rawBody)

  // Admin client uses service role only inside this server-side function
  const adminClient = createClient(supabaseUrl, supabaseServiceRoleKey)

  // Handle successful checkout completion
  if (stripeEvent.type === 'checkout.session.completed') {
    const session = stripeEvent.data.object
    const paymentDueId = session.metadata?.payment_due_id
    const tenantId = session.metadata?.tenant_id

    if (!paymentDueId || !tenantId) {
      return jsonResponse({ message: 'Webhook metadata is missing.' }, 400)
    }

    // Load the due so the database remains the source of truth for amount/category
    const { data: paymentDue, error: paymentDueError } = await adminClient
      .from('payment_dues')
      .select('id, tenant_id, amount, category, status')
      .eq('id', paymentDueId)
      .eq('tenant_id', tenantId)
      .single()

    if (paymentDueError || !paymentDue) {
      return jsonResponse({ message: 'Payment due was not found.' }, 404)
    }

    // Update the checkout-created row if it exists
    const { data: updatedPayments, error: updatePaymentError } = await adminClient
      .from('payments')
      .update({
        status: 'paid',
        stripe_payment_intent_id:
          typeof session.payment_intent === 'string' ? session.payment_intent : null,
        paid_at: new Date().toISOString(),
      })
      .eq('stripe_checkout_session_id', session.id)
      .select('id')

    if (updatePaymentError) {
      return jsonResponse({ message: updatePaymentError.message }, 500)
    }

    // If the checkout row was missing, insert a paid row once
    if (!updatedPayments || updatedPayments.length === 0) {
      const { error: insertPaymentError } = await adminClient.from('payments').insert({
        tenant_id: tenantId,
        payment_due_id: paymentDueId,
        amount: paymentDue.amount,
        category: paymentDue.category,
        status: 'paid',
        stripe_checkout_session_id: session.id,
        stripe_payment_intent_id:
          typeof session.payment_intent === 'string' ? session.payment_intent : null,
        paid_at: new Date().toISOString(),
      })

      if (insertPaymentError && insertPaymentError.code !== '23505') {
        return jsonResponse({ message: insertPaymentError.message }, 500)
      }
    }

    // Mark the due as paid after the payment row is recorded
    const { error: dueUpdateError } = await adminClient
      .from('payment_dues')
      .update({ status: 'paid' })
      .eq('id', paymentDueId)
      .eq('tenant_id', tenantId)

    if (dueUpdateError) {
      return jsonResponse({ message: dueUpdateError.message }, 500)
    }
  }

  // Handle expired checkout sessions as cancelled attempts
  if (stripeEvent.type === 'checkout.session.expired') {
    const session = stripeEvent.data.object

    await adminClient
      .from('payments')
      .update({ status: 'cancelled' })
      .eq('stripe_checkout_session_id', session.id)
      .eq('status', 'checkout_created')
  }

  // Tell Stripe the event was received
  return jsonResponse({ received: true })
})
