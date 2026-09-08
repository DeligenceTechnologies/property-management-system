// Only these database events can generate push messages. Never accept a browser URL or recipient.
export function notificationForEvent(event) {
  const { table, type, record: row, old_record: old = {} } = event || {}
  if (event?.schema !== 'public' || !row || !['INSERT', 'UPDATE', 'REMINDER'].includes(type)) return null
  if (type === 'REMINDER' && table !== 'payment_dues') return null
  const changed = (...keys) => type === 'INSERT' || keys.some(key => row[key] !== old?.[key])
  let path, message
  if (table === 'documents' || table === 'notifications') {
    if (row.visible_to_tenant !== true) return null
    if (table === 'documents') {
      if (row.status !== 'active' || !changed('storage_path', 'visible_to_tenant')) return null
      path = 'documents'; message = 'A document is available in your resident portal.'
    } else {
      if (!changed('title', 'message', 'visible_to_tenant')) return null
      path = 'notifications'; message = 'You have a new property notice.'
    }
    if (row.scope !== 'personal' && row.scope !== 'building') return null
  } else if (table === 'payment_dues') {
    if (!['INSERT', 'REMINDER'].includes(type) || !['pending', 'overdue'].includes(row.status)) return null
    path = 'payments'; message = type === 'REMINDER'
      ? 'You have a payment due today. View your resident portal.'
      : 'A new payment charge is available in your resident portal.'
  } else if (table === 'Final_decision') {
    if (!changed('status', 'check')) return null
    path = 'maintenance'; message = 'Your maintenance request has been updated.'
  } else if (table === 'amenity_bookings' || table === 'amenity_memberships') {
    if (!['approved', 'active', 'declined'].includes(row.status) || !changed('status')) return null
    path = 'amenities'; message = 'Your amenity request has been updated.'
  } else return null
  const scope = ['documents', 'notifications'].includes(table) ? row.scope : 'personal'
  if (scope === 'personal' && !row.tenant_id) return null
  if (scope === 'building' && row.target_all_buildings !== true && !row.building_id) return null
  return { path, message, scope, tenantId: row.tenant_id,
    buildingId: row.building_id, allBuildings: row.target_all_buildings === true }
}

export function siteOrigin(value) {
  const url = new URL(value)
  if (url.username || url.password || (url.protocol !== 'https:' &&
    !(url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname)))) {
    throw new Error('SITE_URL must use HTTPS (HTTP localhost is allowed for testing).')
  }
  return url.origin
}
