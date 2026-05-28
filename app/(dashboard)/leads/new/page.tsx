'use client';
import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export default function NewLeadPage() {
  const router = useRouter();
  const supabase = createClient();
  const [submitting, setSubmitting] = useState(false);
  const [f, setF] = useState({
    source: 'phone' as 'phone' | 'manual' | 'whatsapp_group' | 'website' | 'google_ads' | 'meta_ads',
    name: '', phone: '', email: '', whatsapp_number: '',
    location_interest: '', pin_code_interest: '',
    budget_min: '', budget_max: '', bhk_interest: '',
    remarks: '',
  });

  function set<K extends keyof typeof f>(k: K, v: any) { setF({ ...f, [k]: v }); }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    const { data: userData } = await supabase.auth.getUser();
    const { error, data } = await supabase.from('leads').insert({
      source: f.source,
      source_detail: f.source === 'phone' ? `Captured by ${userData.user?.email}` : null,
      name: f.name || null,
      phone: f.phone || null,
      email: f.email || null,
      whatsapp_number: f.whatsapp_number || f.phone || null,
      location_interest: f.location_interest || null,
      pin_code_interest: f.pin_code_interest || null,
      budget_min: f.budget_min ? Number(f.budget_min) : null,
      budget_max: f.budget_max ? Number(f.budget_max) : null,
      bhk_interest: f.bhk_interest || null,
      remarks: f.remarks || null,
      assigned_to: userData.user?.id ?? null,
      assigned_by: userData.user?.id ?? null,
      assigned_at: new Date().toISOString(),
    } as any).select('id').single();
    setSubmitting(false);
    if (error) { toast.error(error.message); return; }
    toast.success('Lead created and assigned to you');
    router.push(`/leads/${data!.id}`);
  }

  const Input = ({ label, ...rest }: any) => (
    <div>
      <label className="text-sm font-medium text-slate-700">{label}</label>
      <input className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-md text-sm" {...rest} />
    </div>
  );

  return (
    <div className="max-w-3xl">
      <Link href="/leads" className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900 mb-4">
        <ArrowLeft className="w-4 h-4" /> Back to leads
      </Link>
      <h1 className="text-2xl font-bold text-slate-900 mb-1">Add a lead manually</h1>
      <p className="text-sm text-slate-500 mb-6">For walk-ins, phone calls, or any lead not auto-captured.</p>

      <form onSubmit={submit} className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium text-slate-700">Source</label>
            <select value={f.source} onChange={(e) => set('source', e.target.value)}
              className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-md text-sm">
              <option value="phone">Phone call</option>
              <option value="whatsapp_group">WhatsApp group</option>
              <option value="manual">Manual / walk-in</option>
              <option value="website">Website</option>
              <option value="meta_ads">Meta ads</option>
              <option value="google_ads">Google ads</option>
            </select>
          </div>
          <Input label="Name *" required value={f.name} onChange={(e: any) => set('name', e.target.value)} />
          <Input label="Phone *" required type="tel" value={f.phone} onChange={(e: any) => set('phone', e.target.value)} placeholder="+91XXXXXXXXXX" />
          <Input label="WhatsApp (defaults to phone)" type="tel" value={f.whatsapp_number} onChange={(e: any) => set('whatsapp_number', e.target.value)} />
          <Input label="Email" type="email" value={f.email} onChange={(e: any) => set('email', e.target.value)} />
          <Input label="Location interest" value={f.location_interest} onChange={(e: any) => set('location_interest', e.target.value)} />
          <Input label="Pin code interest" value={f.pin_code_interest} onChange={(e: any) => set('pin_code_interest', e.target.value)} />
          <Input label="BHK interest" value={f.bhk_interest} onChange={(e: any) => set('bhk_interest', e.target.value)} placeholder="e.g. 2BHK,3BHK" />
          <Input label="Budget min (₹)" type="number" value={f.budget_min} onChange={(e: any) => set('budget_min', e.target.value)} />
          <Input label="Budget max (₹)" type="number" value={f.budget_max} onChange={(e: any) => set('budget_max', e.target.value)} />
        </div>
        <div>
          <label className="text-sm font-medium text-slate-700">Remarks / context</label>
          <textarea value={f.remarks} onChange={(e) => set('remarks', e.target.value)} rows={3}
            className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-md text-sm" />
        </div>
        <div className="flex gap-2 pt-2">
          <button type="submit" disabled={submitting}
            className="bg-brand-500 hover:bg-brand-600 text-white text-sm font-medium px-4 py-2 rounded-md disabled:opacity-50">
            {submitting ? 'Saving…' : 'Save lead'}
          </button>
          <Link href="/leads" className="text-sm text-slate-600 hover:text-slate-900 px-3 py-2">Cancel</Link>
        </div>
      </form>
    </div>
  );
}
