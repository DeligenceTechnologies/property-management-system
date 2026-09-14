import { publicationValues } from './publicationSchedule'
// Import the shared Supabase client
import { supabase } from './supabaseClient'

// Function to load manager-visible notifications for one selected tenant
export async function getNotificationsForSelectedTenant(tenantProfile) {
  // Selected tenant notification table should show personal and building rows
  const tenantId = tenantProfile.id
  const buildingId = tenantProfile.building_id

  // Start with personal notifications for this tenant
  let visibilityFilter = `and(scope.eq.personal,tenant_id.eq.${tenantId})`

  // Add building notifications for the tenant building
  if (buildingId) {
    visibilityFilter += `,and(scope.eq.building,building_id.eq.${buildingId})`
  }

  // Add all-buildings notifications
  visibilityFilter += ',and(scope.eq.building,target_all_buildings.eq.true)'

  // Manager can see hidden and visible rows, but the table still displays visibility status
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .or(visibilityFilter)
    .order('created_at', { ascending: false })

  // Return notification rows using the project convention
  return { notifications: data || [], error }
}

// Function to create a personal notification for the selected tenant
export async function createTenantNotification({ tenant, currentUser, formValues }) {
  const publication = publicationValues(formValues)
  if (publication.error) return { error: publication.error }
  // Insert title/message/type plus automatic personal scope and selected tenant id
  const { error } = await supabase.from('notifications').insert({
    title: formValues.title.trim(),
    message: formValues.message.trim(),
    notification_type: formValues.notificationType,
    scope: 'personal',
    tenant_id: tenant.id,
    building_id: null,
    target_all_buildings: false,
    created_by: currentUser.id,
    ...publication.values,
  })

  // Return create result
  return { error }
}

// Function to edit an existing selected tenant notification
export async function updateTenantNotification({ notificationId, tenantId, formValues }) {
  const publication = publicationValues(formValues)
  if (publication.error) return { error: publication.error }
  // Managers can update notification content but keep scope and tenant identity stable
  const { error } = await supabase
    .from('notifications')
    .update({
      title: formValues.title.trim(),
      message: formValues.message.trim(),
      notification_type: formValues.notificationType,
      ...publication.values,
      updated_at: new Date().toISOString(),
    })
    .eq('id', notificationId)
    .eq('scope', 'personal')
    .eq('tenant_id', tenantId)

  // Return update result
  return { error }
}

// Function to edit any communication center notification by id
export async function updateCommunicationNotification({ notificationId, formValues }) {
  const publication = publicationValues(formValues)
  if (publication.error) return { error: publication.error }
  // Communication Center can edit personal or building notification content
  const { error } = await supabase
    .from('notifications')
    .update({
      title: formValues.title.trim(),
      message: formValues.message.trim(),
      notification_type: formValues.notificationType,
      ...publication.values,
      updated_at: new Date().toISOString(),
    })
    .eq('id', notificationId)

  // Return update result
  return { error }
}

// Function to delete a selected tenant notification
export async function deleteTenantNotification(notificationId) {
  // Delete notification content; notification_reads rows cascade through the database
  const { error } = await supabase
    .from('notifications')
    .delete()
    .eq('id', notificationId)

  // Return delete result
  return { error }
}

