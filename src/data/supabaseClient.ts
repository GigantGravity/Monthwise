import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/** null = kein Supabase konfiguriert: die App läuft dann nur lokal im Browser, ohne Konto und Sync */
export const supabaseClient: SupabaseClient | null = supabaseUrl && supabaseAnonKey ? createClient(supabaseUrl, supabaseAnonKey) : null

export const isCloudSyncEnabled = supabaseClient !== null
