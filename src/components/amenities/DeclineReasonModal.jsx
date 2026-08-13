// DeclineReasonModal asks manager for required decline reason
function DeclineReasonModal({ title, reason, isSubmitting, onReasonChange, onClose, onConfirm }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
        <h2 className="text-2xl font-bold text-slate-950">{title}</h2>
        <p className="mt-1 text-sm font-semibold text-slate-500">
          Please enter a clear reason. The tenant will see this message.
        </p>

        <textarea
          value={reason}
          onChange={(event) => onReasonChange(event.target.value)}
          rows="5"
          placeholder="Write decline reason..."
          className="mt-5 w-full resize-none rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-violet-400"
        />

        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-600 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onConfirm}
            className="rounded-xl bg-red-600 px-4 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? 'Declining...' : 'Decline Request'}
          </button>
        </div>
      </div>
    </div>
  )
}

// Export modal for manager page
export default DeclineReasonModal
