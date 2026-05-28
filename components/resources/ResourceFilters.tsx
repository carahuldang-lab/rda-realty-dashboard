'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Search, X } from 'lucide-react';

export default function ResourceFilters({ initial }: { initial: any }) {
  const router = useRouter();
  const [s, setS] = useState(initial || {});

  function apply() {
    const p = new URLSearchParams();
    Object.entries(s).forEach(([k, v]) => v && p.set(k, v as string));
    router.push(`/resources?${p.toString()}`);
  }
  function clear() { setS({}); router.push('/resources'); }

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <input placeholder="Search title / builder" value={s.q || ''}
          onChange={(e) => setS({ ...s, q: e.target.value })}
          className="col-span-2 px-3 py-2 border border-slate-300 rounded-md text-sm" />
        <input placeholder="Builder filter" value={s.builder || ''}
          onChange={(e) => setS({ ...s, builder: e.target.value })}
          className="px-3 py-2 border border-slate-300 rounded-md text-sm" />
        <select value={s.type || ''} onChange={(e) => setS({ ...s, type: e.target.value })}
          className="px-3 py-2 border border-slate-300 rounded-md text-sm">
          <option value="">Any type</option>
          <option value="brochure">Brochure</option>
          <option value="video">Sample flat video</option>
          <option value="floor_plan">Floor plan</option>
          <option value="price_sheet">Price sheet</option>
          <option value="virtual_tour">Virtual tour</option>
          <option value="image">Image</option>
          <option value="other">Other</option>
        </select>
      </div>
      <div className="flex gap-2 mt-3">
        <button onClick={apply} className="inline-flex items-center gap-2 bg-brand-500 hover:bg-brand-600 text-white text-sm font-medium px-4 py-2 rounded-md">
          <Search className="w-4 h-4" /> Search
        </button>
        <button onClick={clear} className="inline-flex items-center gap-2 text-slate-600 hover:text-slate-900 text-sm font-medium px-3 py-2 rounded-md">
          <X className="w-4 h-4" /> Clear
        </button>
      </div>
    </div>
  );
}
