// Import React StrictMode to highlight potential problems during development
import { StrictMode } from 'react'

// Import createRoot to mount the React app into the browser
import { createRoot } from 'react-dom/client'

// Import Provider so React components can read Redux state
import { Provider } from 'react-redux'

// Import global CSS and Tailwind CSS styles
import './index.css'

// Import the main App component
import App from './App.jsx'

// Import the Redux store
import { store } from './redux/store'

// Render the React app inside the HTML element with id="root"
createRoot(document.getElementById('root')).render(
  <StrictMode>
    {/* Provider makes Redux auth/profile state available everywhere */}
    <Provider store={store}>
      <App />
    </Provider>
  </StrictMode>,
)
