'use client';
import { createBrowserClient } from '@supabase/ssr';

// We intentionally do NOT pass a generic <Database> here.
// Run `npm run db:types` after Supabase is provisioned to generate proper types.
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
