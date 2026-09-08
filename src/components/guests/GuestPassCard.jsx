// Import QR renderer and icons
import { QRCodeCanvas } from 'qrcode.react'
import { Copy, Download, Share2, Trash2 } from 'lucide-react'

// Import helpers for URL and status
import { buildGuestVerificationUrl, getGuestVisitStatus } from '../../services/guestService'

// Format date/time values for display
function formatDateTime(value) {
  return value ? new Date(value).toLocaleString() : '-'
}

// GuestPassCard shows QR result after save and for history view
function GuestPassCard({ visit, onCancel, onCreateAnother }) {
  // Build verification link from secure token
  const verificationUrl = buildGuestVerificationUrl(visit.qr_token)

  // Calculate current pass status
  const status = visit.computed_status || getGuestVisitStatus(visit)

  // Guest names come from child rows
  const guestNames = (visit.guest_members || [])
    .map((guest) => guest.full_name)
    .filter(Boolean)
    .join(', ')

  // Share pass through browser share API, or copy link as fallback
  const handleShare = async () => {
    // Web Share API works on many mobile browsers
    if (navigator.share) {
      await navigator.share({
        title: 'Guest QR Pass',
        text: `Guest pass for ${guestNames || 'guest visit'}`,
        url: verificationUrl,
      })
      return
    }

    // Fallback copies the verification URL
    await navigator.clipboard.writeText(verificationUrl)
    window.alert('Guest pass link copied.')
  }

  // Download the visible QR canvas as PNG
  const handleDownloadQr = () => {
    const canvas = document.getElementById(`guest-qr-${visit.id}`)

    if (!canvas) {
      return
    }

    const link = document.createElement('a')
    link.href = canvas.toDataURL('image/png')
    link.download = `guest-pass-${visit.id}.png`
    link.click()
  }

  // Return QR pass card
  return (
    <section className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
        {/* QR code */}
        <div className="guest-qr-surface rounded-2xl bg-slate-50 p-4">
          <QRCodeCanvas id={`guest-qr-${visit.id}`} value={verificationUrl} size={180} />
        </div>

        {/* Pass details */}
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold uppercase tracking-wide text-emerald-700">
            Guest Pass Created
          </p>
          <h2 className="mt-2 text-2xl font-bold text-slate-950">
            {guestNames || 'Guest Visit'}
          </h2>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <p className="text-sm text-slate-500">
              <span className="font-bold text-slate-700">Property:</span>{' '}
              {visit.building_id}
            </p>
            <p className="text-sm text-slate-500">
              <span className="font-bold text-slate-700">Unit:</span> {visit.flat_number}
            </p>
            <p className="text-sm text-slate-500">
              <span className="font-bold text-slate-700">From:</span>{' '}
              {formatDateTime(visit.valid_from)}
            </p>
            <p className="text-sm text-slate-500">
              <span className="font-bold text-slate-700">To:</span>{' '}
              {formatDateTime(visit.valid_until)}
            </p>
            <p className="text-sm text-slate-500">
              <span className="font-bold text-slate-700">Guests:</span>{' '}
              {visit.guest_count}
            </p>
            <p className="text-sm text-slate-500">
              <span className="font-bold text-slate-700">Status:</span>{' '}
              <span className="font-bold text-emerald-700">{status}</span>
            </p>
          </div>

          {/* Vehicle information if provided */}
          {(visit.guest_members || []).some((guest) => guest.vehicle_number) && (
            <p className="mt-3 text-sm text-slate-500">
              <span className="font-bold text-slate-700">Vehicle:</span>{' '}
              {(visit.guest_members || [])
                .map((guest) => guest.vehicle_number)
                .filter(Boolean)
                .join(', ')}
            </p>
          )}

          {/* Action buttons */}
          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-bold text-white hover:bg-emerald-700"
            >
              <Share2 size={16} />
              Share Pass
            </button>
            <button
              type="button"
              onClick={handleDownloadQr}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-bold text-slate-700 hover:bg-slate-50"
            >
              <Download size={16} />
              Download QR
            </button>
            <button
              type="button"
              onClick={() => navigator.clipboard.writeText(verificationUrl)}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-bold text-slate-700 hover:bg-slate-50"
            >
              <Copy size={16} />
              Copy Link
            </button>
            {status !== 'Cancelled' && (
              <button
                type="button"
                onClick={() => onCancel(visit)}
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-red-200 px-4 text-sm font-bold text-red-600 hover:bg-red-50"
              >
                <Trash2 size={16} />
                Cancel Pass
              </button>
            )}
            {onCreateAnother && (
              <button
                type="button"
                onClick={onCreateAnother}
                className="inline-flex h-10 items-center rounded-xl border border-slate-200 px-4 text-sm font-bold text-slate-700 hover:bg-slate-50"
              >
                Create Another Guest Pass
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

// Export QR pass card
export default GuestPassCard
