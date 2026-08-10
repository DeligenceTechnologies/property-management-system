// Import reusable dashboard greeting component
import DashboardGreeting from '../../components/common/DashboardGreeting'

// TenantDashboard component starts here
function TenantDashboard() {
  // Return tenant dashboard greeting
  return <DashboardGreeting expectedRole="tenant" />
}

// Export component so it can be used in routes
export default TenantDashboard
