// Import reusable dashboard greeting component
import DashboardGreeting from '../../components/common/DashboardGreeting'

// ManagerDashboard component starts here
function ManagerDashboard() {
  // Return manager dashboard greeting
  return <DashboardGreeting expectedRole="manager" />
}

// Export component so it can be used in routes
export default ManagerDashboard
