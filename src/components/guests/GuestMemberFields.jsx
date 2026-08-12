// GuestMemberFields renders one guest details card
function GuestMemberFields({ guest, guestIndex, onGuestChange }) {
  // Shared input styles keep the form visually consistent
  const inputClass =
    'h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm outline-none focus:border-emerald-500'

  // Function to update one property for this guest
  const updateGuestField = (fieldName, value) => {
    // Parent owns the guests array, so send index + field change upward
    onGuestChange(guestIndex, fieldName, value)
  }

  // Return one guest card
  return (
    <section className="rounded-2xl bg-slate-50 p-4">
      {/* Card title */}
      <h3 className="text-sm font-bold text-slate-700">Guest {guestIndex + 1}</h3>

      {/* Guest fields */}
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        <input
          type="text"
          value={guest.fullName}
          onChange={(event) => updateGuestField('fullName', event.target.value)}
          placeholder="Full name"
          className={inputClass}
        />
        <input
          type="tel"
          value={guest.phone}
          onChange={(event) => updateGuestField('phone', event.target.value)}
          placeholder="Phone number"
          className={inputClass}
        />
        <input
          type="text"
          value={guest.vehicleNumber}
          onChange={(event) => updateGuestField('vehicleNumber', event.target.value)}
          placeholder="Vehicle no. (optional)"
          className={inputClass}
        />
        <input
          type="number"
          min="0"
          max="120"
          value={guest.age}
          onChange={(event) => updateGuestField('age', event.target.value)}
          placeholder="Age"
          className={inputClass}
        />
      </div>
    </section>
  )
}

// Export guest card
export default GuestMemberFields
