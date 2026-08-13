// Import icon for add guest and submit actions
import { Plus, QrCode } from 'lucide-react'

// Import child component for dynamic guest fields
import GuestMemberFields from './GuestMemberFields'

// GuestVisitForm renders the invite form
function GuestVisitForm({
  validFrom,
  validUntil,
  numberOfGuests,
  guests,
  isSaving,
  errorMessage,
  maxGuests,
  onValidFromChange,
  onValidUntilChange,
  onNumberOfGuestsChange,
  onGuestChange,
  onAddGuest,
  onSubmit,
}) {
  // Shared input styles
  const inputClass =
    'mt-2 h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm outline-none focus:border-emerald-500'

  // Return invite form
  return (
    <form onSubmit={onSubmit} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      {/* Page heading follows the reference design */}
      <div>
        <p className="text-sm font-bold uppercase tracking-wide text-emerald-700">
          Guest Access
        </p>
        <h1 className="mt-2 text-3xl font-bold text-slate-950 sm:text-4xl">Invite a Guest</h1>
        <p className="mt-3 text-sm leading-6 text-slate-500">
          Set a visit window and add guest details. A QR pass is generated once you submit.
        </p>
      </div>

      {/* Error message */}
      {errorMessage && (
        <p className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">
          {errorMessage}
        </p>
      )}

      {/* Visit date/time window */}
      <div className="mt-6 grid gap-5 md:grid-cols-2">
        <label>
          <span className="text-sm font-bold text-slate-500">Visit from</span>
          <input
            type="datetime-local"
            value={validFrom}
            onChange={(event) => onValidFromChange(event.target.value)}
            className={inputClass}
          />
        </label>
        <label>
          <span className="text-sm font-bold text-slate-500">Visit to</span>
          <input
            type="datetime-local"
            value={validUntil}
            onChange={(event) => onValidUntilChange(event.target.value)}
            className={inputClass}
          />
        </label>
      </div>

      {/* Number of guests */}
      <div className="mt-5 max-w-44">
        <label>
          <span className="text-sm font-bold text-slate-500">Number of guests</span>
          <input
            type="number"
            min="1"
            max={maxGuests}
            value={numberOfGuests}
            onChange={(event) => onNumberOfGuestsChange(event.target.value)}
            className={inputClass}
          />
        </label>
      </div>

      {/* Dynamic guest array fields */}
      <div className="mt-6 space-y-4">
        {guests.map((guest, guestIndex) => (
          <GuestMemberFields
            key={guestIndex}
            guest={guest}
            guestIndex={guestIndex}
            onGuestChange={onGuestChange}
          />
        ))}
      </div>

      {/* Optional add guest details button */}
      <button
        type="button"
        onClick={onAddGuest}
        disabled={numberOfGuests >= maxGuests || isSaving}
        className="mt-5 inline-flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Plus size={18} />
        Add guest details
      </button>

      {/* Generate QR button */}
      <button
        type="submit"
        disabled={isSaving}
        className="mt-6 flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-violet-700 text-sm font-bold text-white shadow-lg shadow-violet-700/20 hover:bg-violet-800 disabled:cursor-not-allowed disabled:bg-violet-300"
      >
        <QrCode size={20} />
        {isSaving ? 'Generating...' : 'Generate QR Pass'}
      </button>
    </form>
  )
}

// Export guest visit form
export default GuestVisitForm
