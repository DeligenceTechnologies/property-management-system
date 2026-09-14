import { useEffect, useId, useRef, useState } from 'react'
import { useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { Bell, CreditCard, FileText, X } from 'lucide-react'
import { getRecentTenantUpdates } from '../../services/tenantUpdatesService'

// Remount when accounts change so one tenant never sees another tenant's cached preview.
export default function TenantNotificationBell() {
  const { profile, isAuthenticated, sessionChecked } = useSelector((state) => state.auth)
  if (!sessionChecked || !isAuthenticated || profile?.role !== 'tenant') return null
  return <NotificationPreview key={`${profile.id}:${profile.building_id}`} profile={profile} />
}

function NotificationPreview({ profile }) {
  const [open, setOpen] = useState(false)
  const [result, setResult] = useState({ loading: true, updates: [], error: null })
  const container = useRef(null)
  const trigger = useRef(null)
  const panelId = useId()

  useEffect(() => {
    if (!open) return
    let active = true
    // Refresh each time the bell opens, including items published since the last visit.
    getRecentTenantUpdates(profile)
      .then((data) => { if (active) setResult({ ...data, loading: false }) })
      .catch(() => {
        if (active) setResult({ loading: false, updates: [], error: true })
      })
    const outside = (event) => {
      if (!container.current?.contains(event.target)) setOpen(false)
    }
    const escape = (event) => {
      if (event.key === 'Escape') {
        setOpen(false)
        trigger.current?.focus()
      }
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => {
      active = false
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [open, profile])

  return (
    <div ref={container} className="relative shrink-0"
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false)
      }}>
      <button ref={trigger} type="button" aria-label="Recent updates"
        aria-expanded={open} aria-controls={open ? panelId : undefined}
        onClick={() => {
          if (!open) setResult({ loading: true, updates: [], error: null })
          setOpen(!open)
        }}
        className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 hover:bg-emerald-50 hover:text-emerald-700">
        <Bell size={21} aria-hidden="true" />
      </button>
      {open && (
        <section id={panelId} aria-label="Recent updates"
          className="absolute left-0 top-full z-50 mt-3 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl sm:left-auto sm:right-0">
          <div className="flex items-center justify-between border-b border-slate-200 p-4">
            <div>
              <h3 className="font-bold text-slate-950">Recent updates</h3>
              <p className="text-xs text-slate-500">Documents, payment dues and notices · Latest 5</p>
            </div>
            <button type="button" aria-label="Close updates"
              onClick={() => { setOpen(false); trigger.current?.focus() }}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"><X size={17} /></button>
          </div>
          <div className="max-h-[50vh] overflow-y-auto" aria-live="polite" aria-busy={result.loading}>
            {result.loading ? <p className="p-5 text-sm text-slate-500">Loading updates...</p>
              : result.error ? <p role="alert" className="p-5 text-sm text-red-600">Could not load updates. Close and reopen to retry.</p>
                : result.updates.length === 0 ? <p className="p-5 text-sm text-slate-500">No updates yet.</p>
                  : <ul className="divide-y divide-slate-100">
                    {result.updates.map((notification) => (
                      <li key={notification.id}>
                        <Link to={notification.path} onClick={() => setOpen(false)}
                          className="block p-4 hover:bg-slate-50">
                          <p className="flex items-start gap-2 text-sm font-semibold text-slate-900">
                            <span className="mt-0.5 shrink-0 text-emerald-700" aria-hidden="true">
                              {notification.kind === 'Document' ? <FileText size={16} /> : notification.kind === 'Payment due' ? <CreditCard size={16} /> : <Bell size={16} />}
                            </span>
                            <span className="break-words">{notification.title}</span>
                          </p>
                          <p className="mt-1 text-xs font-semibold text-emerald-700">{notification.kind}</p>
                          <p className="mt-1 line-clamp-2 break-words text-sm text-slate-600">{notification.message}</p>
                          <time dateTime={notification.date} className="mt-2 block text-xs text-slate-500">
                            {new Date(notification.date).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
                          </time>
                        </Link>
                      </li>
                    ))}
                  </ul>}
          </div>
          <div className="flex border-t border-slate-200 text-center text-xs font-bold text-emerald-700">
            {[['Documents', '/tenant/documents'], ['Payments', '/tenant/payments'], ['Notices', '/tenant/notifications']].map(([label, path]) => (
              <Link key={path} to={path} onClick={() => setOpen(false)} className="flex-1 p-3 hover:bg-emerald-50">{label}</Link>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
