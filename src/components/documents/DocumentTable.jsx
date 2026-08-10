// Import row component
import DocumentRow from './DocumentRow'

// DocumentTable receives the document list and action functions as props
function DocumentTable({ documents, role, onDownload, onDelete, onReplace }) {
  // Tenant tables show whether each row is personal or building-wide
  const showScopeColumn = role === 'tenant'

  // Show empty state when no documents match search or filters
  if (documents.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center shadow-sm">
        <p className="text-lg font-bold text-slate-900">No documents found</p>
        <p className="mt-2 text-sm text-slate-500">
          Upload a document or change the search filters.
        </p>
      </div>
    )
  }

  // Render document table
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full min-w-275 text-left">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Document</th>
              {showScopeColumn && <th className="px-4 py-3">Scope</th>}
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Size</th>
              <th className="px-4 py-3">Uploaded By</th>
              <th className="px-4 py-3">Upload Date</th>
              <th className="px-4 py-3">Building</th>
              <th className="px-4 py-3">Flat</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {/* map() turns every document object into one table row */}
            {documents.map((document) => (
              <DocumentRow
                key={document.id}
                document={document}
                role={role}
                showScopeColumn={showScopeColumn}
                onDownload={onDownload}
                onDelete={onDelete}
                onReplace={onReplace}
              />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// Export table for document pages
export default DocumentTable
