'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { Search, X } from 'lucide-react';

type Initial = {
  q?: string; pin?: string; locality?: string; bhk?: string;
  budgetMin?: string; budgetMax?: string; status?: string; source?: string;
};

export default function ProjectFilters({ initial }: { initial: Initial }) {
  const router = useRouter();
  const search = useSearchParams();
  const [state, setState] = useState<Initial>(initial || {});

  function apply() {
    const params = new URLSearchParams();
    Object.entries(state).forEach(([k, v]) => v && params.set(k, v as string));
    router.push(`/projects?${params.toString()}`);
  }
  function clear() {
    setState({});
    router.push('/projects');
  }

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-4">
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
        <input
          placeholder="Project or builder…" value={state.q || ''}
          onChange={(e) => setState({ ...state, q: e.target.value })}
          className="col-span-2 px-3 py-2 border border-slate-300 rounded-md text-sm"
        />
        <input
          placeholder="Pin code" value={state.pin || ''}
          onChange={(e) => setState({ ...state, pin: e.target.value })}
          className="px-3 py-2 border border-slate-300 rounded-md text-sm"
        />
        <input
          placeholder="Locality" value={state.locality || ''}
          onChange={(e) => setState({ ...state, locality: e.target.value })}
          className="px-3 py-2 border border-slate-300 rounded-md text-sm"
        />
        <input
          placeholder="Budget ≥ (₹)" type="number" value={state.budgetMin || ''}
          onChange={(e) => setState({ ...state, budgetMin: e.target.value })}
          className="px-3 py-2 border border-slate-300 rounded-md text-sm"
        />
        <input
          placeholder="Budget ≤ (₹)" type="number" value={state.budgetMax || ''}
          onChange={(e) => setState({ ...state, budgetMax: e.target.value })}
          className="px-3 py-2 border border-slate-300 rounded-md text-sm"
        />
        <select value={state.status || ''}
          onChange={(e) => setState({ ...state, status: e.target.value })}
          className="px-3 py-2 border border-slate-300 rounded-md text-sm">
          <option value="">Any status</option>
          <option value="pre_launch">Pre-launch</option>
          <option value="under_construction">Under construction</option>
          <option value="rtm">Ready to move</option>
          <option value="oc_received">OC received</option>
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
