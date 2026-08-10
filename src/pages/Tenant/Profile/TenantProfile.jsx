// Import reusable profile form
import ProfileForm from '../../../components/profile/ProfileForm'

// TenantProfile page starts here
function TenantProfile() {
  // Return tenant profile UI
  return <ProfileForm expectedRole="tenant" />
}

// Export tenant profile page
export default TenantProfile
