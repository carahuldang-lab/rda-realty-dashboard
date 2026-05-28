import { createClient } from '@/lib/supabase/server';
import Link from 'next/link';
import ResourceCard from '@/components/resources/ResourceCard';
import { Plus } from 'lucide-react';
import ResourceFilters from '@/components/resources/ResourceFilters';

type Search = { q?: string; type?: string; builder?: string };

export default async function ResourcesPage({ searchParams }: { searchParams: Search }) {
  const supabase = createClient();

  let q = supabase.from('resources').select(
    'id, project_id, builder_name, resource_type, title, description, drive_url, thumbnail_url, view_count, created_at'
  );
  if (searchParams.q) {
    q = q.or(`title.ilike.%${searchParams.q}%,description.ilike.%${searchParams.q}%,builder_name.ilike.%${searchParams.q}%`);
  }
  if (searchParams.type)    q = q.eq('resource_type', searchParams.type as any);
  if (searchParams.builder) q = q.ilike('builder_name', `%${searchParams.builder}%`);

  const { data: resources } = await q.order('view_count', { ascending: false }).limit(120);

  return (
    <div className="max-w-7xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Resources</h1>
          <p className="text-sm text-slate-500">Brochures, sample flat videos, floor plans. Sharable on WhatsApp during calls.</p>
        </div>
        <Link href="/resources/upload"
          className="inline-flex items-center gap-2 bg-brand-500 hover:bg-brand-600 text-white text-sm font-medium px-4 py-2 rounded-md">
          <Plus className="w-4 h-4" /> Upload
        </Link>
      </div>

      <ResourceFilters initial={searchParams} />

      <div className="mt-6">
        <p className="text-sm text-slate-500 mb-3">
          {resources?.length ?? 0} resource{(resources?.length ?? 0) !== 1 && 's'} — sorted by most-used
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {(resources || []).map(r => <ResourceCard key={r.id} resource={r as any} />)}
        </div>
        {(!resources || resources.length === 0) && (
          <div className="bg-white border border-dashed border-slate-300 rounded-lg p-10 text-center">
            <p className="text-slate-500">No resources yet. Upload a brochure or sample flat video to get started.</p>
          </div>
        )}
      </div>
    </div>
  );
}
