// Import Redux Toolkit helpers for slices and async actions
import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'

// Import Supabase client for auth and profile requests
import { supabase } from '../../services/supabaseClient'

// Build one clean profile object for Redux
function buildProfile(user, profile) {
  return {
    // Supabase Auth user id
    id: profile.id,

    // User name shown in headers and profile pages
    full_name: profile.full_name || '',

    // Email usually comes from Supabase Auth; profiles.email is useful for manager views
    email: user.email || profile.email || '',

    // Role controls routing and permissions
    role: profile.role || '',

    // Tenant property details used by documents and tenant profile
    building_id: profile.building_id || '',
    floor: profile.floor || '',
    flat_number: profile.flat_number || '',
    parking_slot_allotted: profile.parking_slot_allotted || '',

    // Editable contact details
    phone: profile.phone || '',
    emergency_contact: profile.emergency_contact || '',
    total_family_members: profile.total_family_members || '',

    // Manager profile details
    house_address: profile.house_address || '',
    age: profile.age || '',
  }
}

// Load profile for the currently logged-in Supabase user
async function loadProfileForUser(user) {
  // Read one row from profiles using the Auth user id
  const { data: profileData, error: profileError } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  // Stop if the profile row is missing or blocked by RLS
  if (profileError || !profileData) {
    throw new Error(profileError?.message || 'Profile not found.')
  }

  // Return normalized data for Redux
  return {
    currentUser: user,
    profile: buildProfile(user, profileData),
  }
}

// Login user and immediately store the profile in Redux
export const loginWithEmail = createAsyncThunk(
  'auth/loginWithEmail',
  async ({ email, password }) => {
    // Ask Supabase Auth to verify email and password
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })

    // Stop if login failed
    if (error) {
      throw new Error(error.message)
    }

    // Load the user's profile once after login
    return loadProfileForUser(data.user)
  },
)

// Load current session when the app refreshes
export const loadCurrentSession = createAsyncThunk('auth/loadCurrentSession', async () => {
  // Ask Supabase whether a user is already logged in
  const { data, error } = await supabase.auth.getUser()

  // Stop with a simple unauthenticated state when there is no user
  if (error || !data?.user) {
    return {
      currentUser: null,
      profile: null,
    }
  }

  // Load profile for the existing session
  return loadProfileForUser(data.user)
})

// Update editable profile fields in Supabase and Redux
export const updateProfile = createAsyncThunk(
  'auth/updateProfile',
  async ({ userId, updates }, { getState }) => {
    // Get current Auth user from Redux before updating
    const { currentUser, profile } = getState().auth

    // Email belongs to Supabase Auth, so handle it separately from profiles
    const { email, ...profileUpdates } = updates

    // Keep a copy of the latest Auth user for rebuilding Redux profile
    let latestUser = currentUser

    // Update Auth email only when the user changed it
    if (email && email !== currentUser.email) {
      const { data: emailData, error: emailError } = await supabase.auth.updateUser({
        email,
      })

      // Stop if Supabase Auth rejects the email update
      if (emailError) {
        throw new Error(emailError.message)
      }

      // Supabase may require email confirmation before the email fully changes
      latestUser = {
        ...currentUser,
        ...emailData.user,
        email,
      }
    }

    // Save allowed profile updates in Supabase and ask for the updated row id
    const { data: updatedRows, error } = await supabase
      .from('profiles')
      .update(profileUpdates)
      .eq('id', userId)
      .select('id')

    // Stop if Supabase rejects the update
    if (error) {
      throw new Error(error.message)
    }

    // Stop if RLS allowed the request but updated zero rows
    if (!updatedRows || updatedRows.length === 0) {
      throw new Error('Profile was not saved.')
    }

    // Merge updated fields locally so Redux does not depend on a returned row
    return buildProfile(latestUser, {
      ...profile,
      ...profileUpdates,
    })
  },
)

