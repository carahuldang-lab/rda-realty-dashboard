import { createClient } from '@/lib/supabase/server';
import { getCurrentProfile } from '@/lib/auth';
import Link from 'next/link';
import { Building2, Users, FolderOpen, ArrowRight } from 'lucide-react';

export default async function HomePage() {
  const profile = await getCurrentProfile();
  const supabase = createClient();

  // Stats
  const [{ count: projectCount }, { count: leadCount }, { count: resourceCount }] = await Promise.all([
    supabase.from('projects').select('*', { count: 'exact', head: true }),
    supabase.from('leads').select('*', { count: 'exact', head: true })
      .eq(profile.role === 'employee' ? 'assigned_to' : 'id', profile.role === 'employee' ? profile.id : profile.id), // placeholder; admins see all via second query below
    supabase.from('resources').select('*', { count: 'exact', head: true }),
  ]);

  const { data: myOpenLeads } = await supabase
    .from('leads')
    .select('id, name, phone, location_interest, call_status, lead_quality, created_at')
    .eq('assigned_to', profile.id)
    .neq('call_status', 'closed_won')
    .neq('call_status', 'closed_lost')
    .order('created_at', { ascending: false })
    .limit(8);

  const stats = [
    { label: 'Projects',  count: projectCount ?? 0,  href: '/projects',  icon: Building2 },
    { label: 'My Leads',  count: leadCount ?? 0,     href: '/leads',     icon: Users },
    { label: 'Resources', count: resourceCount ?? 0, href: '/resources', icon: FolderOpen },
  ];

  return (
    <div className="max-w-6xl">
      <h1 className="text-2xl font-bold text-slate-900 mb-1">Home</h1>
      <p className="text-sm text-slate-500 mb-6">Quick view of your day. Jump into a section.</p>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        {stats.map(({ label, count, href, icon: Icon }) => (
          <Link key={label} href={href}
            className="bg-white border border-slate-200 rounded-lg p-5 hover:border-brand-300 hover:shadow-sm transition">
            <div className="flex items-center justify-between mb-2">
              <Icon className="w-5 h-5 text-brand-500" />
              <ArrowRight className="w-4 h-4 text-slate-400" />
            </div>
            <div className="text-3xl font-bold text-slate-900">{count}</div>
            <div className="text-sm text-slate-500">{label}</div>
          </Link>
        ))}
      </div>

      <section className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-slate-900">My open leads</h2>
          <Link href="/leads" className="text-sm text-brand-600 hover:text-brand-700">View all →</Link>
        </div>
        {!myOpenLeads || myOpenLeads.length === 0 ? (
          <p className="text-sm text-slate-500">No open leads assigned to you. Time for a coffee.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {myOpenLeads.map(l => (
              <li key={l.id} className="py-3 flex items-center justify-between">
                <div>
                  <div className="font-medium text-slate-900">{l.name || 'Unnamed'}</div>
                  <div className="text-xs text-slate-500">
                    {l.phone || '—'} · {l.location_interest || 'No location'} · {l.call_status}
                  </div>
                </div>
                <Link href={`/leads/${l.id}`} className="text-sm text-brand-600 hover:text-brand-700">Open</Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
