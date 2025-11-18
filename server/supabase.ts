import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;

// Only initialize Supabase if credentials are available
// In development mode, we use mock authentication with dev-token
const hasSupabaseCredentials = supabaseUrl && supabaseServiceKey && supabaseAnonKey;

// Service role client for server-side operations
export const supabaseAdmin: SupabaseClient | null = hasSupabaseCredentials
  ? createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    })
  : null;

// Regular client for auth verification
export const supabase: SupabaseClient | null = hasSupabaseCredentials
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;