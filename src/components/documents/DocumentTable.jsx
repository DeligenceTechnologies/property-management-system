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
      {showScopeColumn && (
        <ul className="divide-y divide-slate-200 sm:hidden" aria-label="Documents">
          {documents.map((document) => (
            <li key={document.id} className="space-y-3 p-4">
              <div>
                <p className="font-semibold text-slate-900">{document.document_name}</p>
                <p className="mt-1 text-sm text-slate-600">
                  {document.scope === 'building' ? 'Property' : 'Personal'}
                  {' · '}{document.document_type || 'Document'}
                </p>
              </div>
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div><dt className="text-slate-500">Property / Unit</dt><dd className="font-medium text-slate-700">{document.building_id || '-'} / {document.flat_number || '-'}</dd></div>
                <div><dt className="text-slate-500">Upload date</dt><dd className="font-medium text-slate-700">{document.uploaded_at ? new Date(document.uploaded_at).toLocaleDateString() : '-'}</dd></div>
                <div><dt className="text-slate-500">Uploaded by</dt><dd className="break-words font-medium text-slate-700">{document.uploaded_by_name || '-'}</dd></div>
                <div><dt className="text-slate-500">Size</dt><dd className="font-medium text-slate-700">{document.file_size ? `${Math.round(document.file_size / 1024)} KB` : '-'}</dd></div>
              </dl>
              <button
                type="button"
                onClick={() => onDownload(document)}
                aria-label={`Download ${document.document_name || 'document'}`}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-50"
              >
                Download document
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className={showScopeColumn ? 'hidden overflow-x-auto sm:block' : 'overflow-x-auto'}>
        <table className="w-full min-w-275 text-left">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Document</th>
              {showScopeColumn && <th className="px-4 py-3">Scope</th>}
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Size</th>
              <th className="px-4 py-3">Uploaded By</th>
              <th className="px-4 py-3">Upload Date</th>
              <th className="px-4 py-3">Property</th>
              <th className="px-4 py-3">Unit</th>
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
