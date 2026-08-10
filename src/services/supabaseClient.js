// Import createClient from Supabase JavaScript library
import { createClient } from '@supabase/supabase-js'

// Read Supabase project URL from Vite environment variables
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL

// Read Supabase anon public key from Vite environment variables
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// Create one Supabase client for the whole React app
export const supabase = createClient(supabaseUrl, supabaseAnonKey)
