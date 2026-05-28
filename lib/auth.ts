import { createClient } from './supabase/server';
import { redirect } from 'next/navigation';
import type { Profile } from './supabase/types';

/** Get the signed-in user's profile, or redirect to /login. */
export async function getCurrentProfile(): Promise<Profile> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  const p = profile as Profile | null;
  if (error || !p || !p.is_active) redirect('/login');
  return p;
}

/** Require admin; otherwise redirect to dashboard home. */
export async function requireAdmin(): Promise<Profile> {
  const profile = await getCurrentProfile();
  if (profile.role !== 'admin') redirect('/');
  return profile;
}

export function isAdmin(profile: Profile | null) {
  return !!profile && profile.role === 'admin' && profile.is_active;
}
