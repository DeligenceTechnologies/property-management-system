// Import row component
import NotificationRow from './NotificationRow'

// NotificationTable shows manager notifications for selected tenant
function NotificationTable({ notifications, onEdit, onDelete }) {
  // Return notification table UI
  return (
    <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200">
      {/* Fixed-height scrollable table keeps this card from expanding forever */}
      <div className="max-h-105 overflow-auto">
        <table className="w-full min-w-275 text-left">
          {/* Sticky table header stays visible while rows scroll */}
          <thead className="sticky top-0 z-10 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Notification</th>
              <th className="px-4 py-3">Scope</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Upload Date</th>
              <th className="px-4 py-3">Visible</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {/* Empty state row */}
            {notifications.length === 0 && (
              <tr>
                <td className="px-4 py-8 text-center text-sm text-slate-500" colSpan="6">
                  No notifications found.
                </td>
              </tr>
            )}

            {/* map() turns notification objects into table rows */}
            {notifications.map((notification) => (
              <NotificationRow
                key={notification.id}
                notification={notification}
                onEdit={onEdit}
                onDelete={onDelete}
              />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// Export table for selected tenant notification section
export default NotificationTable
