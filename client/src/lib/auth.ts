import { supabase } from './supabase'
import type { User, Session } from '@supabase/supabase-js'

export const getAuthHeaders = async () => {
  if (!supabase) {
    // Development fallback with mock auth
    return {
      'Authorization': 'Bearer dev-token',
      'Content-Type': 'application/json'
    }
  }

  const { data: { session } } = await supabase.auth.getSession()
  
  if (!session?.access_token) {
    throw new Error('No active session')
  }
  
  return {
    'Authorization': `Bearer ${session.access_token}`,
    'Content-Type': 'application/json'
  }
}

export const getCurrentUser = async (): Promise<User | null> => {
  if (!supabase) return null
  
  const { data: { user } } = await supabase.auth.getUser()
  return user
}

export const getCurrentSession = async (): Promise<Session | null> => {
  if (!supabase) return null
  
  const { data: { session } } = await supabase.auth.getSession()
  return session
}