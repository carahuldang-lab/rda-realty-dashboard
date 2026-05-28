'use client';
import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import Link from 'next/link';
import { ArrowLeft, Sparkles, Save, Trash2 } from 'lucide-react';
import { formatINRRange } from '@/lib/utils';

type ParsedLead = {
  name: string | null; phone: string | null;
  location_interest: string | null; bhk_interest: string | null;
  budget_min: number | null; budget_max: number | null;
  notes: string | null;
};

export default function PasteLeadsPage() {
  const router = useRouter();
  const supabase = createClient();
  const [text, setText] = useState('');
  const [parsed, setParsed] = useState<ParsedLead[]>([]);
  const [parsing, setParsing] = useState(false);
  const [saving, setSaving] = useState(false);

  async function parse() {
    if (!text.trim()) return;
    setParsing(true);
    try {
      const r = await fetch('/api/whatsapp/parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });
      const data = await r.json();
      if (!r.ok) { toast.error(data.error || 'Parse failed'); return; }
      setParsed(data.leads || []);
      toast.success(`Found ${data.leads?.length || 0} leads`);
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setParsing(false);
    }
  }

  function updateLead(i: number, field: keyof ParsedLead, value: any) {
    const next = [...parsed];
    (next[i] as any)[field] = value;
    setParsed(next);
  }
  function removeLead(i: number) {
    setParsed(parsed.filter((_, idx) => idx !== i));
  }

  async function save() {
    if (parsed.length === 0) return;
    setSaving(true);
    const rows = parsed
      .filter(p => p.phone || p.name)
      .map(p => ({
        source: 'whatsapp_group',
        source_detail: 'Pasted from RDA Realty WhatsApp group',
        name: p.name,
        phone: p.phone,
        whatsapp_number: p.phone,
        location_interest: p.location_interest,
        bhk_interest: p.bhk_interest,
        budget_min: p.budget_min,
        budget_max: p.budget_max,
        remarks: p.notes,
      }));
    const { error, data } = await supabase.from('leads').insert(rows as any).select('id');
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    toast.success(`Inserted ${data?.length || 0} leads`);
    router.push('/leads?unassigned=1');
  }

  return (
    <div className="max-w-5xl">
      <Link href="/leads" className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900 mb-4">
        <ArrowLeft className="w-4 h-4" /> Back to leads
      </Link>
      <h1 className="text-2xl font-bold text-slate-900 mb-1">Paste WhatsApp lead list</h1>
      <p className="text-sm text-slate-500 mb-6">
        Copy messages from the RDA Realty WhatsApp group, paste below, hit Parse. Review, edit, then Save All.
      </p>

      <section className="bg-white border border-slate-200 rounded-lg p-6 mb-6">
        <label className="text-sm font-medium text-slate-700">Pasted text</label>
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={10}
          placeholder="Paste WhatsApp messages here…"
          className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-md text-sm font-mono" />
        <div className="mt-3 flex gap-2">
          <button onClick={parse} disabled={parsing || !text.trim()}
            className="inline-flex items-center gap-2 bg-brand-500 hover:bg-brand-600 text-white text-sm font-medium px-4 py-2 rounded-md disabled:opacity-50">
            <Sparkles className="w-4 h-4" /> {parsing ? 'Parsing…' : 'Parse with AI'}
          </button>
          {parsed.length > 0 && (
            <button onClick={() => setParsed([])} className="text-sm text-slate-600 hover:text-slate-900 px-3 py-2">
              Clear parsed
            </button>
          )}
        </div>
      </section>

      {parsed.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-lg overflow-hidden mb-6">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
            <h2 className="font-semibold text-slate-900">Review {parsed.length} extracted leads</h2>
            <button onClick={save} disabled={saving}
              className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium px-4 py-2 rounded-md disabled:opacity-50">
              <Save className="w-4 h-4" /> {saving ? 'Saving…' : `Save all ${parsed.length}`}
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-3 py-2 text-left">Name</th>
                  <th className="px-3 py-2 text-left">Phone</th>
                  <th className="px-3 py-2 text-left">Location</th>
                  <th className="px-3 py-2 text-left">BHK</th>
                  <th className="px-3 py-2 text-left">Budget</th>
                  <th className="px-3 py-2 text-left">Notes</th>
                  <th className="px-3 py-2"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {parsed.map((p, i) => (
                  <tr key={i}>
                    <td className="px-3 py-2"><input className="w-32 px-2 py-1 border border-slate-200 rounded text-xs" value={p.name || ''} onChange={(e) => updateLead(i, 'name', e.target.value)} /></td>
                    <td className="px-3 py-2"><input className="w-32 px-2 py-1 border border-slate-200 rounded text-xs" value={p.phone || ''} onChange={(e) => updateLead(i, 'phone', e.target.value)} /></td>
                    <td className="px-3 py-2"><input className="w-28 px-2 py-1 border border-slate-200 rounded text-xs" value={p.location_interest || ''} onChange={(e) => updateLead(i, 'location_interest', e.target.value)} /></td>
                    <td className="px-3 py-2"><input className="w-20 px-2 py-1 border border-slate-200 rounded text-xs" value={p.bhk_interest || ''} onChange={(e) => updateLead(i, 'bhk_interest', e.target.value)} /></td>
                    <td className="px-3 py-2 text-xs text-slate-700">{formatINRRange(p.budget_min, p.budget_max)}</td>
                    <td className="px-3 py-2"><input className="w-48 px-2 py-1 border border-slate-200 rounded text-xs" value={p.notes || ''} onChange={(e) => updateLead(i, 'notes', e.target.value)} /></td>
                    <td className="px-3 py-2 text-right">
                      <button onClick={() => removeLead(i)} className="text-rose-500 hover:text-rose-700">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
