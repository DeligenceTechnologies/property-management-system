// Import shared time slots
import { AMENITY_TIME_SLOTS } from '../../services/amenityService'

// TimeSlotSelector renders clickable and disabled booking slots
function TimeSlotSelector({ selectedSlot, unavailableSlots, onSelectSlot }) {
  return (
    <div>
      <label className="text-sm font-bold text-slate-600">Time Slot</label>
      <div className="mt-2 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {AMENITY_TIME_SLOTS.map((slot) => {
          const isBooked = unavailableSlots.includes(slot)
          const isSelected = selectedSlot === slot

          return (
            <button
              key={slot}
              type="button"
              disabled={isBooked}
              onClick={() => onSelectSlot(slot)}
              className={`rounded-xl border px-4 py-3 text-sm font-bold transition ${
                isBooked
                  ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400'
                  : isSelected
                    ? 'border-violet-600 bg-violet-600 text-white shadow-lg shadow-violet-600/20'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-violet-300'
              }`}
            >
              {slot}
              {isBooked && <span className="ml-2 text-xs">(Booked)</span>}
            </button>
          )
        })}
      </div>
    </div>
  )
}

// Export selector for booking form
export default TimeSlotSelector
