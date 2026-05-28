'use client';
import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter, useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import Link from 'next/link';
import { ArrowLeft, Upload } from 'lucide-react';

export default function UploadResourcePage() {
  const router = useRouter();
  const search = useSearchParams();
  const supabase = createClient();
  const presetProjectId = search.get('project_id');

  const [projects, setProjects] = useState<{ id: string; name: string; builder_name: string }[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [form, setForm] = useState({
    project_id: presetProjectId || '',
    builder_name: '',
    resource_type: 'brochure',
    title: '',
    description: '',
  });
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    supabase.from('projects').select('id, name, builder_name').order('name')
      .then(({ data }) => setProjects((data as any) || []));
  }, [supabase]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) { toast.error('Choose a file'); return; }
    if (!form.project_id && !form.builder_name) {
      toast.error('Pick a project or enter a builder name'); return;
    }
    setUploading(true);

    const fd = new FormData();
    fd.append('file', file);
    if (form.project_id)   fd.append('project_id', form.project_id);
    if (form.builder_name) fd.append('builder_name', form.builder_name);
    fd.append('resource_type', form.resource_type);
    fd.append('title', form.title || file.name);
    if (form.description) fd.append('description', form.description);

    const r = await fetch('/api/drive/upload', { method: 'POST', body: fd });
    const data = await r.json();
    setUploading(false);

    if (!r.ok) { toast.error(data.error || 'Upload failed'); return; }
    toast.success('Uploaded');
    router.push('/resources');
  }

  return (
    <div className="max-w-2xl">
      <Link href="/resources" className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900 mb-4">
        <ArrowLeft className="w-4 h-4" /> Back to resources
      </Link>
      <h1 className="text-2xl font-bold text-slate-900 mb-1">Upload a resource</h1>
      <p className="text-sm text-slate-500 mb-6">Brochure, sample flat video, floor plan, price sheet. Stored in Drive, shareable on WhatsApp.</p>

      <form onSubmit={submit} className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
        <div>
          <label className="text-sm font-medium text-slate-700">File *</label>
          <input type="file" required onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="mt-1 w-full text-sm" />
          {file && <p className="text-xs text-slate-500 mt-1">{file.name} · {Math.round(file.size / 1024)} KB</p>}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium text-slate-700">Resource type</label>
            <select value={form.resource_type} onChange={(e) => setForm({ ...form, resource_type: e.target.value })}
              className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-md text-sm">
              <option value="brochure">Brochure</option>
              <option value="video">Sample flat video</option>
              <option value="floor_plan">Floor plan</option>
              <option value="price_sheet">Price sheet</option>
              <option value="virtual_tour">Virtual tour</option>
              <option value="image">Image</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700">Link to project (optional)</label>
            <select value={form.project_id} onChange={(e) => setForm({ ...form, project_id: e.target.value })}
              className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-md text-sm">
              <option value="">— none —</option>
              {projects.map(p => (
                <option key={p.id} value={p.id}>{p.name} ({p.builder_name})</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="text-sm font-medium text-slate-700">…or builder name (used if no project)</label>
          <input value={form.builder_name} onChange={(e) => setForm({ ...form, builder_name: e.target.value })}
            placeholder="e.g. Skyline Builders"
            className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-md text-sm" />
        </div>

        <div>
          <label className="text-sm font-medium text-slate-700">Title</label>
          <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="Defaults to file name"
            className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-md text-sm" />
        </div>

        <div>
          <label className="text-sm font-medium text-slate-700">Description</label>
          <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2}
            placeholder="Short summary so teammates know what they're sharing"
            className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-md text-sm" />
        </div>

        <button type="submit" disabled={uploading || !file}
          className="inline-flex items-center gap-2 bg-brand-500 hover:bg-brand-600 text-white text-sm font-medium px-5 py-2 rounded-md disabled:opacity-50">
          <Upload className="w-4 h-4" /> {uploading ? 'Uploading…' : 'Upload to Drive'}
        </button>
      </form>
    </div>
  );
}
