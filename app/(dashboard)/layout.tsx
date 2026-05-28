import { getCurrentProfile } from '@/lib/auth';
import Sidebar from '@/components/shell/Sidebar';
import Topbar from '@/components/shell/Topbar';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const profile = await getCurrentProfile();
  return (
    <div className="min-h-screen flex">
      <Sidebar profile={profile} />
      <div className="flex-1 flex flex-col">
        <Topbar profile={profile} />
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
