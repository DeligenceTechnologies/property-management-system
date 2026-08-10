// Import useEffect to run code when the app first opens
import { useEffect } from 'react'

// Import BrowserRouter to enable page navigation in React
import { BrowserRouter } from 'react-router-dom'

// Import useDispatch to run Redux actions
import { useDispatch } from 'react-redux'

// Import all application routes from one separate file
import AppRoutes from './routes/AppRoutes'

// Import action that restores the current Supabase session into Redux
import { loadCurrentSession } from './redux/slices/authSlice'

// Main App component starts here
function App() {
  // Dispatch lets this component run Redux actions
  const dispatch = useDispatch()

  // Load logged-in user and profile once when the app starts
  useEffect(() => {
    // Dispatch profile after page refresh if Supabase still has a session
    dispatch(loadCurrentSession())
  }, [dispatch])

  // Return the router wrapper for the full application
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  )
}

// Export App so main.jsx can render it
export default App
