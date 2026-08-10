// Color classes for each notification badge type
const badgeStyles = {
  Personal: 'bg-violet-50 text-violet-700 ring-violet-100',
  Building: 'bg-amber-50 text-amber-700 ring-amber-100',
  Read: 'bg-slate-100 text-slate-600 ring-slate-200',
  Unread: 'bg-emerald-50 text-emerald-700 ring-emerald-100',
  Emergency: 'bg-red-50 text-red-700 ring-red-100',
  Payment: 'bg-emerald-50 text-emerald-700 ring-emerald-100',
  Maintenance: 'bg-orange-50 text-orange-700 ring-orange-100',
  Security: 'bg-red-50 text-red-700 ring-red-100',
  default: 'bg-teal-50 text-teal-700 ring-teal-100',
}

// NotificationBadge shows a small label for scope, type, or read status
function NotificationBadge({ label }) {
  // Pick a badge color dynamically from the label
  const badgeClass = badgeStyles[label] || badgeStyles.default

  // Return badge UI
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold ring-1 ${badgeClass}`}
    >
      {label}
    </span>
  )
}

// Export badge component
export default NotificationBadge
