import { publicationLabel } from '../../services/publicationSchedule'
// Import action icons
import { Edit, Trash2 } from 'lucide-react'

// Import reusable badge
import NotificationBadge from './NotificationBadge'

// NotificationRow renders one manager notification table row
function NotificationRow({ notification, onEdit, onDelete }) {
  // Format upload date for table display
  const createdDate = notification.created_at
    ? new Date(notification.created_at).toLocaleDateString()
    : '-'

  // Short message preview keeps rows compact
  const messagePreview =
    notification.message.length > 90
      ? `${notification.message.slice(0, 90)}...`
      : notification.message

  // Building notifications can target one building or every building
  const isBuildingNotification = notification.scope === 'building'

  // Target label explains why the selected tenant can see this row
  const targetLabel = notification.target_all_buildings
    ? 'All Properties'
    : notification.building_id
      ? `Property ${notification.building_id}`
      : 'Selected tenant'

  // Selected tenant page should not edit global building rows by accident
  const canManageFromTenantPage = notification.scope === 'personal'

  // Return one notification row
  return (
    <tr className="border-b border-slate-100 last:border-0 hover:bg-violet-50/40">
      <td className="px-4 py-4">
        <p className="font-semibold text-slate-950">{notification.title}</p>
        <p className="mt-1 text-sm text-slate-500">{messagePreview}</p>
      </td>
      <td className="px-4 py-4">
        <span
          className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${
            isBuildingNotification
              ? 'bg-violet-50 text-violet-700'
              : 'bg-emerald-50 text-emerald-700'
          }`}
        >
          {isBuildingNotification ? 'Property' : 'Personal'}
        </span>
        <p className="mt-1 text-xs font-semibold text-slate-400">{targetLabel}</p>
      </td>
      <td className="px-4 py-4">
        <NotificationBadge label={notification.notification_type} />
      </td>
      <td className="px-4 py-4 text-sm text-slate-600">{createdDate}</td>
      <td className="px-4 py-4">
        <NotificationBadge label={publicationLabel(notification)} />
      </td>
      <td className="px-4 py-4">
        <div className="flex items-center gap-2">
          {/* Personal notifications can be managed from this tenant-specific page */}
          {canManageFromTenantPage ? (
            <>
              <button
                type="button"
                onClick={() => onEdit(notification)}
                className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 transition hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700"
                title="Edit"
              >
                <Edit size={17} />
              </button>

              <button
                type="button"
                onClick={() => onDelete(notification)}
                className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                title="Delete"
              >
                <Trash2 size={17} />
              </button>
            </>
          ) : (
            <span className="text-xs font-semibold text-slate-400">Property-wide</span>
          )}
        </div>
      </td>
    </tr>
  )
}

// Export manager notification row
export default NotificationRow
