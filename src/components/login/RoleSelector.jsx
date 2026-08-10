// Import icons for role buttons
import { BriefcaseBusiness, UserRound } from 'lucide-react'

// RoleSelector component receives the selected role and role change function
function RoleSelector({ selectedRole, onRoleChange }) {
  // Store available roles in an array so buttons are easy to create
  const roles = [
    {
      id: 'tenant',
      label: 'Tenant',
      icon: UserRound,
    },
    {
      id: 'manager',
      label: 'Manager',
      icon: BriefcaseBusiness,
    },
  ]

  // Return role selector buttons
  return (
    <div className="grid grid-cols-2 rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
      {roles.map((role) => {
        // Store icon component in a variable before using it
        const RoleIcon = role.icon

        // Check if this role is currently selected
        const isSelected = selectedRole === role.id

        // Return one role button
        return (
          <button
            key={role.id}
            type="button"
            onClick={() => onRoleChange(role.id)}
            className={`flex h-12 items-center justify-center gap-2 rounded-lg text-sm font-semibold transition duration-200 sm:h-14 sm:text-base ${
              isSelected
                ? 'bg-emerald-500 text-white shadow-md shadow-emerald-600/25'
                : 'bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            <RoleIcon size={20} strokeWidth={2.1} />
            <span>{role.label}</span>
          </button>
        )
      })}
    </div>
  )
}

// Export component so LoginForm can use it
export default RoleSelector
