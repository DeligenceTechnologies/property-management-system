import { publicationLabel } from '../../services/publicationSchedule'
// Import action icons for table buttons
import { Pencil, Trash2 } from 'lucide-react'

// CommunicationActivityTable shows recent personal and building sends together
function CommunicationActivityTable({ activity, onEdit, onDelete }) {
  // Return combined activity section
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      {/* Section header */}
      <div>
        <h2 className="text-2xl font-bold text-slate-950">Recent Activity</h2>
        <p className="mt-2 text-sm text-slate-500">
          Recent documents and notifications from tenant and property scopes.
        </p>
      </div>

      {/* Empty state */}
      {activity.length === 0 && (
        <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
          <p className="text-sm font-semibold text-slate-600">
            No communication activity yet.
          </p>
        </div>
      )}

      {/* Activity table */}
      {activity.length > 0 && (
        <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200">
          <div className="max-h-105 overflow-auto">
            <table className="w-full min-w-245 text-left">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Scope</th>
                  <th className="px-4 py-3">Item</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Created Date</th>
                  <th className="px-4 py-3">Kind</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {activity.map((item) => (
                  <tr key={item.id} className="border-b border-slate-100 last:border-0">
                    <td className="px-4 py-4 text-sm font-semibold text-slate-600">
                      {item.scope}
                    </td>
                    <td className="px-4 py-4 font-semibold text-slate-950">{item.title}</td>
                    <td className="px-4 py-4 text-sm text-slate-600">{item.type}</td>
                    <td className="px-4 py-4 text-sm text-slate-600">{item.createdDate}<p className="mt-1 text-xs">{publicationLabel(item.raw)}</p></td>
                    <td className="px-4 py-4">
                      <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-bold text-violet-700">
                        {item.kind}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onEdit(item)}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-violet-50 hover:text-violet-700"
                          title="Edit"
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(item)}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-red-50 hover:text-red-600"
                          title="Delete"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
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

// Export combined activity table
export default CommunicationActivityTable
