// Import reusable amenity card
import AmenityCard from './AmenityCard'

// AmenityGrid maps the amenity configuration into cards
function AmenityGrid({ amenities, selectedAmenity, onSelectAmenity }) {
  return (
    <section className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {amenities.map((amenity) => (
        <AmenityCard
          key={amenity.id}
          amenity={amenity}
          isSelected={selectedAmenity?.id === amenity.id}
          onSelect={onSelectAmenity}
        />
      ))}
    </section>
  )
}

// Export grid for tenant page
export default AmenityGrid
