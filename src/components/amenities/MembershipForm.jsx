// MembershipForm handles shared amenity access requests
function MembershipForm({
  selectedAmenity,
  membershipValues,
  isSubmitting,
  onChange,
  onSubmit,
}) {
  return (
    <form onSubmit={onSubmit} className="mt-8 border-t border-slate-200 pt-6">
      <div>
        <h2 className="text-xl font-bold text-slate-950">
          {selectedAmenity.name} Membership / Access Request
        </h2>
        <p className="mt-1 text-sm font-semibold text-slate-500">
          This is shared access. Other tenants can also hold active memberships.
        </p>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <div>
          <label className="text-sm font-bold text-slate-600">Plan</label>
          <select
            value={membershipValues.plan}
            onChange={(event) => onChange('plan', event.target.value)}
            className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold outline-none focus:border-violet-400"
          >
            {(selectedAmenity.plans || []).map((plan) => (
              <option key={plan} value={plan}>
                {plan}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-sm font-bold text-slate-600">Start Date</label>
          <input
            type="date"
            value={membershipValues.startDate}
            onChange={(event) => onChange('startDate', event.target.value)}
            className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-violet-400"
          />
        </div>
      </div>

      <div className="mt-5">
        <label className="text-sm font-bold text-slate-600">Note / Reason Optional</label>
        <textarea
          value={membershipValues.note}
          onChange={(event) => onChange('note', event.target.value)}
          rows="3"
          placeholder="Tell the manager anything important."
          className="mt-2 w-full resize-none rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-violet-400"
        />
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="mt-5 w-full rounded-xl bg-violet-600 px-5 py-4 text-sm font-bold text-white shadow-lg shadow-violet-600/20 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isSubmitting ? 'Requesting...' : 'Request Membership'}
      </button>
    </form>
  )
}

// Export membership form
export default MembershipForm
