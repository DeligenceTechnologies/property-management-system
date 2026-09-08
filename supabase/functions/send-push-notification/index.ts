import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.111.0'
import { notificationForEvent, siteOrigin } from './events.mjs'

// Database-only endpoint. JWT verification is replaced by a dedicated secret check.
// Keep this secret in Edge Function Secrets and Supabase Vault, never in React.
export async function handlePush(request: Request) {
  const reply = (body: unknown, status = 200) => Response.json(body, { status })
  if (request.method !== 'POST') return reply({ error: 'Method not allowed' }, 405)
  const secret = Deno.env.get('PUSH_WEBHOOK_SECRET')
  const supplied = request.headers.get('x-push-secret') || ''
  if (!secret || supplied.length !== secret.length) return reply({ error: 'Unauthorized' }, 401)
  let difference = 0
  for (let i = 0; i < secret.length; i++) difference |= secret.charCodeAt(i) ^ supplied.charCodeAt(i)
  if (difference) return reply({ error: 'Unauthorized' }, 401)
  try {
    const appId = Deno.env.get('ONESIGNAL_APP_ID')
    const apiKey = Deno.env.get('ONESIGNAL_APP_API_KEY')
    const origin = siteOrigin(Deno.env.get('SITE_URL') || '')
    if (!appId || !apiKey) throw new Error('Missing OneSignal configuration')
    const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
    const event = await request.json()
    const notification = notificationForEvent(event)
    if (!notification) return reply({ skipped: true })
    if (!/^[0-9a-f-]{36}$/i.test(event.event_id || '')) return reply({ error: 'Missing event ID' }, 400)

    // Recheck current state: queued events must not notify for deleted/hidden records
    // or remind about a charge that has since been paid.
    const lookupColumn = event.table === 'Final_decision' ? 'request_id' : 'id'
    let currentQuery = db.from(event.table).select('*')
      .eq(lookupColumn, event.record[lookupColumn])
    if (event.table === 'Final_decision' && event.record.timestamp) {
      currentQuery = currentQuery.eq('timestamp', event.record.timestamp)
    }
    const { data: current, error: currentError } = await currentQuery.limit(1).maybeSingle()
    if (currentError) throw new Error('Could not verify current record')
    if (!current) return reply({ skipped: true })
    const latest = notificationForEvent({ ...event, record: current })
    if (!latest || latest.tenantId !== notification.tenantId ||
      latest.scope !== notification.scope || latest.buildingId !== notification.buildingId ||
      latest.allBuildings !== notification.allBuildings || current.status !== event.record.status ||
      (event.table === 'payment_dues' && current.due_date !== event.record.due_date)) {
      return reply({ skipped: true, reason: 'Record changed since event' })
    }

    // A tenant's own document upload does not notify them.
    if (event.table === 'documents') {
      const { data, error } = await db.from('profiles').select('role').eq('id', event.record.uploaded_by).single()
      if (error) throw new Error('Could not verify uploader')
      if (data.role !== 'manager') return reply({ skipped: true })
    }
    const recipients: string[] = []
    // Page through profiles so a property with over 1,000 tenants is not truncated.
    for (let offset = 0; ; offset += 500) {
      let query = db.from('profiles').select('id').eq('role', 'tenant').order('id').range(offset, offset + 499)
      if (notification.scope === 'personal') query = query.eq('id', notification.tenantId)
      else if (!notification.allBuildings) query = query.eq('building_id', notification.buildingId)
      const { data, error } = await query
      if (error) throw new Error('Could not resolve recipients')
      recipients.push(...data.map(row => row.id))
      if (data.length < 500) break
    }
    if (!recipients.length) return reply({ skipped: true, reason: 'No recipients' })
    if (recipients.length > 20000) throw new Error('Audience exceeds supported send size')
    const response = await fetch('https://api.onesignal.com/notifications', {
      method: 'POST', signal: AbortSignal.timeout(15000),
      headers: { 'Content-Type': 'application/json', Authorization: `Key ${apiKey}` },
      body: JSON.stringify({ app_id: appId, target_channel: 'push',
        include_aliases: { external_id: recipients },
        headings: { en: 'Resident portal' }, contents: { en: notification.message },
        url: `${origin}/tenant/${notification.path}`, idempotency_key: event.event_id }),
    })
    const result = await response.json()
    if (!response.ok) {
      console.error('OneSignal rejected push', { status: response.status, eventId: event.event_id })
      return reply({ error: 'Push provider rejected request', eventId: event.event_id }, 502)
    }
    return reply({ accepted: Boolean(result.id), messageId: result.id || null,
      reason: result.id ? undefined : 'No eligible subscriptions' })
  } catch {
    console.error('Push processing failed; check configuration and database access')
    return reply({ error: 'Push processing failed' }, 500)
  }
}

if (import.meta.main) Deno.serve(handlePush)
