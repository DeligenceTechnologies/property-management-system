// Import the shared Supabase client
import { supabase } from './supabaseClient'

// Read the Make.com webhook URL from Vite environment variables
const maintenanceWebhookUrl = import.meta.env.VITE_MAINTENANCE_WEBHOOK_URL

// List of categories shown in the complaint form
export const MAINTENANCE_CATEGORIES = [
  'Electrical',
  'Elevator',
  'HVAC',
  'Other',
  'Pests',
  'Plumbing',
  'Security',
  'Structural',
]

// List of urgency options shown in the complaint form
export const MAINTENANCE_URGENCIES = ['Low', 'Medium', 'High']

// List of common locations shown in the complaint form
export const MAINTENANCE_LOCATIONS = [
  'Kitchen',
  'Bathroom',
  'Bedroom',
  'Living Room',
  'Balcony',
  'Parking',
  'Basement',
  'Elevator',
  'Common Area',
  'Other',
]

// Convert database status text into a simple UI status
export function getMaintenanceDisplayStatus(status) {
  // Completed rows are shown as completed
  if (String(status || '').toUpperCase() === 'COMPLETED') {
    return 'Completed'
  }

  // Every other status is treated as pending for now
  return 'Pending'
}

// Convert one Final_decision row into a clean object for React
function mapMaintenanceDecision(row) {
  // Return one normalized maintenance row
  return {
    requestId: row.request_id || '',
    tenantId: row.tenant_id || '',
    tenantName: row.tenant_name || '',
    email: row.email || '',
    phone: row.phone || '',
    buildingId: row.building_id || '',
    flatNumber: row.Flat_no || '',
    category: row.category || '',
    urgency: row.urgency || '',
    status: row.status || row.check || '',
    displayStatus: getMaintenanceDisplayStatus(row.status || row.check),
    contractorId: row.contractor_id || '',
    contractorName: row.contractor_name || '',
    estimatedCost: row.estimated_cost || '',
    resolutionHours: row.resolution_hours || '',
    check: row.check || '',
    timestamp: row.timestamp || '',
  }
}

// Convert one manager approval row into a clean object for React
function mapManagerApproval(row) {
  // Return one normalized approval row
  return {
    timestamp: row.Timestamp || '',
    requestId: row.request_id || '',
    category: row.category || '',
    urgency: row.urgency || '',
    estimatedCost: row.estimated_cost || '',
    confidence: row.confidence || '',
    reasonOfEscalate: row.reason_of_escalate || '',
    qualityGate: row.quality_gate || '',
    complaint: row.complaint || '',
    buildingId: row.buildingid || '',
    tenantName: row.tenant_name || '',
    slaHours: row.sla_hours || '',
    tenantEmail: row['Tenant email'] || '',
    decision: row.decision_1 || '',
    checks: row.checks || '',
    tenantId: row.tenant_id || '',
  }
}

// Send the complaint form data to Make.com
export async function submitMaintenanceComplaint({ currentProfile, formValues }) {
  // Stop if the webhook URL is not configured
  if (!maintenanceWebhookUrl) {
    return {
      data: null,
      error: new Error('Maintenance webhook URL is not configured.'),
    }
  }

  // Build the payload Make.com will receive
  const payload = {
    name: currentProfile.full_name,
    flatno: currentProfile.flat_number,
    phone_no: currentProfile.phone,
    floorno: currentProfile.floor,
    tenant_id: currentProfile.id,
    tenant_name: currentProfile.full_name,
    email: currentProfile.email,
    phone: currentProfile.phone,
    building_id: currentProfile.building_id,
    floor: currentProfile.floor,
    Flat_no: currentProfile.flat_number,
    category: formValues.category,
    urgency: formValues.urgency,
    location: formValues.location,
    complaint: formValues.complaint,
    submitted_at: new Date().toISOString(),
  }

  try {
    // Send the data as JSON to Make.com
    const response = await fetch(maintenanceWebhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    })

    // Read the response as text first so non-JSON responses do not crash the app
    const responseText = await response.text()

    // Try to parse JSON only when Make.com returned a JSON body
    let responseData = {}
    try {
      responseData = responseText ? JSON.parse(responseText) : {}
    } catch {
      responseData = { message: responseText }
    }

    // Stop if Make.com returned an error response
    if (!response.ok) {
      return {
        data: responseData,
        error: new Error(responseData?.message || 'Complaint webhook request failed.'),
      }
    }

    // Return Make.com response to the page
    return {
      data: {
        ...responseData,
        request_id:
          responseData.request_id ||
          responseData.requestId ||
          responseData.data?.request_id ||
          responseData.data?.requestId ||
          '',
        status:
          responseData.status ||
          responseData.data?.status ||
          'Pending',
      },
      error: null,
    }
  } catch (error) {
    // Return network/CORS errors in a clean shape
    return {
      data: null,
      error,
    }
  }
}

// Load all complaint decisions for the currently logged-in tenant
export async function getMaintenanceDecisionsForTenant(tenantId) {
  // Read only rows that match the current tenant id
  const { data, error } = await supabase
    .from('Final_decision')
    .select('*')
    .eq('tenant_id', tenantId)
    .order('timestamp', { ascending: false })

  // Return error if Supabase fails or RLS blocks the rows
  if (error) {
    return {
      complaints: [],
      error,
    }
  }

  // Normalize database rows for the React page
  return {
    complaints: (data || []).map(mapMaintenanceDecision),
    error: null,
  }
}

// Load all tenant complaint decisions for the manager complaints page
export async function getAllMaintenanceDecisionsForManager() {
  // Managers read all Final_decision rows; RLS must allow manager select access
  const { data, error } = await supabase
    .from('Final_decision')
    .select('*')
    .order('timestamp', { ascending: false })

  // Return error if Supabase blocks or fails
  if (error) {
    return {
      complaints: [],
      error,
    }
  }

  // Normalize rows for React
  return {
    complaints: (data || []).map(mapMaintenanceDecision),
    error: null,
  }
}

// Load rows that need manager approval from MANAGER_APPROVAL(escalate)
export async function getManagerApprovalComplaints() {
  // Read manager approval table; table name includes parentheses, so keep exact name
  const { data, error } = await supabase
    .from('MANAGER_APPROVAL(escalate)')
    .select('*')
    .order('Timestamp', { ascending: false })

  // Return error if Supabase blocks or fails
  if (error) {
    return {
      approvals: [],
      error,
    }
  }

  // Normalize rows for React
  return {
    approvals: (data || []).map(mapManagerApproval),
    error: null,
  }
}

// Update manager approval decision for one request
export async function updateManagerApprovalDecision({ requestId, approved }) {
  // Approved rows continue with PENDING checks; disapproved rows are marked rejected
  const updates = approved
    ? {
        decision_1: 'Yes',
        checks: 'PENDING',
      }
    : {
        decision_1: 'No',
        checks: 'DISAPPROVED',
      }

  // Update by request id so only that complaint changes
  const { error } = await supabase
    .from('MANAGER_APPROVAL(escalate)')
    .update(updates)
    .eq('request_id', requestId)

  // Return standard service shape
  return {
    error,
  }
}
