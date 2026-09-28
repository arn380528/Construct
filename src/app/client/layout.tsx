import { getCurrentProfile } from '@/lib/auth/getCurrentProfile';
import { redirect } from 'next/navigation';
import { getDashboardForRole } from '@/lib/auth/roles';
import { DashboardShell } from '@/components/layout/DashboardShell';
import type { SidebarItem } from '@/components/layout/Sidebar';

const clientSidebarItems: SidebarItem[] = [
  { label: 'Dashboard', href: '/client', icon: 'dashboard' },
  { label: 'New Tender', href: '/client/new-tender', icon: 'new-tender', disabled: true, weekTag: 'W2' },
  { label: 'My Tenders', href: '/client/tenders', icon: 'my-tenders', disabled: true, weekTag: 'W2' },
  { label: 'Messages', href: '/client/messages', icon: 'messages', disabled: true, weekTag: 'W5' },
  { label: 'Agreements', href: '/client/agreements', icon: 'agreements', disabled: true, weekTag: 'W5' },
  { label: 'Wallet', href: '/client/wallet', icon: 'wallet', disabled: true, weekTag: 'W6' },
];

export default async function ClientLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { profile } = await getCurrentProfile();

  // Role guard: redirect non-clients to their own dashboard
  if (profile.role !== 'client') {
    redirect(getDashboardForRole(profile.role));
  }

  return (
    <DashboardShell
      sidebarItems={clientSidebarItems}
      userName={profile.full_name}
      userRole={profile.role}
    >
      {children}
    </DashboardShell>
  );
}
