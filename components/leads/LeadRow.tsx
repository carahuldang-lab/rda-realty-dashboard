'use client';
import Link from 'next/link';
import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { toast } from 'sonner';
import { formatINRRange, formatDate, STATUS_COLORS } from '@/lib/utils';

type Lead = {
  id: string; name: string | null; phone: string | null; email: string | null;
  location_interest: string | null; pin_code_interest: string | null;
  budget_min: number | null; budget_max: number | null;
  bhk_interest: string | null; source: string;
  lead_quality: string; call_status: string; sub_status: string | null;
  remarks: string | null; assigned_to: string | null; created_at: string;
};

const QUALITY_COLORS: Record<string, string> = {
  good: 'bg-emerald-100 text-emerald-700',
  bad: 'bg-rose-100 text-rose-700',
  unverified: 'bg-slate-100 text-slate-700',
};

export default function LeadRow({
  lead, isAdmin, employees,
}: { lead: Lead; isAdmin: boolean; employees: { id: string; full_name: string | null; email: string }[] }) {
  const supabase = createClient();
  const [l, setL] = useState(lead);
  const [saving, setSaving] = useState(false);

  async function patch(updates: Partial<Lead>) {
    setSaving(true);
    const { error } = await supabase.from('leads').update(updates as any).eq('id', l.id);
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    setL({ ...l, ...updates });
    toast.success('Updated');
  }

  return (
    <tr className="hover:bg-slate-50">
      <td className="px-3 py-2">
        <div className="font-medium text-slate-900">{l.name || '—'}</div>
        <div className="text-xs text-slate-500">{l.phone || '—'}</div>
      </td>
      <td className="px-3 py-2 text-slate-700">
        <div>{l.location_interest || '—'} {l.pin_code_interest && `· ${l.pin_code_interest}`}</div>
        <div className="text-xs text-slate-500">
          {l.bhk_interest || '—'} · {formatINRRange(l.budget_min, l.budget_max)}
        </div>
      </td>
      <td className="px-3 py-2">
        <select value={l.lead_quality}
          onChange={(e) => patch({ lead_quality: e.target.value })}
          disabled={saving}
          className={`text-xs px-2 py-1 rounded border-0 cursor-pointer ${QUALITY_COLORS[l.lead_quality] || ''}`}>
          <option value="unverified">Unverified</option>
          <option value="good">Good</option>
          <option value="bad">Bad</option>
        </select>
      </td>
      <td className="px-3 py-2">
        <select value={l.call_status}
          onChange={(e) => patch({ call_status: e.target.value })}
          disabled={saving}
          className={`text-xs px-2 py-1 rounded border-0 cursor-pointer ${STATUS_COLORS[l.call_status] || ''}`}>
          <option value="not_called">Not called</option>
          <option value="call_done">Call done</option>
          <option value="call_not_received">Not received</option>
          <option value="callback_scheduled">Callback</option>
          <option value="visit_booked">Visit booked</option>
          <option value="closed_won">Closed won</option>
          <option value="closed_lost">Closed lost</option>
        </select>
      </td>
      <td className="px-3 py-2">
        <select value={l.sub_status || ''}
          onChange={(e) => patch({ sub_status: (e.target.value || null) as any })}
          disabled={saving}
          className="text-xs px-2 py-1 rounded border border-slate-200 bg-white">
          <option value="">—</option>
          <option value="hot">Hot</option>
          <option value="warm">Warm</option>
          <option value="cold">Cold</option>
          <option value="fake">Fake</option>
        </select>
      </td>
      {isAdmin && (
        <td className="px-3 py-2">
          <select value={l.assigned_to || ''}
            onChange={(e) => patch({ assigned_to: (e.target.value || null) as any })}
            disabled={saving}
            className="text-xs px-2 py-1 rounded border border-slate-200 bg-white max-w-[140px]">
            <option value="">Unassigned</option>
            {employees.map(emp => (
              <option key={emp.id} value={emp.id}>{emp.full_name || emp.email}</option>
            ))}
          </select>
        </td>
      )}
      <td className="px-3 py-2 text-xs text-slate-600 capitalize">{l.source.replace(/_/g, ' ')}</td>
      <td className="px-3 py-2 text-xs text-slate-500 whitespace-nowrap">{formatDate(l.created_at)}</td>
      <td className="px-3 py-2 text-right">
        <Link href={`/leads/${l.id}`} className="text-sm text-brand-600 hover:text-brand-700">Open</Link>
      </td>
    </tr>
  );
}
