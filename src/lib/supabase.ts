import { createClient } from '@supabase/supabase-js';

// Retrieve values with local storage override fallback for absolute convenience!
const getSupabaseConfig = () => {
  let localUrl = localStorage.getItem('supabase_url_override');
  let localKey = localStorage.getItem('supabase_anon_key_override');
  const forceSim = localStorage.getItem('supabase_force_simulator') === 'true';

  // If local storage overrides contain stale placeholder or Stack Auth credentials, discard them
  if (localUrl && localUrl.includes('placeholder-project')) {
    localStorage.removeItem('supabase_url_override');
    localUrl = null;
  }
  if (localKey && (localKey.includes('.placeholder') || localKey.startsWith('sb_publishable_'))) {
    localStorage.removeItem('supabase_anon_key_override');
    localKey = null;
  }

  const rawUrl = (localUrl || import.meta.env.VITE_SUPABASE_URL || 'https://hvwdcsdbqpuqnsacqdpb.supabase.co').trim();
  const rawKey = (localKey || import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh2d2Rjc2RicXB1cW5zYWNxZHBiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODEwNDEyMzAsImV4cCI6MjA5NjYxNzIzMH0.hU0KeR0nD0dU8mm_3yc5XfVxJ7iUGG123KtP8BsrP-Q').trim();
  
  // A real Supabase anon key is always a JWT token starting with 'eyJ...'
  const isKeyInvalid = !rawKey || !rawKey.startsWith('eyJ');
  const isPlaceholder = rawUrl.includes('placeholder-project') || rawKey.includes('.placeholder') || isKeyInvalid || forceSim;

  // Use a fallback JWT token for createClient if in simulator mode to prevent gotrue-js from throwing on load
  const url = isPlaceholder ? 'https://placeholder-project.supabase.co' : rawUrl;
  const key = isPlaceholder ? 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBsYWNlaG9sZGVyIn0.dummy-signature' : rawKey;

  return { url, key, isPlaceholder, rawUrl, rawKey, forceSim };
};

export const { url: supabaseUrl, key: supabaseAnonKey, isPlaceholder, rawUrl, rawKey, forceSim } = getSupabaseConfig();

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export const updateSupabaseCredentials = (newUrl: string, newKey: string) => {
  localStorage.setItem('supabase_url_override', newUrl.trim());
  localStorage.setItem('supabase_anon_key_override', newKey.trim());
  // Disable force simulator when saving new credentials to try connecting
  localStorage.removeItem('supabase_force_simulator');
  window.location.reload();
};

export const setForceSimulator = (force: boolean) => {
  if (force) {
    localStorage.setItem('supabase_force_simulator', 'true');
  } else {
    localStorage.removeItem('supabase_force_simulator');
  }
  window.location.reload();
};

export const clearSupabaseCredentials = () => {
  localStorage.removeItem('supabase_url_override');
  localStorage.removeItem('supabase_anon_key_override');
  localStorage.removeItem('supabase_force_simulator');
  window.location.reload();
};

