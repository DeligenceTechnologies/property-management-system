// Import React hooks for local password form state
import { useEffect, useState } from 'react'

// Import router helper for redirecting after password setup
import { useNavigate } from 'react-router-dom'

// Import the main Supabase client used by authentication
import { supabase } from '../../services/supabaseClient'

// SetPassword page handles the Supabase invitation redirect
function SetPassword() {
  // Navigate sends user back to login after password is created
  const navigate = useNavigate()

  // Local state stores the two password inputs only in memory
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  // Local messages keep the page understandable for new users
  const [isReady, setIsReady] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  // Supabase invitation links create a temporary session in the browser
  useEffect(() => {
    const checkInvitationSession = async () => {
      // getSession checks whether Supabase has completed the invite link exchange
      const { data, error } = await supabase.auth.getSession()

      // Show a helpful message if the invitation link is expired or invalid
      if (error || !data.session) {
        setErrorMessage('Invitation session not found. Open the latest invitation email link.')
        setIsReady(true)
        return
      }

      // Page is ready when Supabase has an invitation session
      setIsReady(true)
    }

    // Run session check when page opens
    checkInvitationSession()
  }, [])

  // Save the password in Supabase Auth, never in profiles or Redux
  const handleSubmit = async (event) => {
    event.preventDefault()

    // Clear old messages
    setErrorMessage('')
    setSuccessMessage('')

    // Basic password validation
    if (!password) {
      setErrorMessage('Password is required.')
      return
    }

    if (password.length < 8) {
      setErrorMessage('Password must be at least 8 characters.')
      return
    }

    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match.')
      return
    }

    // Start saving
    setIsSaving(true)

    // updateUser stores the password inside Supabase Auth securely
    const { error } = await supabase.auth.updateUser({
      password,
    })

    // Stop if Supabase rejects the password update
    if (error) {
      setErrorMessage(error.message)
      setIsSaving(false)
      return
    }

    // Mark this tenant profile active after the password is safely stored in Auth
    await supabase.rpc('mark_current_profile_active')

    // Sign out the temporary invitation session so tenant logs in normally
    await supabase.auth.signOut()

    // Show success and redirect to existing login page
    setSuccessMessage('Password created successfully. Redirecting to login...')
    setIsSaving(false)

    // Small delay lets the tenant read the success message
    window.setTimeout(() => {
      navigate('/')
    }, 1200)
  }

  // Return password setup UI
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-8">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
      >
        {/* Page heading */}
        <p className="text-sm font-semibold uppercase tracking-wide text-violet-700">
          Tenant Invitation
        </p>
        <h1 className="mt-2 text-3xl font-bold text-slate-950">Set Your Password</h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          Create your password here. After this, use the normal login page with your
          email and password.
        </p>

        {/* Error message */}
        {errorMessage && (
          <p className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">
            {errorMessage}
          </p>
        )}

        {/* Success message */}
        {successMessage && (
          <p className="mt-5 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">
            {successMessage}
          </p>
        )}

        {/* Password inputs */}
        <div className="mt-6 space-y-5">
          <label>
            <span className="text-sm font-semibold text-slate-700">New Password</span>
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              disabled={!isReady || isSaving || Boolean(successMessage)}
              className="mt-2 h-12 w-full rounded-xl border border-slate-200 px-4 text-sm outline-none focus:border-violet-500 disabled:cursor-not-allowed disabled:bg-slate-100"
            />
          </label>

          <label>
            <span className="text-sm font-semibold text-slate-700">
              Confirm Password
            </span>
            <input
              type="password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              disabled={!isReady || isSaving || Boolean(successMessage)}
              className="mt-2 h-12 w-full rounded-xl border border-slate-200 px-4 text-sm outline-none focus:border-violet-500 disabled:cursor-not-allowed disabled:bg-slate-100"
            />
          </label>
        </div>

        {/* Submit button */}
        <button
          type="submit"
          disabled={!isReady || isSaving || Boolean(successMessage)}
          className="mt-6 h-12 w-full rounded-xl bg-violet-700 text-sm font-bold text-white shadow-lg shadow-violet-700/20 hover:bg-violet-800 disabled:cursor-not-allowed disabled:bg-violet-300"
        >
          {isSaving ? 'Setting Password...' : 'Set Password'}
        </button>
      </form>
    </main>
  )
}

// Export page for AppRoutes
export default SetPassword
