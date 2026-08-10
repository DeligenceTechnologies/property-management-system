// BuildingActivityTable shows recent building activity when available
function BuildingActivityTable({ activity, hasActiveFilter }) {
  // Return activity card
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      {/* Activity header */}
      <div>
        <h2 className="text-2xl font-bold text-slate-950">Recent Building Activity</h2>
        <p className="mt-2 text-sm text-slate-500">
          Building document and notification activity will appear here when available.
        </p>
      </div>

      {/* Empty state until activity queries are connected */}
      {activity.length === 0 && (
        <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
          <p className="text-sm font-semibold text-slate-600">
            {hasActiveFilter
              ? 'No building activity matches the selected filters yet.'
              : 'No recent building activity yet.'}
          </p>
        </div>
      )}

      {/* Activity table appears when rows exist later */}
      {activity.length > 0 && (
        <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Building</th>
                  <th className="px-4 py-3">Item</th>
                  <th className="px-4 py-3">Scope</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Created Date</th>
                  <th className="px-4 py-3">Kind</th>
                </tr>
              </thead>
              <tbody>
                {activity.slice(0, 10).map((item) => (
                  <tr key={item.id} className="border-b border-slate-100 last:border-0">
                    <td className="px-4 py-4 text-sm text-slate-600">{item.building}</td>
                    <td className="px-4 py-4 font-semibold text-slate-950">{item.title}</td>
                    <td className="px-4 py-4 text-sm text-slate-600">{item.scope}</td>
                    <td className="px-4 py-4 text-sm text-slate-600">{item.type}</td>
                    <td className="px-4 py-4 text-sm text-slate-600">{item.createdDate}</td>
                    <td className="px-4 py-4 text-sm text-slate-600">{item.kind}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  )
}

// Export activity table
export default BuildingActivityTable
