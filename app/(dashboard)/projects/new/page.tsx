'use client';
import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export default function NewProjectPage() {
  const router = useRouter();
  const supabase = createClient();
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    name: '', builder_name: '', maharera_id: '',
    locality: '', city: 'Pune', pin_code: '', address: '',
    status: 'pre_launch',
    possession_date: '', total_units: '',
    price_min: '', price_max: '', carpet_area_min: '', carpet_area_max: '',
    bhk_interest: '',
    amenities: '', description: '',
  });

  function set<K extends keyof typeof form>(k: K, v: string) { setForm({ ...form, [k]: v }); }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    const { data: userData } = await supabase.auth.getUser();
    const userId = userData.user?.id;

    const bhk_config: Record<string, any> = {};
    form.bhk_interest.split(',').map(s => s.trim()).filter(Boolean).forEach(bhk => {
      bhk_config[bhk] = {
        area:  [Number(form.carpet_area_min) || null, Number(form.carpet_area_max) || null],
        price: [Number(form.price_min) || null,       Number(form.price_max) || null],
      };
    });

    const { data, error } = await supabase.from('projects').insert({
      source: form.maharera_id ? 'manual_other' : 'manual_prelaunch',
      maharera_id: form.maharera_id || null,
      name: form.name,
      builder_name: form.builder_name,
      locality: form.locality || null,
      city: form.city || null,
      pin_code: form.pin_code || null,
      address: form.address || null,
      status: form.status as any,
      possession_date: form.possession_date || null,
      total_units: form.total_units ? Number(form.total_units) : null,
      price_min: form.price_min ? Number(form.price_min) : null,
      price_max: form.price_max ? Number(form.price_max) : null,
      carpet_area_min: form.carpet_area_min ? Number(form.carpet_area_min) : null,
      carpet_area_max: form.carpet_area_max ? Number(form.carpet_area_max) : null,
      bhk_config: Object.keys(bhk_config).length ? bhk_config : null,
      amenities: form.amenities ? form.amenities.split(',').map(s => s.trim()).filter(Boolean) : null,
      description: form.description || null,
      created_by: userId,
    }).select('id').single();

    setSubmitting(false);
    if (error) { toast.error(error.message); return; }
    toast.success('Project created');
    router.push(`/projects/${data!.id}`);
  }

  const Input = ({ label, value, onChange, ...rest }: any) => (
    <div>
      <label className="text-sm font-medium text-slate-700">{label}</label>
      <input value={value} onChange={onChange}
        className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-md text-sm" {...rest} />
    </div>
  );

  return (
    <div className="max-w-3xl">
      <Link href="/projects" className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900 mb-4">
        <ArrowLeft className="w-4 h-4" /> Back to projects
      </Link>
      <h1 className="text-2xl font-bold text-slate-900 mb-1">Add a project manually</h1>
      <p className="text-sm text-slate-500 mb-6">
        Use this for pre-launch projects without a MahaRERA number, or any project you want to capture before the scraper picks it up.
      </p>

      <form onSubmit={submit} className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input label="Project name *" required value={form.name} onChange={(e: any) => set('name', e.target.value)} />
          <Input label="Builder *" required value={form.builder_name} onChange={(e: any) => set('builder_name', e.target.value)} />
          <Input label="MahaRERA ID (optional)" value={form.maharera_id} onChange={(e: any) => set('maharera_id', e.target.value)} />
          <div>
            <label className="text-sm font-medium text-slate-700">Status</label>
            <select value={form.status} onChange={(e) => set('status', e.target.value)}
              className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-md text-sm">
              <option value="pre_launch">Pre-launch</option>
              <option value="under_construction">Under construction</option>
              <option value="rtm">Ready to move</option>
              <option value="oc_received">OC received</option>
            </select>
          </div>
          <Input label="Locality" value={form.locality} onChange={(e: any) => set('locality', e.target.value)} />
          <Input label="City" value={form.city} onChange={(e: any) => set('city', e.target.value)} />
          <Input label="Pin code" value={form.pin_code} onChange={(e: any) => set('pin_code', e.target.value)} />
          <Input label="Possession (YYYY-MM-DD)" type="date" value={form.possession_date} onChange={(e: any) => set('possession_date', e.target.value)} />
          <Input label="Total units" type="number" value={form.total_units} onChange={(e: any) => set('total_units', e.target.value)} />
          <Input label="BHK options (e.g. 2BHK, 3BHK)" value={form.bhk_interest} onChange={(e: any) => set('bhk_interest', e.target.value)} />
          <Input label="Price min (₹)" type="number" value={form.price_min} onChange={(e: any) => set('price_min', e.target.value)} />
          <Input label="Price max (₹)" type="number" value={form.price_max} onChange={(e: any) => set('price_max', e.target.value)} />
          <Input label="Carpet area min (sq.ft)" type="number" value={form.carpet_area_min} onChange={(e: any) => set('carpet_area_min', e.target.value)} />
          <Input label="Carpet area max (sq.ft)" type="number" value={form.carpet_area_max} onChange={(e: any) => set('carpet_area_max', e.target.value)} />
        </div>
        <Input label="Address" value={form.address} onChange={(e: any) => set('address', e.target.value)} />
        <Input label="Amenities (comma separated)" value={form.amenities} onChange={(e: any) => set('amenities', e.target.value)} />
        <div>
          <label className="text-sm font-medium text-slate-700">Description / notes</label>
          <textarea value={form.description} onChange={(e) => set('description', e.target.value)} rows={3}
            className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-md text-sm" />
        </div>

        <div className="flex gap-2 pt-2">
          <button type="submit" disabled={submitting}
            className="bg-brand-500 hover:bg-brand-600 text-white text-sm font-medium px-4 py-2 rounded-md disabled:opacity-50">
            {submitting ? 'Saving…' : 'Save project'}
          </button>
          <Link href="/projects" className="text-sm text-slate-600 hover:text-slate-900 px-3 py-2">Cancel</Link>
        </div>
      </form>
    </div>
  );
}
