// Import amenity icon map
import { amenityIcons } from './amenityIcons'

// AmenityCard renders one selectable amenity card
function AmenityCard({ amenity, isSelected, onSelect }) {
  const AmenityIcon = amenityIcons[amenity.iconName]

  return (
    <button
      type="button"
      onClick={() => onSelect(amenity)}
      className={`rounded-2xl border p-5 text-left shadow-sm transition ${
        isSelected
          ? 'border-violet-300 bg-violet-50 ring-2 ring-violet-100'
          : 'border-slate-100 bg-white hover:border-violet-200 hover:bg-slate-50'
      }`}
    >
      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
        {AmenityIcon && <AmenityIcon size={22} />}
      </div>
      <h3 className="mt-4 text-lg font-bold text-slate-950">{amenity.name}</h3>
      <p className="mt-1 text-sm font-semibold text-slate-500">{amenity.description}</p>
    </button>
  )
}

// Export card so the grid can map amenities
export default AmenityCard
