// Import shared Supabase client for building activity queries
import { supabase } from './supabaseClient'

// Static building configuration for first version
const STATIC_BUILDINGS = [
  {
    id: 'A',
    name: 'Building A',
  },
  {
    id: 'B',
    name: 'Building B',
  },
  {
    id: 'C',
    name: 'Building C',
  },
  {
    id: 'D',
    name: 'Building D',
  },
]

// Function to load buildings for the manager page
export async function getBuildings() {
  // Later this can become a Supabase query without changing manager pages
  return { buildings: STATIC_BUILDINGS, error: null }
}

// Function to load optional recent building activity
export async function getBuildingActivity({ buildingId, categoryType }) {
  // Activity filters are optional; the page can call this with all/all
  const hasActiveFilter = buildingId !== 'all' || categoryType !== 'all'

  // Start building documents query
  let documentQuery = supabase
    .from('documents')
    .select('id, document_name, document_type, building_id, target_all_buildings, uploaded_at')
    .eq('scope', 'building')

  // Start building notifications query
  let notificationQuery = supabase
    .from('notifications')
    .select('id, title, notification_type, building_id, target_all_buildings, created_at')
    .eq('scope', 'building')

  // Filter by one building when a specific building is selected later
  if (buildingId !== 'all') {
    documentQuery = documentQuery.or(
      `building_id.eq.${buildingId},target_all_buildings.eq.true`,
    )
    notificationQuery = notificationQuery.or(
      `building_id.eq.${buildingId},target_all_buildings.eq.true`,
    )
  }

  // Filter by document or notification type when a category is selected later
  if (categoryType !== 'all') {
    documentQuery = documentQuery.eq('document_type', categoryType)
    notificationQuery = notificationQuery.eq('notification_type', categoryType)
  }

  // Load building documents and notifications in parallel
  const [
    { data: documentRows, error: documentError },
    { data: notificationRows, error: notificationError },
  ] = await Promise.all([
    documentQuery.order('uploaded_at', { ascending: false }).limit(10),
    notificationQuery.order('created_at', { ascending: false }).limit(10),
  ])

  // Return the first Supabase error if either query fails
  if (documentError || notificationError) {
    return {
      activity: [],
      hasActiveFilter,
      error: documentError || notificationError,
    }
  }

  // Convert document rows into shared activity rows
  const documentActivity = (documentRows || []).map((document) => ({
    id: `document-${document.id}`,
    building: document.target_all_buildings
      ? 'All Buildings'
      : `Building ${document.building_id}`,
    title: document.document_name,
    scope: 'Building',
    type: document.document_type,
    createdDate: document.uploaded_at
      ? new Date(document.uploaded_at).toLocaleDateString()
      : '-',
    createdAt: document.uploaded_at,
    kind: 'Document',
  }))

  // Convert notification rows into shared activity rows
  const notificationActivity = (notificationRows || []).map((notification) => ({
    id: `notification-${notification.id}`,
    building: notification.target_all_buildings
      ? 'All Buildings'
      : `Building ${notification.building_id}`,
    title: notification.title,
    scope: 'Building',
    type: notification.notification_type,
    createdDate: notification.created_at
      ? new Date(notification.created_at).toLocaleDateString()
      : '-',
    createdAt: notification.created_at,
    kind: 'Notification',
  }))

  // Combine, sort, and keep the most recent 10 rows
  const activity = [...documentActivity, ...notificationActivity]
    .sort((firstItem, secondItem) => {
      const firstDate = new Date(firstItem.createdAt || 0).getTime()
      const secondDate = new Date(secondItem.createdAt || 0).getTime()

      return secondDate - firstDate
    })
    .slice(0, 10)

  // Return real activity with filter awareness
  return {
    activity,
    hasActiveFilter,
    error: null,
  }
}

// Function to load all manager communication activity in one feed
export async function getCommunicationActivity() {
  // Load recent documents and notifications across personal and building scopes
  const [
    { data: documentRows, error: documentError },
    { data: notificationRows, error: notificationError },
  ] = await Promise.all([
    recentAndScheduled('documents', 'uploaded_at'),
    recentAndScheduled('notifications', 'created_at'),
  ])

  // Return the first Supabase error if either query fails
  if (documentError || notificationError) {
    return {
      activity: [],
      error: documentError || notificationError,
    }
  }

  // Helper converts database scope columns into a readable UI label
  const getScopeLabel = (item) => {
    if (item.scope === 'building' && item.target_all_buildings) {
      return 'All Buildings'
    }

    if (item.scope === 'building') {
      return `Building ${item.building_id || '-'}`
    }

    return 'Specific Tenant'
  }

  // Convert document rows into shared activity rows
  const documentActivity = (documentRows || []).map((document) => ({
    id: `document-${document.id}`,
    recordId: document.id,
    scope: getScopeLabel(document),
    title: document.document_name,
    type: document.document_type,
    createdDate: document.uploaded_at
      ? new Date(document.uploaded_at).toLocaleDateString()
      : '-',
    createdAt: document.uploaded_at,
    kind: 'Document',
    raw: document,
  }))

  // Convert notification rows into shared activity rows
  const notificationActivity = (notificationRows || []).map((notification) => ({
    id: `notification-${notification.id}`,
    recordId: notification.id,
    scope: getScopeLabel(notification),
    title: notification.title,
    type: notification.notification_type,
    createdDate: notification.created_at
      ? new Date(notification.created_at).toLocaleDateString()
      : '-',
    createdAt: notification.created_at,
    kind: 'Notification',
    raw: notification,
  }))

  // Combine recent history and scheduled items so pending deliveries remain editable.
  const activity = [...documentActivity, ...notificationActivity]
    .sort((firstItem, secondItem) => {
      const firstDate = new Date(firstItem.createdAt || 0).getTime()
      const secondDate = new Date(secondItem.createdAt || 0).getTime()

      return secondDate - firstDate
    })
  // Return combined communication activity
  return { activity, error: null }
}

// Export static list for dropdowns and reusable modal controls
export const BUILDING_OPTIONS = STATIC_BUILDINGS

// Retain the recent history and every scheduled item in the same Actions table.
async function recentAndScheduled(table, dateColumn) {
  const recent = await supabase.from(table).select('*').order(dateColumn, { ascending: false }).limit(10)
  if (recent.error) return recent
  const rows = new Map(recent.data.map((row) => [row.id, row]))
  for (let offset = 0; ; offset += 500) {
    const page = await supabase.from(table).select('*').not('scheduled_at', 'is', null)
      .order('id').range(offset, offset + 499)
    if (page.error) return page
    page.data.forEach((row) => rows.set(row.id, row))
    if (page.data.length < 500) break
  }
  return { data: [...rows.values()], error: null }
}
