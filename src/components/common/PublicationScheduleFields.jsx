export default function PublicationScheduleFields({ formValues, onFormChange }) {
  const later = formValues.deliveryMode === 'later'
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone
  return (
    <fieldset className="grid gap-3 rounded-xl border border-slate-200 p-4 md:col-span-full">
      <legend className="px-1 text-sm font-semibold text-slate-700">Delivery</legend>
      <label className="text-sm font-semibold text-slate-700">
        Publish
        <select
          className="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-white px-3"
          value={later ? 'later' : 'now'}
          onChange={(event) => onFormChange({ ...formValues, deliveryMode: event.target.value, visibleToTenant: true })}
        >
          <option value="now">Publish now</option>
          <option value="later">Schedule for later</option>
        </select>
      </label>
      {later && (
        <label className="text-sm font-semibold text-slate-700">
          Delivery date and time ({timezone})
          <input
            type="datetime-local" required
            value={formValues.scheduledAt || ''}
            onChange={(event) => onFormChange({ ...formValues, scheduledAt: event.target.value })}
            className="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-white px-3"
          />
          <span className="mt-2 block text-xs font-normal text-slate-500">
            Hidden from tenants until delivery. Publishing is checked every minute. Delete the scheduled item to cancel it.
          </span>
        </label>
      )}
    </fieldset>
  )
}
