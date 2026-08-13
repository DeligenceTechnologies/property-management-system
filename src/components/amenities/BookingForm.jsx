// Import time slot component
import TimeSlotSelector from './TimeSlotSelector'

// BookingForm handles exclusive amenity booking UI
function BookingForm({
  selectedAmenity,
  bookingValues,
  unavailableSlots,
  isSubmitting,
  onChange,
  onSubmit,
}) {
  return (
    <form onSubmit={onSubmit} className="mt-8 border-t border-slate-200 pt-6">
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
          <span className="text-lg font-bold">{selectedAmenity.name.charAt(0)}</span>
        </div>
        <div>
          <h2 className="text-xl font-bold text-slate-950">{selectedAmenity.name}</h2>
          <p className="text-sm font-semibold text-slate-500">Requires manager approval</p>
        </div>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <div>
          <label className="text-sm font-bold text-slate-600">Date</label>
          <input
            type="date"
            value={bookingValues.bookingDate}
            onChange={(event) => onChange('bookingDate', event.target.value)}
            className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-violet-400"
          />
        </div>

        <div>
          <label className="text-sm font-bold text-slate-600">Guests / Capacity</label>
          <input
            type="number"
            min="1"
            max={selectedAmenity.capacity || 999}
            value={bookingValues.guestCount}
            onChange={(event) => onChange('guestCount', event.target.value)}
            className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-violet-400"
          />
        </div>
      </div>

      <div className="mt-5">
        <TimeSlotSelector
          selectedSlot={bookingValues.timeSlot}
          unavailableSlots={unavailableSlots}
          onSelectSlot={(slot) => onChange('timeSlot', slot)}
        />
      </div>

      <div className="mt-5">
        <label className="text-sm font-bold text-slate-600">Purpose / Reason</label>
        <textarea
          value={bookingValues.purpose}
          onChange={(event) => onChange('purpose', event.target.value)}
          rows="3"
          placeholder="Birthday party, family gathering, meeting, etc."
          className="mt-2 w-full resize-none rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-violet-400"
        />
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="mt-5 w-full rounded-xl bg-violet-600 px-5 py-4 text-sm font-bold text-white shadow-lg shadow-violet-600/20 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isSubmitting ? 'Requesting...' : 'Request Booking'}
      </button>
    </form>
  )
}

// Export booking form
export default BookingForm
