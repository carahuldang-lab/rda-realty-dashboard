import { createClient } from '@/lib/supabase/server';
import { getCurrentProfile } from '@/lib/auth';
import Link from 'next/link';
import LeadFilters from '@/components/leads/LeadFilters';
import LeadRow from '@/components/leads/LeadRow';
import { Plus, Upload, ClipboardPaste } from 'lucide-react';

type Search = {
  q?: string; status?: string; quality?: string; source?: string;
  assigned?: string; unassigned?: string;
};

export default async function LeadsPage({ searchParams }: { searchParams: Search }) {
  const profile = await getCurrentProfile();
  const supabase = createClient();
  const isAdmin = profile.role === 'admin';

  let q = supabase.from('leads').select(
    'id, name, phone, email, location_interest, pin_code_interest, ' +
    'budget_min, budget_max, bhk_interest, source, lead_quality, ' +
    'call_status, sub_status, remarks, assigned_to, created_at'
  );

  if (!isAdmin) q = q.eq('assigned_to', profile.id);

  if (searchParams.q) {
    q = q.or(`name.ilike.%${searchParams.q}%,phone.ilike.%${searchParams.q}%,location_interest.ilike.%${searchParams.q}%`);
  }
  if (searchParams.status)   q = q.eq('call_status', searchParams.status as any);
  if (searchParams.quality)  q = q.eq('lead_quality', searchParams.quality as any);
  if (searchParams.source)   q = q.eq('source', searchParams.source as any);
  if (searchParams.unassigned === '1') q = q.is('assigned_to', null);
  if (searchParams.assigned && isAdmin) q = q.eq('assigned_to', searchParams.assigned);

  const { data: leads } = await q.order('created_at', { ascending: false }).limit(200);

  const employeesRes = isAdmin
    ? await supabase.from('profiles').select('id, full_name, email').eq('is_active', true)
    : { data: [] as { id: string; full_name: string | null; email: string }[] };
  const employees = (employeesRes.data as { id: string; full_name: string | null; email: string }[] | null) || [];

  return (
    <div className="max-w-7xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {isAdmin ? 'All Leads' : 'My Leads'}
          </h1>
          <p className="text-sm text-slate-500">
            {isAdmin
              ? 'Assign leads to employees, monitor status changes live.'
              : 'Your assigned leads. Update status after every call.'}
          </p>
        </div>
        {isAdmin && (
          <div className="flex gap-2">
            <Link href="/leads/paste"
              className="inline-flex items-center gap-2 bg-white border border-slate-300 hover:border-brand-400 text-slate-700 text-sm font-medium px-3 py-2 rounded-md">
              <ClipboardPaste className="w-4 h-4" /> Paste WhatsApp list
            </Link>
            <Link href="/leads/import"
              className="inline-flex items-center gap-2 bg-white border border-slate-300 hover:border-brand-400 text-slate-700 text-sm font-medium px-3 py-2 rounded-md">
              <Upload className="w-4 h-4" /> Import Excel
            </Link>
            <Link href="/leads/new"
              className="inline-flex items-center gap-2 bg-brand-500 hover:bg-brand-600 text-white text-sm font-medium px-3 py-2 rounded-md">
              <Plus className="w-4 h-4" /> Add lead
            </Link>
          </div>
        )}
      </div>

      <LeadFilters initial={searchParams} isAdmin={isAdmin} employees={employees} />

      <div className="mt-6 bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr className="text-left text-xs uppercase text-slate-500">
                <th className="px-3 py-2">Lead</th>
                <th className="px-3 py-2">Interest</th>
                <th className="px-3 py-2">Quality</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2">Sub</th>
                {isAdmin && <th className="px-3 py-2">Assigned to</th>}
                <th className="px-3 py-2">Source</th>
                <th className="px-3 py-2">Created</th>
                <th className="px-3 py-2"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(leads || []).map((l: any) => (
                <LeadRow key={l.id} lead={l as any} isAdmin={isAdmin} employees={employees} />
              ))}
              {(!leads || leads.length === 0) && (
                <tr><td colSpan={9} className="px-3 py-10 text-center text-slate-500">
                  No leads found. {isAdmin && 'Try adding leads or relaxing filters.'}
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="px-3 py-2 text-xs text-slate-500 border-t border-slate-200 bg-slate-50">
          Showing {leads?.length ?? 0} lead{(leads?.length ?? 0) !== 1 && 's'} (limit 200)
        </div>
      </div>
    </div>
  );
}
