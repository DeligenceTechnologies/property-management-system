// Import React hooks for loading data and managing the form
import { useEffect, useMemo, useState } from 'react'

// Import Navigate for role protection
import { Navigate } from 'react-router-dom'

// Import Redux selector for the logged-in manager
import { useSelector } from 'react-redux'

// Import icons used by the schedule page
import {
  Building2,
  CalendarClock,
  CirclePause,
  CirclePlay,
  Pencil,
  Plus,
  Save,
  UsersRound,
  X,
  XCircle,
} from 'lucide-react'

// Import the shared manager layout
import PortalLayout from '../../../components/layout/PortalLayout'

// Import tenant data for targets and schedule database functions
import { getTenantProfiles } from '../../../services/documentService'
import { formatCurrency, formatPaymentDate } from '../../../services/paymentService'
import {
  createBillingSchedule,
  getBillingSchedules,
  RECURRING_BILL_CATEGORIES,
  updateBillingSchedule,
  updateBillingScheduleStatus,
} from '../../../services/recurringBillingService'

// Return today's local date in the format used by an HTML date input
function getTodayDate() {
  const today = new Date()
  const timezoneOffset = today.getTimezoneOffset() * 60 * 1000
  return new Date(today.getTime() - timezoneOffset).toISOString().slice(0, 10)
}

// Create fresh form values for a new monthly schedule
function getEmptyFormValues() {
  return {
    targetType: 'tenant',
    tenantId: '',
    buildingId: '',
    category: 'Rent',
    description: '',
    amount: '',
    billDay: '1',
    dueDay: '5',
    startDate: getTodayDate(),
    endDate: '',
  }
}

