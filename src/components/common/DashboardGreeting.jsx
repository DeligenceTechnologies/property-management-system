// Import Navigate for redirects and Link for dashboard cards
import { Link, Navigate } from 'react-router-dom'

// Import useSelector to read profile from Redux
import { useSelector } from 'react-redux'

// Import icons for dashboard cards
import { ArrowRight, FileText, FolderOpen, MessageSquareText } from 'lucide-react'

// Import shared portal layout
import PortalLayout from '../layout/PortalLayout'

// DashboardGreeting component starts here
function DashboardGreeting({ expectedRole }) {
  // Read profile from Redux instead of requesting Supabase again
  const { profile, loading, sessionChecked, isAuthenticated } = useSelector(
    (state) => state.auth,
  )

  // Decide main shortcut route by role
  const shortcutPath = expectedRole === 'manager' ? '/manager/communication' : '/tenant/documents'

  // Decide dashboard shortcut text by role
  const shortcutTitle = expectedRole === 'manager' ? 'Communication Center' : 'Documents Module'

  // Decide dashboard shortcut icon by role
  const ShortcutIcon = expectedRole === 'manager' ? MessageSquareText : FolderOpen

  // Use a different accent by role
  const dashboardTheme =
    expectedRole === 'manager'
      ? {
          panel: 'border-violet-100 bg-violet-50',
          eyebrow: 'text-violet-700',
          cardHover: 'hover:border-violet-200 hover:shadow-violet-600/10',
          icon: 'bg-amber-50 text-amber-700',
          link: 'text-violet-700',
          arrow: 'group-hover:text-violet-700',
        }
      : {
          panel: 'border-emerald-100 bg-emerald-50',
          eyebrow: 'text-emerald-700',
          cardHover: 'hover:border-emerald-200 hover:shadow-emerald-600/10',
          icon: 'bg-teal-50 text-teal-700',
          link: 'text-emerald-700',
          arrow: 'group-hover:text-emerald-700',
        }

  // Show loading UI while Supabase is being checked
  if (loading || !sessionChecked) {
    return (
      <PortalLayout
        role={expectedRole}
        title="Dashboard"
        subtitle="Loading your portal details."
      >
        Loading...
      </PortalLayout>
    )
  }

  // Redirect to login when Redux has no authenticated user
  if (!isAuthenticated || !profile) {
    return <Navigate to="/" replace />
  }

  // If user opens the wrong dashboard, move them to their correct dashboard
  if (profile.role !== expectedRole) {
    return <Navigate to={profile.role === 'manager' ? '/manager' : '/tenant'} replace />
  }

  // Get profile name from Redux
  const userName = profile.full_name || profile.email

  // Return dashboard UI
  return (
    <PortalLayout
      role={expectedRole}
      title="Dashboard"
      subtitle="Overview of your property management workspace."
      userName={userName}
    >
      {/* Greeting section */}
      <section className={`rounded-2xl border p-6 shadow-sm ${dashboardTheme.panel}`}>
        <p className={`text-sm font-semibold uppercase tracking-wide ${dashboardTheme.eyebrow}`}>
          Welcome
        </p>
        <h1 className="mt-2 text-3xl font-bold text-slate-950 sm:text-4xl">
          Hello {userName}
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-500">
          Use your dashboard to open important modules for your property account.
        </p>
      </section>

      {/* Main module shortcut section */}
      <section className="mt-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-950">
              {expectedRole === 'manager' ? 'Communication' : 'Documents'}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {expectedRole === 'manager'
                ? 'Send documents and notifications by property or tenant.'
                : 'Upload, search, download, and manage property documents.'}
            </p>
          </div>
        </div>

        {/* Main shortcut card */}
        <Link
          to={shortcutPath}
          className={`group flex flex-col gap-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:shadow-lg sm:flex-row sm:items-center sm:justify-between ${dashboardTheme.cardHover}`}
        >
          <div className="flex items-start gap-4">
            <div className={`flex h-14 w-14 items-center justify-center rounded-2xl ${dashboardTheme.icon}`}>
              <ShortcutIcon size={28} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-950">{shortcutTitle}</h3>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
                {expectedRole === 'manager'
                  ? 'Choose all properties, selected properties, or selected tenants before sending documents and notifications.'
                  : 'View documents uploaded by you or your manager, upload new documents, and download files.'}
              </p>
              <div className={`mt-4 flex items-center gap-2 text-sm font-bold ${dashboardTheme.link}`}>
                {expectedRole === 'manager' ? <MessageSquareText size={17} /> : <FileText size={17} />}
                {expectedRole === 'manager' ? 'Open Communication' : 'Open Documents'}
              </div>
            </div>
          </div>

          <ArrowRight
            size={24}
            className={`text-slate-400 transition group-hover:translate-x-1 ${dashboardTheme.arrow}`}
          />
        </Link>
      </section>
    </PortalLayout>
  )
}

// Export component so dashboard pages can use it
export default DashboardGreeting
