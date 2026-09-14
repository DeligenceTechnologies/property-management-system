import { publicationValues } from './publicationSchedule'
// Import the shared Supabase client
import { supabase } from './supabaseClient'

// Storage bucket name used by both tenant and manager document pages
const DOCUMENT_BUCKET = 'documents'

// Function to fill tenant property columns for building-wide display rows
function addTenantPropertyDetailsToBuildingDocuments(documents, tenantProfile) {
  // Building documents store building-level data, so tenant table display can use tenant profile details
  return documents.map((document) => {
    // Personal documents already store their own building, floor, and flat metadata
    if (document.scope !== 'building') {
      return document
    }

    // Return building document with display-friendly tenant property details
    return {
      ...document,
      building_id: document.building_id || tenantProfile.building_id || null,
      floor: document.floor || tenantProfile.floor || null,
      flat_number: document.flat_number || tenantProfile.flat_number || null,
    }
  })
}

// Function to get the currently logged-in user from Supabase Auth
export async function getCurrentUser() {
  // async/await lets us wait for Supabase before moving to the next line
  const { data, error } = await supabase.auth.getUser()

  // Return both user and error so the page can decide what to do
  return { user: data?.user, error }
}

// Function to get profile details for one user
export async function getProfile(userId) {
  // The profiles table stores app data like role and full name
  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, role')
    .eq('id', userId)
    .single()

  // Return profile data to the component
  return { profile: data, error }
}

// Function to get all tenant profiles for manager filters and upload dropdowns
export async function getTenantProfiles() {
  // Managers need this list to upload or filter documents by tenant.
  // This RPC is recommended because it safely returns tenant names for managers.
  const { data: rpcData, error: rpcError } = await supabase.rpc(
    'get_tenant_profiles_for_manager',
  )

  // If the RPC exists and works, use that result for the dropdowns.
  if (!rpcError) {
    return { tenants: rpcData || [], error: null }
  }

  // Fallback for projects that have not created the RPC yet.
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('role', 'tenant')
    .order('full_name', { ascending: true })

  // Return an empty array if Supabase gives no rows
  return { tenants: data || [], error }
}

// Function to fetch tenant documents
export async function getTenantDocuments(tenantId) {
  // This legacy function keeps existing personal tenant documents working
  const { data, error } = await supabase
    .from('documents')
    .select('*')
    .eq('tenant_id', tenantId)
    .or(`uploaded_by.eq.${tenantId},visible_to_tenant.eq.true`)
    .order('uploaded_at', { ascending: false })

  // Return documents to the page
  return { documents: data || [], error }
}

// Function to fetch personal and building documents visible to current tenant
export async function getVisibleDocumentsForCurrentTenant(currentProfile) {
  // Read building id from logged-in tenant profile
  const tenantId = currentProfile.id
  const buildingId = currentProfile.building_id

  // Start with personal documents for this tenant
  let visibilityFilter = `and(scope.eq.personal,tenant_id.eq.${tenantId})`

  // Add building documents for this tenant's building
  if (buildingId) {
    visibilityFilter += `,and(scope.eq.building,building_id.eq.${buildingId})`
  }

  // Allow All Buildings data through frontend query; RLS also enforces this
  visibilityFilter += ',and(scope.eq.building,target_all_buildings.eq.true)'

  // Load only visible tenant documents
  const { data, error } = await supabase
    .from('documents')
    .select('*')
    .eq('visible_to_tenant', true)
    .or(visibilityFilter)
    .order('uploaded_at', { ascending: false })

  // Add tenant property display details for building-wide documents
  const documents = addTenantPropertyDetailsToBuildingDocuments(data || [], currentProfile)

  // Return visible documents
  return { documents, error }
}

// Function to fetch all documents for one tenant selected by a manager
export async function getDocumentsForSelectedTenant(tenantProfile) {
  // Manager tenant details page needs personal, building, and all-building rows for this tenant
  const tenantId = tenantProfile.id
  const buildingId = tenantProfile.building_id

  // Start with personal documents for the selected tenant
  let visibilityFilter = `and(scope.eq.personal,tenant_id.eq.${tenantId})`

  // Add building-level documents for the tenant building
  if (buildingId) {
    visibilityFilter += `,and(scope.eq.building,building_id.eq.${buildingId})`
  }

  // Add all-buildings documents
  visibilityFilter += ',and(scope.eq.building,target_all_buildings.eq.true)'

  // Manager can see hidden and visible rows, but the table still displays visibility status
  const { data, error } = await supabase
    .from('documents')
    .select('*')
    .or(visibilityFilter)
    .order('uploaded_at', { ascending: false })

  // Add selected tenant property details for building-wide display rows
  const documents = addTenantPropertyDetailsToBuildingDocuments(data || [], tenantProfile)

  // Return documents to the selected tenant details page
  return { documents, error }
}

