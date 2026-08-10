// Import configureStore from Redux Toolkit
import { configureStore } from '@reduxjs/toolkit'

// Import the authentication reducer
import authReducer from './slices/authSlice'

// Create the global Redux store for the application
export const store = configureStore({
  reducer: {
    // auth stores the logged-in user and profile for every page
    auth: authReducer,
  },
})
