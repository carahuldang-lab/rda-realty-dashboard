'use client';
import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import Link from 'next/link';
import { ArrowLeft, Upload, Save } from 'lucide-react';
import * as XLSX from 'xlsx';

type Row = {
  name?: string; phone?: string; email?: string;
  location_interest?: string; pin_code_interest?: string;
  bhk_interest?: string; budget_min?: number; budget_max?: number;
  remarks?: string;
};

const TARGET_FIELDS = [
  'name', 'phone', 'email', 'location_interest', 'pin_code_interest',
  'bhk_interest', 'budget_min', 'budget_max', 'remarks',
] as const;

type TargetField = typeof TARGET_FIELDS[number];

export default function ImportLeadsPage() {
  const router = useRouter();
  const supabase = createClient();
  const [headers, setHeaders] = useState<string[]>([]);
  const [data, setData] = useState<any[]>([]);
  const [mapping, setMapping] = useState<Partial<Record<TargetField, string>>>({});
  const [saving, setSaving] = useState(false);

  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const wb = XLSX.read(ev.target!.result, { type: 'array' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(ws, { defval: null });
        if (rows.length === 0) { toast.error('Sheet is empty'); return; }
        const hdrs = Object.keys(rows[0] as any);
        setHeaders(hdrs);
        setData(rows as any[]);

        // Auto-guess mapping by header name match
        const guess: Partial<Record<TargetField, string>> = {};
        for (const t of TARGET_FIELDS) {
          const found = hdrs.find(h => h.toLowerCase().replace(/[^a-z]/g, '') === t.replace(/_/g, ''));
          if (found) guess[t] = found;
        }
        setMapping(guess);
        toast.success(`Loaded ${rows.length} rows`);
      } catch (err: any) {
        toast.error(`Failed to read file: ${err.message}`);
      }
    };
    reader.readAsArrayBuffer(file);
  }

  function transform(): Row[] {
    return data.map(r => {
      const out: any = {};
      for (const t of TARGET_FIELDS) {
        const src = mapping[t];
        if (!src) continue;
        let v = r[src];
        if (v == null || v === '') continue;
        if (t === 'budget_min' || t === 'budget_max') v = Number(String(v).replace(/[,\s]/g, '')) || null;
        out[t] = v;
      }
      return out as Row;
    }).filter(r => r.name || r.phone);
  }

  async function save() {
    const rows = transform();
    if (rows.length === 0) { toast.error('No mappable rows. Map at least name or phone.'); return; }
    setSaving(true);
    const payload = rows.map(r => ({
      source: 'backlog_import',
      source_detail: `Imported on ${new Date().toISOString().slice(0, 10)}`,
      ...r,
      whatsapp_number: r.phone,
    }));
    const { data: ins, error } = await supabase.from('leads').insert(payload as any).select('id');
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    toast.success(`Imported ${ins?.length || 0} leads`);
    router.push('/leads?unassigned=1');
  }

  return (
    <div className="max-w-5xl">
      <Link href="/leads" className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900 mb-4">
        <ArrowLeft className="w-4 h-4" /> Back to leads
      </Link>
      <h1 className="text-2xl font-bold text-slate-900 mb-1">Import existing leads (Excel / CSV)</h1>
      <p className="text-sm text-slate-500 mb-6">
        Upload your backlog. Map your sheet columns to dashboard fields. Save.
      </p>

      <section className="bg-white border border-slate-200 rounded-lg p-6 mb-6">
        <label className="inline-flex items-center gap-2 bg-brand-50 text-brand-700 hover:bg-brand-100 font-medium px-4 py-2 rounded-md cursor-pointer">
          <Upload className="w-4 h-4" /> Choose .xlsx or .csv
          <input type="file" accept=".xlsx,.xls,.csv" onChange={onFile} className="hidden" />
        </label>
        {data.length > 0 && <span className="ml-3 text-sm text-slate-600">{data.length} rows loaded</span>}
      </section>

      {headers.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-lg p-6 mb-6">
          <h2 className="font-semibold text-slate-900 mb-3">Map your columns</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {TARGET_FIELDS.map(t => (
              <div key={t} className="flex items-center gap-3">
                <label className="text-sm font-medium text-slate-700 w-44 capitalize">{t.replace(/_/g, ' ')}</label>
                <select value={mapping[t] || ''} onChange={(e) => setMapping({ ...mapping, [t]: e.target.value || undefined })}
                  className="flex-1 px-3 py-2 border border-slate-300 rounded-md text-sm">
                  <option value="">— ignore —</option>
                  {headers.map(h => <option key={h} value={h}>{h}</option>)}
                </select>
              </div>
            ))}
          </div>
        </section>
      )}

      {data.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-lg p-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-slate-900">Preview (first 5 mapped rows)</h2>
            <button onClick={save} disabled={saving}
              className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium px-4 py-2 rounded-md disabled:opacity-50">
              <Save className="w-4 h-4" /> {saving ? 'Saving…' : `Import ${transform().length} leads`}
            </button>
          </div>
          <pre className="bg-slate-50 border border-slate-200 rounded p-3 text-xs overflow-x-auto max-h-64">
            {JSON.stringify(transform().slice(0, 5), null, 2)}
          </pre>
        </section>
      )}
    </div>
  );
}
