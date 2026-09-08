// Import reusable badge and action icon
import { CheckCircle2 } from 'lucide-react'

import NotificationBadge from './NotificationBadge'

// TenantNotificationList shows tenant-visible notifications
function TenantNotificationList({ notifications, isActionLoading, onMarkAsRead }) {
  // Show empty state
  if (notifications.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center shadow-sm">
        <p className="text-lg font-bold text-slate-900">No notifications found.</p>
        <p className="mt-2 text-sm text-slate-500">
          New personal or property updates will appear here.
        </p>
      </div>
    )
  }

  // Return notification list
  return (
    <div className="space-y-4">
      {/* map() renders every visible tenant notification */}
      {notifications.map((notification) => {
        // Dynamic badges display scope, type, and read status
        const scopeLabel = notification.scope === 'building' ? 'Property' : 'Personal'
        const targetLabel = notification.target_all_buildings
          ? 'All Properties'
          : notification.building_id
            ? `Property ${notification.building_id}`
            : 'Your account'
        const readLabel = notification.is_read ? 'Read' : 'Unread'
        const createdDate = notification.created_at
          ? new Date(notification.created_at).toLocaleDateString()
          : '-'

        // Return one notification item
        return (
          <article
            key={notification.id}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div>
                <div className="flex flex-wrap gap-2">
                  <NotificationBadge label={scopeLabel} />
                  <NotificationBadge label={notification.notification_type} />
                  <NotificationBadge label={readLabel} />
                </div>
                <h2 className="mt-3 text-xl font-bold text-slate-950">
                  {notification.title}
                </h2>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  {notification.message}
                </p>
                <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Created {createdDate} · {targetLabel}
                </p>
              </div>

              {/* Mark one notification as read */}
              {!notification.is_read && (
                <button
                  type="button"
                  onClick={() => onMarkAsRead(notification)}
                  disabled={isActionLoading}
                  className="flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 text-sm font-bold text-emerald-700 hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <CheckCircle2 size={16} />
                  Mark as Read
                </button>
              )}
            </div>
          </article>
        )
      })}
    </div>
  )
}

// Export tenant notification list
export default TenantNotificationList
