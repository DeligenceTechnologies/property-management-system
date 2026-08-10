// Import shared portal layout
import PortalLayout from '../layout/PortalLayout'

// DocumentsLayout keeps document pages simple while reusing the shared portal layout
function DocumentsLayout({ role, userName, children }) {
  // Return the shared layout with document page title
  return (
    <PortalLayout
      role={role}
      title="Documents"
      subtitle="Upload, search, download, and manage property documents."
      userName={userName}
    >
      {children}
    </PortalLayout>
  )
}

// Export layout for document pages
export default DocumentsLayout
