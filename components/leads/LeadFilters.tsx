'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Search, X } from 'lucide-react';

export default function LeadFilters({
  initial, isAdmin, employees,
}: { initial: any; isAdmin: boolean; employees: { id: string; full_name: string | null; email: string }[] }) {
  const router = useRouter();
  const [s, setS] = useState(initial || {});

  function apply() {
    const params = new URLSearchParams();
    Object.entries(s).forEach(([k, v]) => v && params.set(k, v as string));
    router.push(`/leads?${params.toString()}`);
  }
  function clear() { setS({}); router.push('/leads'); }

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-4">
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <input placeholder="Name, phone or location"
          value={s.q || ''} onChange={(e) => setS({ ...s, q: e.target.value })}
          className="col-span-2 px-3 py-2 border border-slate-300 rounded-md text-sm" />
        <select value={s.quality || ''} onChange={(e) => setS({ ...s, quality: e.target.value })}
          className="px-3 py-2 border border-slate-300 rounded-md text-sm">
          <option value="">Any quality</option>
          <option value="good">Good</option>
          <option value="bad">Bad</option>
          <option value="unverified">Unverified</option>
        </select>
        <select value={s.status || ''} onChange={(e) => setS({ ...s, status: e.target.value })}
          className="px-3 py-2 border border-slate-300 rounded-md text-sm">
          <option value="">Any status</option>
          <option value="not_called">Not called</option>
          <option value="call_done">Call done</option>
          <option value="call_not_received">Call not received</option>
          <option value="callback_scheduled">Callback scheduled</option>
          <option value="visit_booked">Visit booked</option>
          <option value="closed_won">Closed won</option>
          <option value="closed_lost">Closed lost</option>
        </select>
        <select value={s.source || ''} onChange={(e) => setS({ ...s, source: e.target.value })}
          className="px-3 py-2 border border-slate-300 rounded-md text-sm">
          <option value="">Any source</option>
          <option value="meta_ads">Meta Ads</option>
          <option value="whatsapp_group">WhatsApp group</option>
          <option value="website">Website</option>
          <option value="google_ads">Google Ads</option>
          <option value="phone">Phone</option>
          <option value="manual">Manual</option>
          <option value="backlog_import">Backlog</option>
        </select>
        {isAdmin && (
          <select value={s.assigned || ''} onChange={(e) => setS({ ...s, assigned: e.target.value, unassigned: '' })}
            className="px-3 py-2 border border-slate-300 rounded-md text-sm">
            <option value="">Any assignee</option>
            {employees.map(e => (
              <option key={e.id} value={e.id}>{e.full_name || e.email}</option>
            ))}
          </select>
        )}
      </div>
      <div className="flex items-center gap-3 mt-3">
        {isAdmin && (
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={s.unassigned === '1'}
              onChange={(e) => setS({ ...s, unassigned: e.target.checked ? '1' : '', assigned: '' })} />
            Unassigned only
          </label>
        )}
        <div className="ml-auto flex gap-2">
          <button onClick={apply} className="inline-flex items-center gap-2 bg-brand-500 hover:bg-brand-600 text-white text-sm font-medium px-4 py-2 rounded-md">
            <Search className="w-4 h-4" /> Search
          </button>
          <button onClick={clear} className="inline-flex items-center gap-2 text-slate-600 hover:text-slate-900 text-sm font-medium px-3 py-2 rounded-md">
            <X className="w-4 h-4" /> Clear
          </button>
        </div>
      </div>
    </div>
  );
}
