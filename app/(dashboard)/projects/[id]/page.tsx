import { createClient } from '@/lib/supabase/server';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { formatINRRange, formatDate } from '@/lib/utils';
import { FileText, Download, MapPin, Calendar, IndianRupee, Building, ArrowLeft } from 'lucide-react';

export default async function ProjectDetailPage({ params }: { params: { id: string } }) {
  const supabase = createClient();

  const { data: projectRaw, error } = await supabase
    .from('projects')
    .select('*')
    .eq('id', params.id)
    .single();
  if (error || !projectRaw) notFound();
  const project = projectRaw as any;

  const { data: documents } = await supabase
    .from('project_documents')
    .select('*')
    .eq('project_id', params.id);

  const { data: resources } = await supabase
    .from('resources')
    .select('*')
    .or(`project_id.eq.${params.id},builder_name.eq.${project.builder_name}`);

  return (
    <div className="max-w-6xl">
      <Link href="/projects" className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900 mb-4">
        <ArrowLeft className="w-4 h-4" /> Back to projects
      </Link>

      <header className="bg-white border border-slate-200 rounded-lg p-6 mb-6">
        <div className="flex items-start justify-between mb-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{project.name}</h1>
            <p className="text-slate-600">{project.builder_name}</p>
          </div>
          <div className="flex flex-col items-end gap-2">
            {project.source === 'manual_prelaunch' && (
              <span className="text-xs uppercase font-semibold bg-amber-100 text-amber-700 px-2 py-1 rounded">Pre-launch</span>
            )}
            {project.maharera_id && (
              <span className="text-xs font-mono bg-slate-100 text-slate-700 px-2 py-1 rounded">
                MahaRERA: {project.maharera_id}
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4 text-sm">
          <Stat icon={MapPin}      label="Location"   value={`${project.locality || '—'}, ${project.city || ''} ${project.pin_code ? `· ${project.pin_code}` : ''}`} />
          <Stat icon={IndianRupee} label="Price range" value={formatINRRange(project.price_min, project.price_max)} />
          <Stat icon={Calendar}    label="Possession" value={formatDate(project.possession_date)} />
          <Stat icon={Building}    label="Status"     value={String(project.status).replace(/_/g, ' ')} />
        </div>
      </header>

      <section className="bg-white border border-slate-200 rounded-lg p-6 mb-6">
        <h2 className="text-lg font-semibold text-slate-900 mb-3">Configuration</h2>
        {project.bhk_config ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-slate-500 border-b border-slate-200">
                <th className="py-2">BHK</th><th className="py-2">Carpet area</th><th className="py-2">Price</th>
              </tr></thead>
              <tbody>
                {Object.entries(project.bhk_config as Record<string, any>).map(([bhk, v]: [string, any]) => (
                  <tr key={bhk} className="border-b border-slate-100">
                    <td className="py-2 font-medium">{bhk}</td>
                    <td className="py-2">{v.area?.join(' – ')} sq.ft</td>
                    <td className="py-2">{formatINRRange(v.price?.[0], v.price?.[1])}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="text-sm text-slate-500">No BHK configuration data.</p>}
        {project.amenities && project.amenities.length > 0 && (
          <div className="mt-4">
            <div className="text-sm font-medium text-slate-700 mb-2">Amenities</div>
            <div className="flex flex-wrap gap-2">
              {(project.amenities as string[]).map((a: string) => (
                <span key={a} className="text-xs bg-slate-100 text-slate-700 px-2 py-1 rounded">{a}</span>
              ))}
            </div>
          </div>
        )}
      </section>

      <section className="bg-white border border-slate-200 rounded-lg p-6 mb-6">
        <h2 className="text-lg font-semibold text-slate-900 mb-3">Legal documents</h2>
        {!documents || documents.length === 0 ? (
          <p className="text-sm text-slate-500">No documents uploaded yet.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {(documents as any[]).map((d: any) => (
              <li key={d.id} className="py-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <FileText className="w-5 h-5 text-rose-600" />
                  <div>
                    <div className="font-medium text-slate-900">{d.file_name}</div>
                    <div className="text-xs text-slate-500 capitalize">{String(d.doc_type).replace(/_/g, ' ')}</div>
                  </div>
                </div>
                <a href={d.drive_url} target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-sm text-brand-600 hover:text-brand-700">
                  <Download className="w-4 h-4" /> View
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="bg-white border border-slate-200 rounded-lg p-6">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold text-slate-900">Resources (brochures, videos, floor plans)</h2>
          <Link href={`/resources/upload?project_id=${project.id}`}
            className="text-sm text-brand-600 hover:text-brand-700">+ Upload</Link>
        </div>
        {!resources || resources.length === 0 ? (
          <p className="text-sm text-slate-500">No resources for this project yet. Upload brochures or sample videos to help close calls faster.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {(resources as any[]).map((r: any) => (
              <a key={r.id} href={r.drive_url} target="_blank" rel="noopener noreferrer"
                className="bg-slate-50 border border-slate-200 rounded p-3 hover:border-brand-300">
                <div className="text-xs uppercase text-slate-500 mb-1">{String(r.resource_type).replace(/_/g, ' ')}</div>
                <div className="font-medium text-slate-900">{r.title}</div>
                {r.description && <div className="text-xs text-slate-500 mt-1">{r.description}</div>}
              </a>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function Stat({ icon: Icon, label, value }: { icon: any; label: string; value: string }) {
  return (
    <div>
      <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-1">
        <Icon className="w-3.5 h-3.5" /> {label}
      </div>
      <div className="font-medium text-slate-900 capitalize">{value}</div>
    </div>
  );
}
