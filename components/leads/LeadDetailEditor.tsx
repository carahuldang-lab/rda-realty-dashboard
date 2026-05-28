'use client';
import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { toast } from 'sonner';
import type { Lead } from '@/lib/supabase/types';

export default function LeadDetailEditor({
  lead, isAdmin, currentUserId, employees,
}: {
  lead: Lead; isAdmin: boolean; currentUserId: string;
  employees: { id: string; full_name: string | null; email: string }[];
}) {
  const supabase = createClient();
  const [l, setL] = useState(lead);
  const [remarks, setRemarks] = useState('');
  const [saving, setSaving] = useState(false);

  async function save(updates: Partial<Lead>) {
    setSaving(true);
    const changedFields = Object.keys(updates) as (keyof Lead)[];

    // 1. Update lead
    const { error: upErr } = await supabase
      .from('leads')
      .update({
        ...updates,
        ...(updates.assigned_to ? { assigned_by: currentUserId, assigned_at: new Date().toISOString() } : {}),
      } as any)
      .eq('id', l.id);

    if (upErr) { setSaving(false); toast.error(upErr.message); return; }

    // 2. Insert history rows
    const historyRows = changedFields.map(f => ({
      lead_id: l.id,
      changed_by: currentUserId,
      field_changed: String(f),
      old_value: l[f] != null ? String(l[f]) : null,
      new_value: (updates as any)[f] != null ? String((updates as any)[f]) : null,
      remarks: remarks || null,
    }));
    await supabase.from('lead_status_history').insert(historyRows);

    setSaving(false);
    setL({ ...l, ...updates });
    setRemarks('');
    toast.success('Saved');
  }

  return (
    <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
      <h2 className="text-lg font-semibold text-slate-900">Update status</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Field label="Lead quality">
          <select value={l.lead_quality}
            onChange={(e) => setL({ ...l, lead_quality: e.target.value as any })}
            className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-md text-sm">
            <option value="unverified">Unverified</option>
            <option value="good">Good</option>
            <option value="bad">Bad</option>
          </select>
        </Field>
        <Field label="Call status">
          <select value={l.call_status}
            onChange={(e) => setL({ ...l, call_status: e.target.value as any })}
            className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-md text-sm">
            <option value="not_called">Not called</option>
            <option value="call_done">Call done</option>
            <option value="call_not_received">Call not received</option>
            <option value="callback_scheduled">Callback scheduled</option>
            <option value="visit_booked">Visit booked</option>
            <option value="closed_won">Closed won</option>
            <option value="closed_lost">Closed lost</option>
          </select>
        </Field>
        <Field label="Sub status">
          <select value={l.sub_status || ''}
            onChange={(e) => setL({ ...l, sub_status: (e.target.value || null) as any })}
            className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-md text-sm">
            <option value="">—</option>
            <option value="hot">Hot</option>
            <option value="warm">Warm</option>
            <option value="cold">Cold</option>
            <option value="fake">Fake</option>
          </select>
        </Field>
        <Field label="Next action date">
          <input type="date" value={l.next_action_date || ''}
            onChange={(e) => setL({ ...l, next_action_date: e.target.value || null })}
            className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-md text-sm" />
        </Field>
        {isAdmin && (
          <Field label="Assign to">
            <select value={l.assigned_to || ''}
              onChange={(e) => setL({ ...l, assigned_to: (e.target.value || null) as any })}
              className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-md text-sm">
              <option value="">Unassigned</option>
              {employees.map(emp => (
                <option key={emp.id} value={emp.id}>{emp.full_name || emp.email}</option>
              ))}
            </select>
          </Field>
        )}
      </div>

      <Field label="Remarks (required when changing status)">
        <textarea value={remarks} onChange={(e) => setRemarks(e.target.value)} rows={3}
          placeholder="e.g. Spoke with client, interested in 2BHK at Baner, budget ₹85L, will share brochure on WhatsApp."
          className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-md text-sm" />
      </Field>

      <div>
        <button
          onClick={() => {
            const updates: Partial<Lead> = {
              lead_quality: l.lead_quality,
              call_status: l.call_status,
              sub_status: l.sub_status,
              next_action_date: l.next_action_date,
              ...(isAdmin ? { assigned_to: l.assigned_to } : {}),
              ...(remarks ? { remarks } : {}),
            };
            save(updates);
          }}
          disabled={saving}
          className="bg-brand-500 hover:bg-brand-600 text-white text-sm font-medium px-5 py-2 rounded-md disabled:opacity-50">
          {saving ? 'Saving…' : 'Save changes'}
        </button>
      </div>

      {l.remarks && (
        <div className="bg-slate-50 border border-slate-200 rounded p-3 text-sm">
          <div className="text-xs text-slate-500 mb-1">Last remarks</div>
          <div className="text-slate-700 italic">"{l.remarks}"</div>
        </div>
      )}
    </section>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="text-sm font-medium text-slate-700">{label}</label>
      {children}
    </div>
  );
}