// Update only the tenant fields that tenants are allowed to edit themselves
export const updateTenantOwnProfile = createAsyncThunk(
  'auth/updateTenantOwnProfile',
  async ({ updates }, { getState }) => {
    // Get current Auth user and profile from Redux
    const { currentUser, profile } = getState().auth

    // Call a secure database function that updates only tenant personal fields
    const { data, error } = await supabase
      .rpc('update_own_tenant_profile', {
        input_phone: updates.phone || null,
        input_emergency_contact: updates.emergency_contact || null,
        input_total_family_members: updates.total_family_members || null,
      })
      .single()

    // Stop if Supabase rejects the secure profile update
    if (error) {
      throw new Error(error.message)
    }

    // Merge the returned fields into Redux profile
    return buildProfile(currentUser, {
      ...profile,
      ...data,
    })
  },
)

// Logout user from Supabase and clear Redux state
export const logoutUser = createAsyncThunk('auth/logoutUser', async () => {
  // End the Supabase Auth session
  const { error } = await supabase.auth.signOut()

  // Stop if Supabase cannot sign out
  if (error) {
    throw new Error(error.message)
  }

  // Redux state is cleared in extraReducers
  return true
})

// Initial auth state for Redux
const initialState = {
  currentUser: null,
  profile: null,
  loading: false,
  sessionChecked: false,
  error: '',
  role: '',
  isAuthenticated: false,
}

// Create the auth slice
const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    // Clear Redux on logout or manual reset
    clearAuthState: () => initialState,
  },
  extraReducers: (builder) => {
    builder
      // Login loading state starts
      .addCase(loginWithEmail.pending, (state) => {
        state.loading = true
        state.error = ''
      })

      // Save logged-in user and profile after login
      .addCase(loginWithEmail.fulfilled, (state, action) => {
        state.loading = false
        state.sessionChecked = true
        state.currentUser = action.payload.currentUser
        state.profile = action.payload.profile
        state.role = action.payload.profile.role
        state.isAuthenticated = true
      })

      // Save login error
      .addCase(loginWithEmail.rejected, (state, action) => {
        state.loading = false
        state.sessionChecked = true
        state.error = action.error.message
      })

      // Session loading starts when app refreshes
      .addCase(loadCurrentSession.pending, (state) => {
        state.loading = true
        state.error = ''
      })

      // Save existing logged-in session
      .addCase(loadCurrentSession.fulfilled, (state, action) => {
        state.loading = false
        state.sessionChecked = true
        state.currentUser = action.payload.currentUser
        state.profile = action.payload.profile
        state.role = action.payload.profile?.role || ''
        state.isAuthenticated = Boolean(action.payload.currentUser)
      })

      // Save session load error
      .addCase(loadCurrentSession.rejected, (state, action) => {
        state.loading = false
        state.sessionChecked = true
        state.error = action.error.message
      })

      // Profile update loading starts
      .addCase(updateProfile.pending, (state) => {
        state.loading = true
        state.error = ''
      })

      // Replace old profile with updated profile
      .addCase(updateProfile.fulfilled, (state, action) => {
        state.loading = false
        state.profile = action.payload
        state.role = action.payload.role
      })

      // Save update error
      .addCase(updateProfile.rejected, (state, action) => {
        state.loading = false
        state.error = action.error.message
      })

      // Tenant personal profile update loading starts
      .addCase(updateTenantOwnProfile.pending, (state) => {
        state.loading = true
        state.error = ''
      })

      // Replace old tenant profile with secure updated profile
      .addCase(updateTenantOwnProfile.fulfilled, (state, action) => {
        state.loading = false
        state.profile = action.payload
        state.role = action.payload.role
      })

      // Save tenant profile update error
      .addCase(updateTenantOwnProfile.rejected, (state, action) => {
        state.loading = false
        state.error = action.error.message
      })

      // Clear Redux state after Supabase signOut
      .addCase(logoutUser.fulfilled, () => ({
        ...initialState,
        sessionChecked: true,
      }))
  },
})

// Export action for manual clearing if needed later
export const { clearAuthState } = authSlice.actions

// Export reducer for store.js
export default authSlice.reducer
