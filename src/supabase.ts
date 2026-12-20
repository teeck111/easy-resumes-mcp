import { createClient, SupabaseClient, Session } from '@supabase/supabase-js';
import ws from 'ws';

// Public values — already embedded in the frontend bundle
const SUPABASE_URL = 'https://nldpbxwszofkbzbmchrc.supabase.co';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY_OVERRIDE || 'sb_publishable_YE9vlbYdxcZDd7VCv-iqKw_Wal8CrF7';
export const API_BASE_URL = 'https://easyresumesbackend.salmondune-3084bbb3.westus2.azurecontainerapps.io';

const supabase: SupabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  realtime: { transport: ws as any },
});

let currentSession: Session | null = null;

export async function authenticate(): Promise<void> {
  const email = process.env.EASY_RESUMES_EMAIL;
  const password = process.env.EASY_RESUMES_PASSWORD;

  if (!email || !password) {
    throw new Error(
      'Missing EASY_RESUMES_EMAIL or EASY_RESUMES_PASSWORD environment variables'
    );
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    throw new Error(`Authentication failed: ${error.message}`);
  }

  currentSession = data.session;
}

export async function getAccessToken(): Promise<string> {
  // Always fetch the latest session — the Supabase client auto-refreshes
  // expired JWTs, so this avoids stale-token errors.
  const { data } = await supabase.auth.getSession();
  if (data.session) {
    currentSession = data.session;
  }
  if (!currentSession?.access_token) {
    throw new Error('Not authenticated. Call authenticate() first.');
  }
  return currentSession.access_token;
}

export async function getUserId(): Promise<string> {
  const { data } = await supabase.auth.getSession();
  if (data.session) {
    currentSession = data.session;
  }
  if (!currentSession?.user?.id) {
    throw new Error('Not authenticated. Call authenticate() first.');
  }
  return currentSession.user.id;
}

export { supabase };
