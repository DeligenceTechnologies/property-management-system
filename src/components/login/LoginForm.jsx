// Import useState to track selected role on the UI
import { useState } from 'react'

// Import useNavigate to move users to the correct dashboard page
import { useNavigate } from 'react-router-dom'

// Import Redux hooks for dispatching login and reading auth state
import { useDispatch, useSelector } from 'react-redux'

// Import icons used inside the login form
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail } from 'lucide-react'

// Import role selector component
import RoleSelector from './RoleSelector'

// Import Redux login action
import { loginWithEmail } from '../../redux/slices/authSlice'
import { requestBrowserNotificationPermission } from '../../services/browserNotificationPermission'

// LoginForm component starts here
function LoginForm() {
  // Hook for changing pages after login
  const navigate = useNavigate()

  // Dispatch lets this form run Redux auth actions
  const dispatch = useDispatch()

  // Read global loading and error state from Redux
  const { loading, error } = useSelector((state) => state.auth)

  // State for selected role
  const [selectedRole, setSelectedRole] = useState('tenant')

  // State for email input value
  const [email, setEmail] = useState('')

  // State for password input value
  const [password, setPassword] = useState('')

  // State for showing or hiding password text
  const [showPassword, setShowPassword] = useState(false)

  // Function to handle role selection
  const handleRoleChange = (role) => {
    setSelectedRole(role)
  }

  // Function to handle form submit
  const handleLogin = async (event) => {
    event.preventDefault()

    // The Login click (or Enter key) supplies the browser's required user gesture.
    requestBrowserNotificationPermission()

    // Dispatch profile after login and store it in Redux
    const result = await dispatch(loginWithEmail({ email, password }))

    // Stop if Redux login action failed
    if (!loginWithEmail.fulfilled.match(result)) {
      return
    }

    // Read role from Redux action result, not from the selected tab
    const profileRole = result.payload.profile.role

    // Route by the Supabase profile role, even if a different tab is selected
    if (profileRole === 'manager') {
      navigate('/manager')
      return
    }

    // Route tenant users to tenant dashboard
    if (profileRole === 'tenant') {
      navigate('/tenant')
      return
    }
  }

  // Return UI for the login form
  return (
    <div className="w-full max-w-115">
      {/* Login heading */}
      <div className="text-center">
        <h2 className="text-4xl font-bold text-slate-950">Welcome Back!</h2>
        <p className="mt-3 text-base font-medium text-slate-500">
          Login to your account to continue
        </p>
      </div>

      {/* Login form */}
      <form className="mt-10" onSubmit={handleLogin}>
        {/* Role selector */}
        <RoleSelector selectedRole={selectedRole} onRoleChange={handleRoleChange} />

        {/* Email input */}
        <div className="mt-8">
          <label htmlFor="email" className="text-sm font-semibold text-slate-800">
            Email Address
          </label>

          <div className="mt-3 flex h-14 min-w-0 items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 shadow-sm focus-within:border-emerald-500 focus-within:ring-4 focus-within:ring-emerald-100">
            <Mail size={20} className="shrink-0 text-slate-500" />
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Enter your email"
              className="h-full min-w-0 flex-1 border-0 bg-transparent text-base text-slate-900 outline-none placeholder:text-slate-400"
            />
          </div>
        </div>

        {/* Password input */}
        <div className="mt-6">
          <label htmlFor="password" className="text-sm font-semibold text-slate-800">
            Password
          </label>

          <div className="mt-3 flex h-14 min-w-0 items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 shadow-sm focus-within:border-emerald-500 focus-within:ring-4 focus-within:ring-emerald-100">
            <LockKeyhole size={20} className="shrink-0 text-slate-500" />
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
              className="h-full min-w-0 flex-1 border-0 bg-transparent text-base text-slate-900 outline-none placeholder:text-slate-400"
            />
            <button
              type="button"
              onClick={() => setShowPassword((currentValue) => !currentValue)}
              className="shrink-0 text-slate-500 hover:text-emerald-600"
            >
              {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          </div>
        </div>

        {/* Error message */}
        {error && (
          <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">
            {error}
          </p>
        )}

        {/* Login button */}
        <button
          type="submit"
          disabled={loading}
          className="mt-7 flex h-14 w-full items-center justify-center rounded-xl bg-emerald-600 px-5 text-base font-bold text-white shadow-xl shadow-emerald-600/25 transition duration-200 hover:bg-emerald-700"
        >
          <span className="flex-1 text-center">{loading ? 'Logging in...' : 'Login'}</span>
          <ArrowRight size={24} />
        </button>
      </form>

      {/* Footer text */}
      <p className="mt-12 text-center text-sm font-medium text-slate-400">
        © Property Management System
      </p>
    </div>
  )
}

// Export component so Login.jsx can use it
export default LoginForm
