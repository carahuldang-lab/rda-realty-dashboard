'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import type { Profile } from '@/lib/supabase/types';
import { Home, Building2, Users, FolderOpen, Settings, BarChart3 } from 'lucide-react';

const NAV = [
  { href: '/',           label: 'Home',       icon: Home,        adminOnly: false },
  { href: '/projects',   label: 'Projects',   icon: Building2,   adminOnly: false },
  { href: '/leads',      label: 'Leads',      icon: Users,       adminOnly: false },
  { href: '/resources',  label: 'Resources',  icon: FolderOpen,  adminOnly: false },
  { href: '/admin/analytics', label: 'Analytics', icon: BarChart3, adminOnly: true },
  { href: '/admin/users',     label: 'Team',      icon: Settings,  adminOnly: true },
];

export default function Sidebar({ profile }: { profile: Profile }) {
  const pathname = usePathname();
  const isAdmin = profile.role === 'admin';
  return (
    <aside className="w-60 bg-white border-r border-slate-200 flex flex-col">
      <div className="px-5 py-5 border-b border-slate-200">
        <div className="font-bold text-lg text-slate-900">RDA Realty</div>
        <div className="text-xs text-slate-500">CP Dashboard</div>
      </div>
      <nav className="flex-1 p-3 space-y-1">
        {NAV.filter(n => !n.adminOnly || isAdmin).map(({ href, label, icon: Icon }) => {
          const active = pathname === href || (href !== '/' && pathname.startsWith(href));
          return (
            <Link key={href} href={href}
              className={cn(
                'flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition',
                active
                  ? 'bg-brand-50 text-brand-700'
                  : 'text-slate-700 hover:bg-slate-100'
              )}>
              <Icon className="w-4 h-4" />
              {label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
