// Import Routes and Route from React Router DOM
import { Navigate, Route, Routes } from 'react-router-dom'

// Import page components for each route
import Login from '../pages/Login/Login'
import GuestVerification from '../pages/Guest/GuestVerification'
import ManagerDashboard from '../pages/Manager/ManagerDashboard'
import ManagerAmenities from '../pages/Manager/Amenities/ManagerAmenities'
import CommunicationCenter from '../pages/Manager/Communication/CommunicationCenter'
import ManagerGuestInvitations from '../pages/Manager/Guests/ManagerGuestInvitations'
import ManagerProfile from '../pages/Manager/Profile/ManagerProfile'
import ManageTenants from '../pages/Manager/Tenants/ManageTenants'
import TenantDetails from '../pages/Manager/Tenants/TenantDetails'
import TenantAmenities from '../pages/Tenant/Amenities/TenantAmenities'
import TenantDashboard from '../pages/Tenant/TenantDashboard'
import TenantDocuments from '../pages/Tenant/Documents/TenantDocuments'
import TenantGuestEntry from '../pages/Tenant/Guests/TenantGuestEntry'
import TenantNotifications from '../pages/Tenant/Notifications/TenantNotifications'
import TenantProfile from '../pages/Tenant/Profile/TenantProfile'

// AppRoutes component starts here
function AppRoutes() {
  // Return all page routes for this app
  return (
    <Routes>
      {/* Login page route */}
      <Route path="/" element={<Login />} />

      {/* Public guest pass verification route */}
      <Route path="/guest/verify/:token" element={<GuestVerification />} />

      {/* Tenant dashboard route */}
      <Route path="/tenant" element={<TenantDashboard />} />

      {/* Tenant documents route */}
      <Route path="/tenant/documents" element={<TenantDocuments />} />

      {/* Tenant notifications route */}
      <Route path="/tenant/notifications" element={<TenantNotifications />} />

      {/* Tenant guest entry route */}
      <Route path="/tenant/guests" element={<TenantGuestEntry />} />

      {/* Tenant amenities route */}
      <Route path="/tenant/amenities" element={<TenantAmenities />} />

      {/* Tenant profile route */}
      <Route path="/tenant/profile" element={<TenantProfile />} />

      {/* Manager dashboard route */}
      <Route path="/manager" element={<ManagerDashboard />} />

      {/* Old manager building route redirects to Communication */}
      <Route path="/manager/buildings" element={<Navigate to="/manager/communication" replace />} />

      {/* Manager communication center route */}
      <Route path="/manager/communication" element={<CommunicationCenter />} />

      {/* Manager guest invitations route */}
      <Route path="/manager/guests" element={<ManagerGuestInvitations />} />

      {/* Manager amenities management route */}
      <Route path="/manager/amenities" element={<ManagerAmenities />} />

      {/* Manager tenant list route */}
      <Route path="/manager/tenants" element={<ManageTenants />} />

      {/* Manager selected tenant details route */}
      <Route path="/manager/tenants/:tenantId" element={<TenantDetails />} />

      {/* Manager profile route */}
      <Route path="/manager/profile" element={<ManagerProfile />} />

      {/* Redirect unknown routes back to login */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

// Export routes so App.jsx can use them
export default AppRoutes
