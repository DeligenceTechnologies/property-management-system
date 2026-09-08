// Import useEffect to run code when the app first opens
import { useEffect } from 'react'

// Import BrowserRouter to enable page navigation in React
import { BrowserRouter } from 'react-router-dom'

// Import useDispatch to run Redux actions
import { useDispatch, useSelector } from 'react-redux'

// Import all application routes from one separate file
import AppRoutes from './routes/AppRoutes'

// Import action that restores the current Supabase session into Redux
import { loadCurrentSession } from './redux/slices/authSlice'
import { disconnectOneSignalUser, identifyOneSignalUser } from './services/oneSignalService'

// Main App component starts here
function App() {
  // Dispatch lets this component run Redux actions
  const dispatch = useDispatch()

  // Read the restored session so OneSignal can target the correct account.
  const { isAuthenticated, profile, sessionChecked } = useSelector((state) => state.auth)

  // Load logged-in user and profile once when the app starts
  useEffect(() => {
    // Dispatch profile after page refresh if Supabase still has a session
    dispatch(loadCurrentSession())
  }, [dispatch])

  // Associate this browser subscription after login or session restoration.
  useEffect(() => {
    if (!sessionChecked) return

    if (isAuthenticated && profile?.id) {
      identifyOneSignalUser(profile.id)
      return
    }

    disconnectOneSignalUser()
  }, [isAuthenticated, profile?.id, sessionChecked])

  // Return the router wrapper for the full application
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  )
}

// Export App so main.jsx can render it
export default App