// Function to load personal and building notifications visible to the current tenant
export async function getVisibleNotificationsForCurrentTenant(currentProfile, { limit } = {}) {
  // Tenant id comes from Redux profile
  const tenantId = currentProfile.id

  // Building id comes from tenant profile and may be blank for incomplete profiles
  const buildingId = currentProfile.building_id

  // Build a secure UI query; Supabase RLS still enforces real access
  let visibilityFilter = `and(scope.eq.personal,tenant_id.eq.${tenantId})`

  // Add building scope only when the tenant profile has a building id
  if (buildingId) {
    visibilityFilter += `,and(scope.eq.building,building_id.eq.${buildingId})`
  }

  // Allow All Buildings notifications through RLS-backed query
  visibilityFilter += ',and(scope.eq.building,target_all_buildings.eq.true)'

  // Load notifications the tenant is allowed to see
  let query = supabase
    .from('notifications')
    .select('*')
    .eq('visible_to_tenant', true)
    .or(visibilityFilter)
    .order('created_at', { ascending: false })

  // The header preview requests only five; the full page keeps its existing behaviour.
  if (limit) query = query.limit(limit)
  const { data: notifications, error } = await query

  // Stop if notifications could not load
  if (error) {
    return { notifications: [], error }
  }

  // Store ids so we can load per-tenant read status
  const notificationIds = notifications.map((notification) => notification.id)

  // Return early when there are no notifications
  if (notificationIds.length === 0) {
    return { notifications: [], error: null }
  }

  // Read status join is done in a second query to keep the code beginner-friendly
  const { data: reads, error: readsError } = await supabase
    .from('notification_reads')
    .select('notification_id, read_at')
    .eq('tenant_id', tenantId)
    .in('notification_id', notificationIds)

  // Stop if read status could not load
  if (readsError) {
    return { notifications: [], error: readsError }
  }

  // Build a quick lookup object for read status
  const readMap = new Map(
    reads.map((readRow) => [readRow.notification_id, readRow.read_at]),
  )

  // Merge read status into every notification row
  const notificationsWithReadStatus = notifications.map((notification) => ({
    ...notification,
    is_read: readMap.has(notification.id),
    read_at: readMap.get(notification.id) || null,
  }))

  // Return visible notifications with read/unread state
  return { notifications: notificationsWithReadStatus, error: null }
}

// Function to create building notification
export async function createBuildingNotification({ currentUser, formValues }) {
  const publication = publicationValues(formValues)
  if (publication.error) return { error: publication.error }
  // Allow manager to target all buildings with one notification row
  const isAllBuildings = formValues.targetBuilding === 'all'

  // Create building notification metadata
  const { error } = await supabase.from('notifications').insert({
    title: formValues.title.trim(),
    message: formValues.message.trim(),
    notification_type: formValues.notificationType,
    scope: 'building',
    tenant_id: null,
    building_id: isAllBuildings ? null : formValues.targetBuilding,
    target_all_buildings: isAllBuildings,
    created_by: currentUser.id,
    ...publication.values,
  })

  // Return create result
  return { error }
}

// Function to mark one notification as read for the current tenant
export async function markNotificationAsRead({ notificationId, tenantId }) {
  // Store per-tenant read status in notification_reads
  const { error } = await supabase.from('notification_reads').upsert(
    {
      notification_id: notificationId,
      tenant_id: tenantId,
      read_at: new Date().toISOString(),
    },
    {
      onConflict: 'notification_id,tenant_id',
    },
  )

  // Return read update result
  return { error }
}

// Function to mark every loaded notification as read for the current tenant
export async function markAllNotificationsAsRead({ notifications, tenantId }) {
  // Only unread notifications need new read rows
  const unreadNotifications = notifications.filter((notification) => !notification.is_read)

  // Nothing to save when all notifications are already read
  if (unreadNotifications.length === 0) {
    return { error: null }
  }

  // Build rows for all unread notifications
  const readRows = unreadNotifications.map((notification) => ({
    notification_id: notification.id,
    tenant_id: tenantId,
    read_at: new Date().toISOString(),
  }))

  // Store per-tenant read rows with upsert so duplicates are safe
  const { error } = await supabase.from('notification_reads').upsert(readRows, {
    onConflict: 'notification_id,tenant_id',
  })

  // Return bulk read result
  return { error }
}

// Function to count unread notifications for a tenant when needed later
export async function getUnreadNotificationCount(currentProfile) {
  // Load visible notifications and count unread rows locally
  const { notifications, error } = await getVisibleNotificationsForCurrentTenant(
    currentProfile,
  )

  // Return zero with the error if loading failed
  if (error) {
    return { count: 0, error }
  }

  // Count notifications without a read row for this tenant
  const count = notifications.filter((notification) => !notification.is_read).length

  // Return unread count
  return { count, error: null }
}
