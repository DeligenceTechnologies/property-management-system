// Color map keeps status styling in one easy place
const STATUS_STYLES = {
  pending: 'bg-amber-50 text-amber-700',
  approved: 'bg-emerald-50 text-emerald-700',
  active: 'bg-emerald-50 text-emerald-700',
  declined: 'bg-red-50 text-red-700',
  cancelled: 'bg-slate-100 text-slate-600',
  completed: 'bg-sky-50 text-sky-700',
  expired: 'bg-slate-100 text-slate-600',
}

// BookingStatusBadge renders one readable status pill
function BookingStatusBadge({ status }) {
  const statusText = status || 'pending'
  const styleClass = STATUS_STYLES[statusText] || STATUS_STYLES.pending

  return (
    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-bold capitalize ${styleClass}`}>
      {statusText}
    </span>
  )
}

// Export component for tenant and manager tables
export default BookingStatusBadge
