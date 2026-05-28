import { createClient } from '@/lib/supabase/server';
import Link from 'next/link';
import ProjectFilters from '@/components/projects/ProjectFilters';
import { formatINRRange, formatDate } from '@/lib/utils';
import { Plus } from 'lucide-react';
import { getCurrentProfile } from '@/lib/auth';

type Search = {
  q?: string; pin?: string; locality?: string; bhk?: string;
  budgetMin?: string; budgetMax?: string; status?: string; source?: string;
};

export default async function ProjectsPage({ searchParams }: { searchParams: Search }) {
  const profile = await getCurrentProfile();
  const supabase = createClient();

  let q = supabase.from('projects').select(
    'id, source, maharera_id, name, builder_name, locality, city, pin_code, status, possession_date, price_min, price_max, bhk_config'
  );

  if (searchParams.q)        q = q.or(`name.ilike.%${searchParams.q}%,builder_name.ilike.%${searchParams.q}%`);
  if (searchParams.pin)      q = q.eq('pin_code', searchParams.pin);
  if (searchParams.locality) q = q.ilike('locality', `%${searchParams.locality}%`);
  if (searchParams.status)   q = q.eq('status', searchParams.status as any);
  if (searchParams.source)   q = q.eq('source', searchParams.source as any);
  if (searchParams.budgetMin) q = q.gte('price_max', Number(searchParams.budgetMin));
  if (searchParams.budgetMax) q = q.lte('price_min', Number(searchParams.budgetMax));

  const { data: projects } = await q.order('created_at', { ascending: false }).limit(60);

  return (
    <div className="max-w-7xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Projects</h1>
          <p className="text-sm text-slate-500">MahaRERA-registered + pre-launch projects. Filter for the call.</p>
        </div>
        <Link href="/projects/new"
          className="inline-flex items-center gap-2 bg-brand-500 hover:bg-brand-600 text-white px-4 py-2 rounded-md text-sm font-medium">
          <Plus className="w-4 h-4" /> Add pre-launch project
        </Link>
      </div>

      <ProjectFilters initial={searchParams} />

      <div className="mt-6">
        <p className="text-sm text-slate-500 mb-3">{projects?.length ?? 0} project{(projects?.length ?? 0) !== 1 && 's'} found</p>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects?.map(p => (
            <Link key={p.id} href={`/projects/${p.id}`}
              className="bg-white border border-slate-200 rounded-lg p-4 hover:border-brand-300 hover:shadow-sm transition">
              <div className="flex items-start justify-between mb-2">
                <div className="font-semibold text-slate-900 leading-tight">{p.name}</div>
                {p.source === 'manual_prelaunch' && (
                  <span className="text-[10px] uppercase font-semibold bg-amber-100 text-amber-700 px-2 py-0.5 rounded">Pre-launch</span>
                )}
              </div>
              <div className="text-xs text-slate-500 mb-3">{p.builder_name}</div>
              <div className="text-sm text-slate-700 space-y-1">
                <div>📍 {p.locality || '—'}, {p.city || '—'} {p.pin_code && `· ${p.pin_code}`}</div>
                <div>💰 {formatINRRange(p.price_min, p.price_max)}</div>
                <div>🏠 {p.bhk_config ? Object.keys(p.bhk_config).join(', ') : '—'}</div>
                <div>📅 Possession: {formatDate(p.possession_date)}</div>
              </div>
              <div className="mt-3 flex items-center gap-2 text-xs">
                <span className="text-slate-500">Status:</span>
                <span className="font-medium text-slate-700 capitalize">{p.status.replace(/_/g, ' ')}</span>
              </div>
            </Link>
          ))}
        </div>
        {(!projects || projects.length === 0) && (
          <div className="bg-white border border-dashed border-slate-300 rounded-lg p-10 text-center">
            <p className="text-slate-500">No projects match your filters. Try widening the search.</p>
          </div>
        )}
      </div>
    </div>
  );
}
