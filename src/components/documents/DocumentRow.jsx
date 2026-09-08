// Import icons used in document action buttons
import { Download, RefreshCw, Trash2 } from 'lucide-react'

// DocumentRow receives one document and action functions as props
function DocumentRow({ document, role, showScopeColumn, onDownload, onDelete, onReplace }) {
  // Format upload date for easier reading
  const uploadedDate = document.uploaded_at
    ? new Date(document.uploaded_at).toLocaleDateString()
    : '-'

  // Convert file size from bytes to KB
  const fileSize = document.file_size
    ? `${Math.round(document.file_size / 1024)} KB`
    : '-'

  // Manager has full control; tenant can only download
  const canManageDocument = role === 'manager'

  // Building rows can target one building or every building
  const isBuildingDocument = document.scope === 'building'

  // Scope label helps tenants understand why a row is visible
  const scopeLabel = isBuildingDocument ? 'Property' : 'Personal'

  // Scope detail shows the exact building target when available
  const scopeDetail = document.target_all_buildings
    ? 'All Properties'
    : document.building_id
      ? `Property ${document.building_id}`
      : 'Your account'

  // Return one table row
  return (
    <tr className="border-b border-slate-100 last:border-0 hover:bg-emerald-50/40">
      <td className="px-4 py-4">
        <p className="font-semibold text-slate-900">{document.document_name}</p>
      </td>
      {showScopeColumn && (
        <td className="px-4 py-4">
          <span
            className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${
              isBuildingDocument
                ? 'bg-violet-50 text-violet-700'
                : 'bg-emerald-50 text-emerald-700'
            }`}
          >
            {scopeLabel}
          </span>
          <p className="mt-1 text-xs font-semibold text-slate-400">{scopeDetail}</p>
        </td>
      )}
      <td className="px-4 py-4 text-sm text-slate-600">{document.document_type}</td>
      <td className="px-4 py-4 text-sm text-slate-600">{fileSize}</td>
      <td className="px-4 py-4 text-sm text-slate-600">{document.uploaded_by_name}</td>
      <td className="px-4 py-4 text-sm text-slate-600">{uploadedDate}</td>
      <td className="px-4 py-4 text-sm text-slate-600">{document.building_id || '-'}</td>
      <td className="px-4 py-4 text-sm text-slate-600">{document.flat_number || '-'}</td>
      <td className="px-4 py-4">
        <div className="flex items-center gap-2">
          {/* Download document */}
          <button
            type="button"
            onClick={() => onDownload(document)}
            className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
            title="Download"
          >
            <Download size={17} />
          </button>

          {/* Manager-only replace button */}
          {canManageDocument && (
            <button
              type="button"
              onClick={() => onReplace(document)}
              className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 transition hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700"
              title="Replace"
            >
              <RefreshCw size={17} />
            </button>
          )}

          {/* Manager-only delete button */}
          {canManageDocument && (
            <button
              type="button"
              onClick={() => onDelete(document)}
              className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700"
              title="Delete"
            >
              <Trash2 size={17} />
            </button>
          )}
        </div>
      </td>
    </tr>
  )
}

// Export row component for the document table
export default DocumentRow
