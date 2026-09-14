// Import React hooks for the small profile menu
import { useEffect, useRef, useState } from 'react'

// Import NavLink to show active sidebar navigation links
import { NavLink, useNavigate } from 'react-router-dom'

// Import Redux hooks for logout
import { useDispatch } from 'react-redux'

// Import icons for the shared portal layout
import {
  BellRing,
  CalendarClock,
  CalendarCheck,
  CreditCard,
  FileText,
  Home,
  LogOut,
  MessageSquareText,
  QrCode,
  Sparkles,
  Siren,
  UserPlus,
  UserRound,
  UsersRound,
  Wrench,
} from 'lucide-react'

// Import logout action that clears Supabase session and Redux state
import { logoutUser } from '../../redux/slices/authSlice'
import TenantNotificationBell from '../notifications/TenantNotificationBell'

// PortalLayout is the common layout for dashboard and document pages
function PortalLayout({ role, title, subtitle, userName, children }) {
  // Dispatch lets this layout call Redux logout
  const dispatch = useDispatch()

  // Navigate sends the user back to login after logout
  const navigate = useNavigate()

  // State for opening and closing the profile dropdown
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false)

  // Ref stores the profile menu area so we can detect outside clicks
  const profileMenuRef = useRef(null)

  // Decide dashboard route by role
  const dashboardPath = role === 'manager' ? '/manager' : '/tenant'

  // Decide notifications route for tenant sidebar
  const notificationsPath = '/tenant/notifications'

  // Decide profile route by role
  const profilePath = role === 'manager' ? '/manager/profile' : '/tenant/profile'

  // Use role-based colors instead of a single blue theme everywhere
  const roleTheme =
    role === 'manager'
      ? {
          panel: 'bg-violet-700 shadow-violet-700/20',
          activeLink: 'bg-violet-50 text-violet-700',
          eyebrow: 'text-violet-700',
          avatar: 'bg-amber-100 text-amber-700',
        }
      : {
          panel: 'bg-emerald-700 shadow-emerald-700/20',
          activeLink: 'bg-emerald-50 text-emerald-700',
          eyebrow: 'text-emerald-700',
          avatar: 'bg-teal-100 text-teal-700',
        }

  // Store sidebar links in an array so the sidebar is easy to extend later
  const sidebarLinks = [
    {
      label: 'Dashboard',
      path: dashboardPath,
      icon: Home,
    },
    ...(role === 'manager'
      ? [
          {
            label: 'Manage Tenants',
            path: '/manager/tenants',
            icon: UsersRound,
          },
          {
            label: 'Communication',
            path: '/manager/communication',
            icon: MessageSquareText,
          },
          {
            label: 'Guest Invitations',
            path: '/manager/guests',
            icon: UserPlus,
          },
          {
            label: 'Amenities Management',
            path: '/manager/amenities',
            icon: CalendarCheck,
          },
          {
            label: 'Maintenance Requests',
            path: '/manager/complaints',
            icon: Siren,
          },
          {
            label: 'Payments',
            path: '/manager/payments',
            icon: CreditCard,
          },
          {
            label: 'Recurring Bills',
            path: '/manager/recurring-bills',
            icon: CalendarClock,
          },
        ]
      : []),
    ...(role === 'tenant'
      ? [
          {
            label: 'Documents',
            path: '/tenant/documents',
            icon: FileText,
          },
          {
            label: 'Notifications',
            path: notificationsPath,
            icon: BellRing,
          },
          {
            label: 'Guest Entry',
            path: '/tenant/guests',
            icon: QrCode,
          },
          {
            label: 'Amenities',
            path: '/tenant/amenities',
            icon: Sparkles,
          },
          {
            label: 'Maintenance',
            path: '/tenant/maintenance',
            icon: Wrench,
          },
          {
            label: 'Payments',
            path: '/tenant/payments',
            icon: CreditCard,
          },
        ]
      : []),
    {
      label: 'Profile',
      path: profilePath,
      icon: UserRound,
    },
  ]

  // Logout clears Supabase session, clears Redux, and redirects to login
  const handleLogout = async () => {
    // Clear Redux on logout after Supabase signOut succeeds
    await dispatch(logoutUser())

    // Send user back to the login page
    navigate('/')
  }

  // Close the profile dropdown when the user clicks outside it
  useEffect(() => {
    // Function runs every time the document is clicked
    const handleOutsideClick = (event) => {
      // Do nothing if the dropdown is already closed
      if (!isProfileMenuOpen) {
        return
      }

      // Do nothing when the click is inside the profile menu area
      if (profileMenuRef.current?.contains(event.target)) {
        return
      }

      // Close the dropdown when the click is outside
      setIsProfileMenuOpen(false)
    }

    // Listen for mouse clicks and touch taps
    document.addEventListener('mousedown', handleOutsideClick)
    document.addEventListener('touchstart', handleOutsideClick)

    // Cleanup removes listeners when component updates or unmounts
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
      document.removeEventListener('touchstart', handleOutsideClick)
    }
  }, [isProfileMenuOpen])

  // Return the shared portal shell
  return (
    <div className="portal-shell flex min-h-screen w-full overflow-x-hidden bg-slate-50">
      {/* Left sidebar starts */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white p-5 lg:block">
        {/* Product and role block */}
        <div className={`rounded-2xl p-4 text-white shadow-lg ${roleTheme.panel}`}>
          <p className="text-sm font-semibold uppercase tracking-wide opacity-80">
            Property Manage
          </p>
          <h1 className="mt-2 text-xl font-bold">
            {role === 'manager' ? 'Manager Portal' : 'Tenant Portal'}
          </h1>
        </div>

        {/* Sidebar navigation */}
        <nav aria-label="Main navigation" className="mt-6 space-y-2">
          {sidebarLinks.map((link) => {
            // Store icon component before rendering it
            const LinkIcon = link.icon

            // Return one sidebar link
            return (
              <NavLink
                key={link.path}
                to={link.path}
                end={link.path === dashboardPath}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold ${
                    isActive ? roleTheme.activeLink : 'text-slate-600 hover:bg-slate-100'
                  }`
                }
              >
                <LinkIcon size={18} className="shrink-0" />
                {link.label}
              </NavLink>
            )
          })}
        </nav>
      </aside>

      {/* Right content area starts */}
      <div className="flex min-w-0 flex-1 flex-col overflow-x-hidden">
        {/* Shared header starts */}
        <header className="border-b border-slate-200 bg-white px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            {/* Page title */}
            <div className="min-w-0">
              <p className={`text-sm font-semibold uppercase tracking-wide ${roleTheme.eyebrow}`}>
                {role === 'manager' ? 'Manager' : 'Tenant'}
              </p>
              <h2 className="mt-1 wrap-break-word text-xl font-bold text-slate-950 sm:text-2xl">
                {title}
              </h2>
              {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
            </div>

            {/* Header user area */}
            <div className="flex min-w-0 shrink-0 items-center gap-3">
              {role === 'tenant' && <TenantNotificationBell />}
              <div ref={profileMenuRef} className="relative min-w-0">
                {/* Profile dropdown button */}
                <button
                  type="button"
                  aria-label="Open account menu"
                  aria-expanded={isProfileMenuOpen}
                  onClick={() => setIsProfileMenuOpen((currentValue) => !currentValue)}
                  className="flex max-w-full items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
                >
                  <div className={`flex h-9 w-9 items-center justify-center rounded-full ${roleTheme.avatar}`}>
                    <UserRound size={18} />
                  </div>
                  <div className="min-w-0 text-left">
                    <p className="max-w-38 truncate text-sm font-bold text-slate-900 sm:max-w-48">
                      {userName || 'User'}
                    </p>
                    <p className="text-xs font-semibold capitalize text-slate-500">{role}</p>
                  </div>
                </button>

                {/* Profile dropdown menu */}
                {isProfileMenuOpen && (
                  <div className="absolute right-0 z-20 mt-2 w-48 rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
                    <NavLink
                      to={profilePath}
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100"
                    >
                      <UserRound size={16} />
                      Profile
                    </NavLink>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold text-red-600 hover:bg-red-50"
                    >
                      <LogOut size={16} />
                      Logout
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Main page content starts */}
        <main className="portal-content min-w-0 flex-1 overflow-x-hidden p-4 pb-28 sm:p-6 sm:pb-28 lg:p-8">
          {children}
        </main>
      </div>

      {/* Mobile navigation appears when desktop sidebar is hidden */}
      <nav aria-label="Mobile navigation" className="portal-mobile-nav fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 px-2 py-2 shadow-2xl shadow-slate-900/10 backdrop-blur lg:hidden">
        <div className="flex items-stretch gap-2 overflow-x-auto">
          {sidebarLinks.map((link) => {
            // Store icon component before rendering it
            const LinkIcon = link.icon

            // Return one mobile navigation link
            return (
              <NavLink
                key={link.path}
                to={link.path}
                end={link.path === dashboardPath}
                className={({ isActive }) =>
                  `flex min-w-24 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-2 py-2 text-xs font-semibold ${
                    isActive ? roleTheme.activeLink : 'text-slate-500 hover:bg-slate-100'
                  }`
                }
              >
                <LinkIcon size={18} />
                <span className="max-w-28 text-center leading-4">{link.label}</span>
              </NavLink>
            )
          })}
        </div>
      </nav>
    </div>
  )
}

// Export PortalLayout so pages can share the same sidebar and header
export default PortalLayout
