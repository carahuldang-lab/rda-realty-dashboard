import { createClient } from '@/lib/supabase/server';
import { notFound } from 'next/navigation';
import { getCurrentProfile } from '@/lib/auth';
import Link from 'next/link';
import LeadDetailEditor from '@/components/leads/LeadDetailEditor';
import { ArrowLeft, Phone, Mail, MessageCircle } from 'lucide-react';
import { formatDate } from '@/lib/utils';

export default async function LeadDetailPage({ params }: { params: { id: string } }) {
  const profile = await getCurrentProfile();
  const supabase = createClient();

  const { data: lead, error } = await supabase.from('leads').select('*').eq('id', params.id).single();
  if (error || !lead) notFound();

  const { data: employees } = profile.role === 'admin'
    ? await supabase.from('profiles').select('id, full_name, email').eq('is_active', true)
    : { data: [] };

  const { data: history } = await supabase
    .from('lead_status_history')
    .select('id, field_changed, old_value, new_value, remarks, created_at')
    .eq('lead_id', params.id)
    .order('created_at', { ascending: false })
    .limit(20);

  return (
    <div className="max-w-5xl">
      <Link href="/leads" className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900 mb-4">
        <ArrowLeft className="w-4 h-4" /> Back to leads
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <header className="bg-white border border-slate-200 rounded-lg p-6">
            <h1 className="text-2xl font-bold text-slate-900 mb-1">{lead.name || 'Unnamed Lead'}</h1>
            <p className="text-sm text-slate-500 mb-4 capitalize">
              From: {lead.source.replace(/_/g, ' ')} {lead.source_detail && `· ${lead.source_detail}`}
            </p>
            <div className="flex flex-wrap gap-2">
              {lead.phone && (
                <a href={`tel:${lead.phone}`} className="inline-flex items-center gap-2 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-sm font-medium px-3 py-2 rounded-md">
                  <Phone className="w-4 h-4" /> {lead.phone}
                </a>
              )}
              {lead.whatsapp_number && (
                <a href={`https://wa.me/${lead.whatsapp_number.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 bg-green-50 text-green-700 hover:bg-green-100 text-sm font-medium px-3 py-2 rounded-md">
                  <MessageCircle className="w-4 h-4" /> WhatsApp
                </a>
              )}
              {lead.email && (
                <a href={`mailto:${lead.email}`} className="inline-flex items-center gap-2 bg-blue-50 text-blue-700 hover:bg-blue-100 text-sm font-medium px-3 py-2 rounded-md">
                  <Mail className="w-4 h-4" /> {lead.email}
                </a>
              )}
            </div>
          </header>

          <LeadDetailEditor
            lead={lead}
            isAdmin={profile.role === 'admin'}
            currentUserId={profile.id}
            employees={(employees as any[]) || []}
          />

          <section className="bg-white border border-slate-200 rounded-lg p-6">
            <h2 className="text-lg font-semibold text-slate-900 mb-3">Change history</h2>
            {!history || history.length === 0 ? (
              <p className="text-sm text-slate-500">No history yet.</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {history.map(h => (
                  <li key={h.id} className="border-l-2 border-brand-200 pl-3 py-1">
                    <div className="text-slate-700">
                      <span className="font-medium capitalize">{h.field_changed.replace(/_/g, ' ')}</span>:
                      {' '}<span className="text-slate-500">{h.old_value || '—'}</span>
                      {' '}→ <span className="font-medium">{h.new_value || '—'}</span>
                    </div>
                    {h.remarks && <div className="text-xs text-slate-500 italic mt-0.5">"{h.remarks}"</div>}
                    <div className="text-xs text-slate-400">{formatDate(h.created_at)}</div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="bg-white border border-slate-200 rounded-lg p-6 h-fit text-sm">
          <h3 className="font-semibold text-slate-900 mb-3">Lead facts</h3>
          <dl className="space-y-2">
            <Fact label="Location"  value={`${lead.location_interest || '—'}${lead.pin_code_interest ? ' · ' + lead.pin_code_interest : ''}`} />
            <Fact label="BHK"       value={lead.bhk_interest || '—'} />
            <Fact label="Budget"    value={`${lead.budget_min || '—'} – ${lead.budget_max || '—'}`} />
            <Fact label="Created"   value={formatDate(lead.created_at)} />
            <Fact label="Next action" value={formatDate(lead.next_action_date)} />
          </dl>
        </aside>
      </div>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-slate-500">{label}</dt>
      <dd className="font-medium text-slate-900 text-right">{value}</dd>
    </div>
  );
}