// Function to fetch manager documents with optional filters
export async function getManagerDocuments(filters) {
  // Start a Supabase query for all documents
  let query = supabase.from('documents').select('*')

  // Filter by tenant when manager chooses one tenant
  if (filters.tenantId) {
    query = query.eq('tenant_id', filters.tenantId)
  }

  // Filter by building text
  if (filters.buildingId) {
    query = query.ilike('building_id', `%${filters.buildingId}%`)
  }

  // Filter by floor text
  if (filters.floor) {
    query = query.ilike('floor', `%${filters.floor}%`)
  }

  // Filter by flat number text
  if (filters.flatNumber) {
    query = query.ilike('flat_number', `%${filters.flatNumber}%`)
  }

  // Filter by document type
  if (filters.documentType) {
    query = query.eq('document_type', filters.documentType)
  }

  // Filter by upload date
  if (filters.uploadDate) {
    const startDate = `${filters.uploadDate}T00:00:00`
    const endDate = `${filters.uploadDate}T23:59:59`
    query = query.gte('uploaded_at', startDate).lte('uploaded_at', endDate)
  }

  // Always show latest documents first
  const { data, error } = await query.order('uploaded_at', { ascending: false })

  // Return documents to the manager page
  return { documents: data || [], error }
}

// Function to upload one file and save metadata in the documents table
export async function uploadDocument({
  file,
  formValues,
  currentUser,
  currentProfile,
  tenantProfiles = [],
}) {
  const publication = publicationValues(formValues)
  if (publication.error) return { error: publication.error }
  // Tenant id decides which tenant owns this document
  const tenantId = formValues.tenantId || currentUser.id

  // Manager uploads use the selected tenant profile for property details
  const selectedTenantProfile = tenantProfiles.find((tenant) => tenant.id === tenantId)

  // Tenant uploads use the logged-in Redux profile for property details
  const propertyProfile = selectedTenantProfile || currentProfile

  // Keep storage files organized by tenant folder
  const safeFileName = file.name.replaceAll(' ', '-')
  const storagePath = publication.values.scheduled_at
    ? `scheduled-documents/${crypto.randomUUID()}/${safeFileName}`
    : `${tenantId}/${Date.now()}-${safeFileName}`

  // Upload actual file bytes to Supabase Storage
  const { error: uploadError } = await supabase.storage
    .from(DOCUMENT_BUCKET)
    .upload(storagePath, file)

  // Stop if the file failed to upload
  if (uploadError) {
    return { error: uploadError }
  }

  // Save searchable metadata in the database
  const { error: insertError } = await supabase.from('documents').insert({
    tenant_id: tenantId,
    uploaded_by: currentUser.id,
    uploaded_by_name: currentProfile.full_name || currentUser.email,
    document_name: formValues.documentName || file.name,
    document_type: formValues.documentType,
    scope: 'personal',
    target_all_buildings: false,
    document_date: formValues.documentDate || null,
    ...publication.values,
    storage_path: storagePath,
    file_size: file.size,
    building_id: propertyProfile.building_id,
    floor: propertyProfile.floor,
    flat_number: propertyProfile.flat_number,
    status: 'active',
  })

  // Return insert error if metadata could not be saved
  if (insertError) {
    return { error: insertError }
  }

  // Return success when both storage and database are complete
  return { error: null }
}

// Function to upload a manager document for one selected tenant
export async function uploadDocumentForSelectedTenant({
  file,
  formValues,
  currentUser,
  currentProfile,
  tenantProfile,
}) {
  const publication = publicationValues(formValues)
  if (publication.error) return { error: publication.error }
  // Selected tenant comes from the dynamic route, not a dropdown
  const tenantId = tenantProfile.id

  // Keep storage files organized by tenant folder
  const safeFileName = file.name.replaceAll(' ', '-')
  const storagePath = publication.values.scheduled_at
    ? `scheduled-documents/${crypto.randomUUID()}/${safeFileName}`
    : `${tenantId}/${Date.now()}-${safeFileName}`

  // Upload actual file bytes to Supabase Storage
  const { error: uploadError } = await supabase.storage
    .from(DOCUMENT_BUCKET)
    .upload(storagePath, file)

  // Stop if the file failed to upload
  if (uploadError) {
    return { error: uploadError }
  }

  // Save metadata for the selected tenant
  const { error: insertError } = await supabase.from('documents').insert({
    tenant_id: tenantId,
    uploaded_by: currentUser.id,
    uploaded_by_name: currentProfile.full_name || currentUser.email,
    document_name: formValues.documentName || file.name,
    document_type: formValues.documentType,
    scope: 'personal',
    target_all_buildings: false,
    ...publication.values,
    storage_path: storagePath,
    file_size: file.size,
    building_id: tenantProfile.building_id,
    floor: tenantProfile.floor,
    flat_number: tenantProfile.flat_number,
    status: 'active',
  })

  // If metadata insert fails, remove uploaded file so storage does not keep an orphan
  if (insertError) {
    await supabase.storage.from(DOCUMENT_BUCKET).remove([storagePath])
    return { error: insertError }
  }

  // Return success after storage and table insert
  return { error: null }
}

