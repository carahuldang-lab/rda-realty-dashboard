'use client';
import { createClient } from '@/lib/supabase/client';
import { Share2, ExternalLink, FileText, Video, Image as ImageIcon, Map } from 'lucide-react';
import { toast } from 'sonner';

const ICONS: Record<string, any> = {
  brochure: FileText, video: Video, floor_plan: Map,
  price_sheet: FileText, virtual_tour: Map, image: ImageIcon, other: FileText,
};

type R = {
  id: string; project_id: string | null; builder_name: string | null;
  resource_type: string; title: string; description: string | null;
  drive_url: string; thumbnail_url: string | null; view_count: number;
};

export default function ResourceCard({ resource }: { resource: R }) {
  const supabase = createClient();
  const Icon = ICONS[resource.resource_type] || FileText;

  async function open() {
    // Track view
    await supabase.from('resources').update({ view_count: resource.view_count + 1 }).eq('id', resource.id);
    window.open(resource.drive_url, '_blank', 'noopener,noreferrer');
  }

  function shareWhatsApp() {
    const text = `📄 ${resource.title}\n${resource.description ? resource.description + '\n' : ''}${resource.drive_url}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  }

  async function copyLink() {
    await navigator.clipboard.writeText(resource.drive_url);
    toast.success('Link copied');
  }

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-4 hover:border-brand-300 hover:shadow-sm transition">
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-center gap-2">
          <Icon className="w-5 h-5 text-brand-500" />
          <span className="text-xs uppercase font-medium text-slate-500">{resource.resource_type.replace(/_/g, ' ')}</span>
        </div>
        <span className="text-xs text-slate-400">{resource.view_count} views</span>
      </div>
      <div className="font-semibold text-slate-900 leading-tight mb-1">{resource.title}</div>
      {resource.builder_name && (
        <div className="text-xs text-slate-500 mb-2">🏗 {resource.builder_name}</div>
      )}
      {resource.description && (
        <div className="text-xs text-slate-600 mb-3 line-clamp-2">{resource.description}</div>
      )}
      <div className="flex items-center gap-2 mt-3">
        <button onClick={open}
          className="inline-flex items-center gap-1.5 bg-brand-500 hover:bg-brand-600 text-white text-xs font-medium px-3 py-1.5 rounded">
          <ExternalLink className="w-3.5 h-3.5" /> Open
        </button>
        <button onClick={shareWhatsApp}
          className="inline-flex items-center gap-1.5 bg-green-50 text-green-700 hover:bg-green-100 text-xs font-medium px-3 py-1.5 rounded">
          <Share2 className="w-3.5 h-3.5" /> WhatsApp
        </button>
        <button onClick={copyLink} className="text-xs text-slate-500 hover:text-slate-700 px-2 py-1.5">
          Copy link
        </button>
      </div>
    </div>
  );
}
