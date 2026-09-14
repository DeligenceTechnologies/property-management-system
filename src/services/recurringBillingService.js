// Import the shared Supabase client
import { supabase } from './supabaseClient'

// Keep the allowed categories in one place for the recurring-bill form
export const RECURRING_BILL_CATEGORIES = [
  'Rent',
  'Water',
  'Electricity',
  'Maintenance',
  'Parking',
  'Amenity',
  'Late Fee',
  'Other',
]

// Load all schedules that a manager is allowed to see
export async function getBillingSchedules() {
  const { data, error } = await supabase
    .from('billing_schedules')
    .select('*')
    .order('created_at', { ascending: false })

  return { schedules: data || [], error }
}

// Convert the React form values into the database column names
function buildScheduleValues(formValues, managerId) {
  return {
    target_type: formValues.targetType,
    tenant_id: formValues.targetType === 'tenant' ? formValues.tenantId : null,
    building_id: formValues.targetType === 'property' ? formValues.buildingId : null,
    category: formValues.category,
    description: formValues.description.trim() || null,
    amount: Number(formValues.amount),
    currency: 'CAD',
    frequency: 'monthly',
    bill_day: Number(formValues.billDay),
    due_day: Number(formValues.dueDay),
    start_date: formValues.startDate,
    end_date: formValues.endDate || null,
    created_by: managerId,
  }
}

// Create one monthly billing schedule
export async function createBillingSchedule({ formValues, managerId }) {
  const { error } = await supabase
    .from('billing_schedules')
    .insert(buildScheduleValues(formValues, managerId))

  return { error }
}

// Update the editable parts of a schedule; generated dues are not changed
export async function updateBillingSchedule({ scheduleId, formValues, managerId }) {
  const scheduleValues = buildScheduleValues(formValues, managerId)
  delete scheduleValues.created_by

  const { error } = await supabase
    .from('billing_schedules')
    .update(scheduleValues)
    .eq('id', scheduleId)

  return { error }
}

// Pause, resume, or permanently end one schedule
export async function updateBillingScheduleStatus({ scheduleId, status }) {
  const { error } = await supabase
    .from('billing_schedules')
    .update({ status })
    .eq('id', scheduleId)

  return { error }
}