// Function to upload building document
export async function uploadBuildingDocument({ file, formValues, currentUser, currentProfile }) {
  const publication = publicationValues(formValues)
  if (publication.error) return { error: publication.error }
  // Allow manager to target all buildings with one metadata row
  const isAllBuildings = formValues.targetBuilding === 'all'
  const buildingId = isAllBuildings ? null : formValues.targetBuilding

  // Keep building documents in a separate storage folder
  const safeFileName = file.name.replaceAll(' ', '-')
  const storageFolder = isAllBuildings ? 'all-buildings' : `building-${buildingId}`
  const storagePath = publication.values.scheduled_at
    ? `scheduled-documents/${crypto.randomUUID()}/${safeFileName}`
    : `building-documents/${storageFolder}/${Date.now()}-${safeFileName}`

  // Upload actual file bytes to Supabase Storage
  const { error: uploadError } = await supabase.storage
    .from(DOCUMENT_BUCKET)
    .upload(storagePath, file)

  // Stop if file upload fails
  if (uploadError) {
    return { error: uploadError }
  }

  // Save building document metadata
  const { error: insertError } = await supabase.from('documents').insert({
    tenant_id: null,
    uploaded_by: currentUser.id,
    uploaded_by_name: currentProfile.full_name || currentUser.email,
    document_name: formValues.documentName.trim(),
    document_type: formValues.documentType,
    scope: 'building',
    building_id: buildingId,
    floor: null,
    flat_number: null,
    target_all_buildings: isAllBuildings,
    ...publication.values,
    storage_path: storagePath,
    file_size: file.size,
    status: 'active',
  })

  // Remove uploaded file if metadata insert fails
  if (insertError) {
    await supabase.storage.from(DOCUMENT_BUCKET).remove([storagePath])
    return { error: insertError }
  }

  // Return success after storage and metadata are saved
  return { error: null }
}

// Function to update whether tenants can see a manager-uploaded document
export async function changeDocumentVisibility(documentId, visibleToTenant) {
  // Boolean values should be saved as true/false, not text
  const { error } = await supabase
    .from('documents')
    .update({ visible_to_tenant: visibleToTenant, scheduled_at: null })
    .eq('id', documentId)

  // Return update result
  return { error }
}

// Function to update document metadata from Communication Center
export async function updateDocumentMetadata({ documentId, formValues }) {
  const publication = publicationValues(formValues)
  if (publication.error) return { error: publication.error }
  // Managers can edit document display fields without replacing the stored file
  const { error } = await supabase
    .from('documents')
    .update({
      document_name: formValues.documentName.trim(),
      document_type: formValues.documentType,
      ...publication.values,
    })
    .eq('id', documentId)

  // Return update result
  return { error }
}

// Function to replace an existing document file
export async function replaceDocumentFile({ document, file }) {
  // Create a new unique path inside the same tenant folder
  const safeFileName = file.name.replaceAll(' ', '-')
  const buildingFolder = document.target_all_buildings
    ? 'all-buildings'
    : `building-${document.building_id}`
  const storageFolder =
    document.scope === 'building'
      ? `building-documents/${buildingFolder}`
      : document.tenant_id
  const storagePath = document.scheduled_at
    ? `scheduled-documents/${crypto.randomUUID()}/${safeFileName}`
    : `${storageFolder}/${Date.now()}-${safeFileName}`

  // Upload the new replacement file
  const { error: uploadError } = await supabase.storage
    .from(DOCUMENT_BUCKET)
    .upload(storagePath, file)

  // Stop if replacement upload fails
  if (uploadError) {
    return { error: uploadError }
  }

  // Update metadata to point to the new storage path
  const { error: updateError } = await supabase
    .from('documents')
    .update({
      storage_path: storagePath,
      file_size: file.size,
      uploaded_at: new Date().toISOString(),
    })
    .eq('id', document.id)

  // Delete the old file after database now points to the new file
  if (!updateError) {
    await supabase.storage.from(DOCUMENT_BUCKET).remove([document.storage_path])
  }

  // Return update result
  return { error: updateError }
}

// Function to create a temporary download link
export async function downloadDocument(document) {
  // A signed URL lets users download from a private bucket for a limited time
  const { data, error } = await supabase.storage
    .from(DOCUMENT_BUCKET)
    .createSignedUrl(document.storage_path, 60)

  // Stop if Supabase cannot create a signed URL
  if (error) {
    return {
      error: new Error(
        `File not found in Supabase Storage. Missing path: ${document.storage_path}`,
      ),
    }
  }

  // Open signed URL in a new browser tab
  window.open(data.signedUrl, '_blank', 'noopener,noreferrer')

  // Return success
  return { error: null }
}

// Function to delete a document record and its storage file
export async function deleteDocument(document) {
  // Delete metadata from the documents table
  const { error: deleteRowError } = await supabase
    .from('documents')
    .delete()
    .eq('id', document.id)

  // Stop if database delete fails
  if (deleteRowError) {
    return { error: deleteRowError }
  }

  // Delete actual file from Supabase Storage
  const { error: deleteFileError } = await supabase.storage
    .from(DOCUMENT_BUCKET)
    .remove([document.storage_path])

  // Return storage delete result
  return { error: deleteFileError }
}