// Small status badge shared by all schedule rows
function ScheduleStatusBadge({ status }) {
  const statusClasses = {
    active: 'bg-emerald-50 text-emerald-700',
    paused: 'bg-amber-50 text-amber-700',
    ended: 'bg-slate-100 text-slate-600',
  }

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-bold capitalize ${
        statusClasses[status] || statusClasses.ended
      }`}
    >
      {status}
    </span>
  )
}

// ManagerRecurringBills controls automatic monthly payment dues
function ManagerRecurringBills() {
  const {
    profile: currentProfile,
    loading: authLoading,
    sessionChecked,
    isAuthenticated,
  } = useSelector((state) => state.auth)

  const [tenants, setTenants] = useState([])
  const [schedules, setSchedules] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingScheduleId, setEditingScheduleId] = useState('')
  const [formValues, setFormValues] = useState(getEmptyFormValues)
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  // Load schedule rows and tenant choices together
  const loadPageData = async () => {
    setErrorMessage('')

    const [tenantResult, scheduleResult] = await Promise.all([
      getTenantProfiles(),
      getBillingSchedules(),
    ])

    if (tenantResult.error || scheduleResult.error) {
      setErrorMessage(
        tenantResult.error?.message ||
          scheduleResult.error?.message ||
          'Could not load recurring bills.',
      )
    }

    setTenants(tenantResult.tenants || [])
    setSchedules(scheduleResult.schedules || [])
    setIsLoading(false)
  }

  // Load data only after manager authentication is ready
  useEffect(() => {
    if (
      authLoading ||
      !sessionChecked ||
      !currentProfile ||
      currentProfile.role !== 'manager'
    ) {
      return
    }

    // This initial fetch intentionally updates the page after authentication is ready.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadPageData()
  }, [authLoading, currentProfile, sessionChecked])

  // Build a unique property list from tenant profiles
  const properties = useMemo(
    () =>
      [...new Set(tenants.map((tenant) => tenant.building_id).filter(Boolean))].sort(
        (first, second) => first.localeCompare(second, undefined, { numeric: true }),
      ),
    [tenants],
  )

  // Only active tenants will receive newly generated dues
  const activeTenants = useMemo(
    () =>
      tenants.filter(
        (tenant) => (tenant.account_status || 'active').toLowerCase() === 'active',
      ),
    [tenants],
  )

  // Show how many tenants the current target will affect
  const affectedTenantCount = useMemo(() => {
    if (formValues.targetType === 'tenant') {
      return activeTenants.some((tenant) => tenant.id === formValues.tenantId) ? 1 : 0
    }

    if (formValues.targetType === 'property') {
      return activeTenants.filter(
        (tenant) => tenant.building_id === formValues.buildingId,
      ).length
    }

    return activeTenants.length
  }, [activeTenants, formValues.buildingId, formValues.targetType, formValues.tenantId])

  const activeCount = schedules.filter((schedule) => schedule.status === 'active').length
  const pausedCount = schedules.filter((schedule) => schedule.status === 'paused').length

  // Store one controlled form field
  const handleFormChange = (fieldName, value) => {
    setFormValues((currentValues) => ({
      ...currentValues,
      [fieldName]: value,
    }))
  }

  // Open a clean form for a new schedule
  const openCreateForm = () => {
    setEditingScheduleId('')
    setFormValues(getEmptyFormValues())
    setErrorMessage('')
    setSuccessMessage('')
    setIsFormOpen(true)
  }

  // Fill the form with an existing schedule for future-bill edits
  const openEditForm = (schedule) => {
    setEditingScheduleId(schedule.id)
    setFormValues({
      targetType: schedule.target_type,
      tenantId: schedule.tenant_id || '',
      buildingId: schedule.building_id || '',
      category: schedule.category,
      description: schedule.description || '',
      amount: String(schedule.amount),
      billDay: String(schedule.bill_day),
      dueDay: String(schedule.due_day),
      startDate: schedule.start_date,
      endDate: schedule.end_date || '',
    })
    setErrorMessage('')
    setSuccessMessage('')
    setIsFormOpen(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // Close and reset the create/edit form
  const closeForm = () => {
    setIsFormOpen(false)
    setEditingScheduleId('')
    setFormValues(getEmptyFormValues())
  }

  // Check the form and then create or update the schedule
  const handleSaveSchedule = async (event) => {
    event.preventDefault()
    setErrorMessage('')
    setSuccessMessage('')

    if (
      !formValues.category ||
      !formValues.amount ||
      !formValues.startDate ||
      (formValues.targetType === 'tenant' && !formValues.tenantId) ||
      (formValues.targetType === 'property' && !formValues.buildingId)
    ) {
      setErrorMessage('Please complete all required fields.')
      return
    }

    if (Number(formValues.amount) <= 0) {
      setErrorMessage('Amount must be greater than 0.')
      return
    }

    if (
      Number(formValues.billDay) < 1 ||
      Number(formValues.billDay) > 31 ||
      Number(formValues.dueDay) < 1 ||
      Number(formValues.dueDay) > 31
    ) {
      setErrorMessage('Bill day and due day must be from 1 to 31.')
      return
    }

    if (formValues.endDate && formValues.endDate < formValues.startDate) {
      setErrorMessage('End date cannot be before the start date.')
      return
    }

    setIsSaving(true)

    const result = editingScheduleId
      ? await updateBillingSchedule({
          scheduleId: editingScheduleId,
          formValues,
          managerId: currentProfile.id,
        })
      : await createBillingSchedule({
          formValues,
          managerId: currentProfile.id,
        })

    if (result.error) {
      setErrorMessage(result.error.message)
      setIsSaving(false)
      return
    }

    const successText = editingScheduleId
      ? 'Recurring bill updated. Existing payment dues were not changed.'
      : 'Recurring bill created successfully.'

    closeForm()
    await loadPageData()
    setSuccessMessage(successText)
    setIsSaving(false)
  }

  // Pause, resume, or end future bill generation
  const handleStatusChange = async (schedule, status) => {
    if (
      status === 'ended' &&
      !window.confirm('End this recurring bill? It cannot be resumed later.')
    ) {
      return
    }

    setErrorMessage('')
    setSuccessMessage('')

    const { error } = await updateBillingScheduleStatus({
      scheduleId: schedule.id,
      status,
    })

    if (error) {
      setErrorMessage(error.message)
      return
    }

    await loadPageData()
    setSuccessMessage(
      status === 'paused'
        ? 'Recurring bill paused. Existing dues remain available.'
        : status === 'active'
          ? 'Recurring bill resumed. Paused months will be skipped.'
          : 'Recurring bill ended. Its history remains available.',
    )
  }

  // Convert target database fields into readable manager text
  const getTargetLabel = (schedule) => {
    if (schedule.target_type === 'all_properties') {
      return 'All properties'
    }

    if (schedule.target_type === 'property') {
      return `Property ${schedule.building_id}`
    }

    const tenant = tenants.find((item) => item.id === schedule.tenant_id)
    return tenant?.full_name || 'Specific tenant'
  }

  // Protect the page while Redux checks the current session
  if (authLoading || !sessionChecked) {
    return (
      <PortalLayout role="manager" title="Recurring Bills" userName={currentProfile?.full_name}>
        <p className="text-lg font-bold text-slate-900">Loading recurring bills...</p>
      </PortalLayout>
    )
  }

  if (!isAuthenticated || !currentProfile) {
    return <Navigate to="/" replace />
  }

  if (currentProfile.role !== 'manager') {
    return <Navigate to="/tenant" replace />
  }

  return (
    <PortalLayout
      role="manager"
      title="Recurring Bills"
      subtitle="Create monthly charges automatically for tenants and properties."
      userName={currentProfile.full_name}
    >
      <section className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-violet-700">
            Automatic Billing
          </p>
          <h1 className="mt-2 text-3xl font-bold text-slate-950">Monthly Bill Schedules</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            A schedule creates a normal payment due each month. Tenants still choose when to pay.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-violet-700 px-5 text-sm font-bold text-white shadow-lg shadow-violet-700/20 hover:bg-violet-800"
        >
          <Plus size={18} />
          Create Schedule
        </button>
      </section>

      {errorMessage && (
        <p className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">
          {errorMessage}
        </p>
      )}

      {successMessage && (
        <p className="mt-5 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">
          {successMessage}
        </p>
      )}

      <section className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Total Schedules</p>
          <p className="mt-2 text-2xl font-bold text-slate-950">{schedules.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Active</p>
          <p className="mt-2 text-2xl font-bold text-emerald-700">{activeCount}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Paused</p>
          <p className="mt-2 text-2xl font-bold text-amber-700">{pausedCount}</p>
        </div>
      </section>

      {isFormOpen && (
        <section className="mt-6 rounded-2xl border border-violet-100 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-slate-950">
                {editingScheduleId ? 'Edit Recurring Bill' : 'Create Recurring Bill'}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Changes apply to future bills only.
              </p>
            </div>
            <button
              type="button"
              aria-label="Close form"
              onClick={closeForm}
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
            >
              <X size={20} />
            </button>
          </div>

          <form onSubmit={handleSaveSchedule} className="mt-6">
            <fieldset>
              <legend className="text-sm font-bold text-slate-700">Who receives this bill? *</legend>
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                {[
                  { value: 'tenant', label: 'Specific tenant', icon: UsersRound },
                  { value: 'property', label: 'Specific property', icon: Building2 },
                  { value: 'all_properties', label: 'All properties', icon: CalendarClock },
                ].map((target) => {
                  const TargetIcon = target.icon
                  const isSelected = formValues.targetType === target.value

                  return (
                    <button
                      key={target.value}
                      type="button"
                      onClick={() => handleFormChange('targetType', target.value)}
                      className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm font-bold ${
                        isSelected
                          ? 'border-violet-600 bg-violet-50 text-violet-700'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <TargetIcon size={18} />
                      {target.label}
                    </button>
                  )
                })}
              </div>
            </fieldset>

            <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {formValues.targetType === 'tenant' && (
                <label>
                  <span className="text-sm font-semibold text-slate-700">Tenant *</span>
                  <select
                    value={formValues.tenantId}
                    onChange={(event) => handleFormChange('tenantId', event.target.value)}
                    className="mt-2 h-12 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-violet-500"
                  >
                    <option value="">Select tenant</option>
                    {activeTenants.map((tenant) => (
                      <option key={tenant.id} value={tenant.id}>
                        {tenant.full_name} — Property {tenant.building_id || '-'} / Unit{' '}
                        {tenant.flat_number || '-'}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              {formValues.targetType === 'property' && (
                <label>
                  <span className="text-sm font-semibold text-slate-700">Property *</span>
                  <select
                    value={formValues.buildingId}
                    onChange={(event) => handleFormChange('buildingId', event.target.value)}
                    className="mt-2 h-12 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-violet-500"
                  >
                    <option value="">Select property</option>
                    {properties.map((property) => (
                      <option key={property} value={property}>
                        Property {property}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              <label>
                <span className="text-sm font-semibold text-slate-700">Category *</span>
                <select
                  value={formValues.category}
                  onChange={(event) => handleFormChange('category', event.target.value)}
                  className="mt-2 h-12 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-violet-500"
                >
                  {RECURRING_BILL_CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                <span className="text-sm font-semibold text-slate-700">Monthly amount (CAD) *</span>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={formValues.amount}
                  onChange={(event) => handleFormChange('amount', event.target.value)}
                  placeholder="1500.00"
                  className="mt-2 h-12 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-violet-500"
                />
              </label>

              <label className="md:col-span-2 lg:col-span-1">
                <span className="text-sm font-semibold text-slate-700">Description</span>
                <input
                  type="text"
                  value={formValues.description}
                  onChange={(event) => handleFormChange('description', event.target.value)}
                  placeholder="Monthly rent"
                  className="mt-2 h-12 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-violet-500"
                />
              </label>

              <label>
                <span className="text-sm font-semibold text-slate-700">Create bill on day *</span>
                <input
                  type="number"
                  min="1"
                  max="31"
                  value={formValues.billDay}
                  onChange={(event) => handleFormChange('billDay', event.target.value)}
                  className="mt-2 h-12 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-violet-500"
                />
              </label>

              <label>
                <span className="text-sm font-semibold text-slate-700">Payment due on day *</span>
                <input
                  type="number"
                  min="1"
                  max="31"
                  value={formValues.dueDay}
                  onChange={(event) => handleFormChange('dueDay', event.target.value)}
                  className="mt-2 h-12 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-violet-500"
                />
                <span className="mt-1 block text-xs text-slate-500">
                  If earlier than the bill day, it uses the next month.
                </span>
              </label>

              <label>
                <span className="text-sm font-semibold text-slate-700">Start date *</span>
                <input
                  type="date"
                  value={formValues.startDate}
                  onChange={(event) => handleFormChange('startDate', event.target.value)}
                  className="mt-2 h-12 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-violet-500"
                />
              </label>

              <label>
                <span className="text-sm font-semibold text-slate-700">End date</span>
                <input
                  type="date"
                  value={formValues.endDate}
                  onChange={(event) => handleFormChange('endDate', event.target.value)}
                  className="mt-2 h-12 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-violet-500"
                />
                <span className="mt-1 block text-xs text-slate-500">Leave empty to continue.</span>
              </label>
            </div>

            <div className="mt-5 flex flex-col gap-3 rounded-xl bg-violet-50 p-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm font-semibold text-violet-700">
                This schedule currently affects {affectedTenantCount} active tenant
                {affectedTenantCount === 1 ? '' : 's'}.
              </p>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={closeForm}
                  className="h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-violet-700 px-5 text-sm font-bold text-white hover:bg-violet-800 disabled:cursor-not-allowed disabled:bg-violet-300"
                >
                  <Save size={17} />
                  {isSaving ? 'Saving...' : editingScheduleId ? 'Save Changes' : 'Create Schedule'}
                </button>
              </div>
            </div>
          </form>
        </section>
      )}

      <section className="mt-6 rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-5">
          <h2 className="text-xl font-bold text-slate-950">Your Recurring Bills</h2>
          <p className="mt-1 text-sm text-slate-500">
            Pause, resume, edit, or end future monthly bills.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-240 text-left">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-4">Bill</th>
                <th className="px-5 py-4">Target</th>
                <th className="px-5 py-4">Amount</th>
                <th className="px-5 py-4">Monthly timing</th>
                <th className="px-5 py-4">Next bill</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {!isLoading && schedules.length === 0 && (
                <tr>
                  <td colSpan="7" className="px-5 py-10 text-center text-sm font-semibold text-slate-500">
                    No recurring bills yet. Create your first monthly schedule.
                  </td>
                </tr>
              )}

              {schedules.map((schedule) => (
                <tr key={schedule.id}>
                  <td className="px-5 py-4">
                    <p className="text-sm font-bold text-slate-900">{schedule.category}</p>
                    <p className="mt-1 max-w-52 truncate text-xs text-slate-500">
                      {schedule.description || 'Monthly charge'}
                    </p>
                  </td>
                  <td className="px-5 py-4 text-sm font-semibold text-slate-700">
                    {getTargetLabel(schedule)}
                  </td>
                  <td className="px-5 py-4 text-sm font-bold text-slate-900">
                    {formatCurrency(schedule.amount)}
                  </td>
                  <td className="px-5 py-4 text-sm text-slate-600">
                    <p>Bill: day {schedule.bill_day}</p>
                    <p className="mt-1">Due: day {schedule.due_day}</p>
                  </td>
                  <td className="px-5 py-4 text-sm text-slate-600">
                    {schedule.next_run_date ? formatPaymentDate(schedule.next_run_date) : '-'}
                  </td>
                  <td className="px-5 py-4">
                    <ScheduleStatusBadge status={schedule.status} />
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex flex-wrap gap-2">
                      {schedule.status !== 'ended' && (
                        <button
                          type="button"
                          onClick={() => openEditForm(schedule)}
                          className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 px-3 text-xs font-bold text-slate-700 hover:bg-slate-50"
                        >
                          <Pencil size={14} /> Edit
                        </button>
                      )}

                      {schedule.status === 'active' && (
                        <button
                          type="button"
                          onClick={() => handleStatusChange(schedule, 'paused')}
                          className="inline-flex h-9 items-center gap-2 rounded-lg border border-amber-200 px-3 text-xs font-bold text-amber-700 hover:bg-amber-50"
                        >
                          <CirclePause size={14} /> Pause
                        </button>
                      )}

                      {schedule.status === 'paused' && (
                        <button
                          type="button"
                          onClick={() => handleStatusChange(schedule, 'active')}
                          className="inline-flex h-9 items-center gap-2 rounded-lg border border-emerald-200 px-3 text-xs font-bold text-emerald-700 hover:bg-emerald-50"
                        >
                          <CirclePlay size={14} /> Resume
                        </button>
                      )}

                      {schedule.status !== 'ended' && (
                        <button
                          type="button"
                          onClick={() => handleStatusChange(schedule, 'ended')}
                          className="inline-flex h-9 items-center gap-2 rounded-lg border border-red-100 px-3 text-xs font-bold text-red-600 hover:bg-red-50"
                        >
                          <XCircle size={14} /> End
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </PortalLayout>
  )
}

export default ManagerRecurringBills
