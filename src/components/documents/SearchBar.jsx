// Import search icon
import { Search } from 'lucide-react'

// SearchBar receives value and onChange as props from the parent page
function SearchBar({ value, onChange }) {
  // Return reusable search input
  return (
    <div className="flex h-12 items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 shadow-sm focus-within:border-teal-500 focus-within:ring-4 focus-within:ring-teal-50">
      <Search size={18} className="text-teal-500" />
      <input
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Search by document name"
        className="h-full flex-1 border-0 bg-transparent text-sm font-medium text-slate-900 outline-none placeholder:text-slate-400"
      />
    </div>
  )
}

// Export SearchBar for document pages
export default SearchBar
