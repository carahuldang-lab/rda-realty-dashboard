'use client';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import type { Profile } from '@/lib/supabase/types';
import { LogOut } from 'lucide-react';

export default function Topbar({ profile }: { profile: Profile }) {
  const router = useRouter();
  const supabase = createClient();

  async function signOut() {
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  }

  return (
    <header className="h-14 bg-white border-b border-slate-200 flex items-center justify-between px-6">
      <div className="text-sm text-slate-600">
        Welcome, <span className="font-medium text-slate-900">{profile.full_name || profile.email}</span>
        <span className="ml-2 px-2 py-0.5 text-[10px] uppercase rounded-full bg-slate-100 text-slate-600">
          {profile.role}
        </span>
      </div>
      <button onClick={signOut} className="flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900">
        <LogOut className="w-4 h-4" /> Sign out
      </button>
    </header>
  );
}
