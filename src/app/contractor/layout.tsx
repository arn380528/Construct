import { getCurrentProfile } from '@/lib/auth/getCurrentProfile';
import { redirect } from 'next/navigation';
import { getDashboardForRole } from '@/lib/auth/roles';
import { DashboardShell } from '@/components/layout/DashboardShell';
import type { SidebarItem } from '@/components/layout/Sidebar';

const contractorSidebarItems: SidebarItem[] = [
  { label: 'Dashboard', href: '/contractor', icon: 'dashboard' },
  { label: 'Tender Feed', href: '/contractor/tenders', icon: 'tender-feed', disabled: true, weekTag: 'W4' },
  { label: 'My Bids', href: '/contractor/bids', icon: 'my-bids', disabled: true, weekTag: 'W4' },
  { label: 'Messages', href: '/contractor/messages', icon: 'messages', disabled: true, weekTag: 'W5' },
  { label: 'Agreements', href: '/contractor/agreements', icon: 'agreements', disabled: true, weekTag: 'W5' },
  { label: 'Wallet', href: '/contractor/wallet', icon: 'wallet', disabled: true, weekTag: 'W6' },
  { label: 'Verification', href: '/contractor/verification', icon: 'verification', disabled: true, weekTag: 'W7' },
];

export default async function ContractorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { profile } = await getCurrentProfile();

  // Role guard: redirect non-contractors to their own dashboard
  if (profile.role !== 'contractor') {
    redirect(getDashboardForRole(profile.role));
  }

  return (
    <DashboardShell
      sidebarItems={contractorSidebarItems}
      userName={profile.full_name}
      userRole={profile.role}
      isVerified={profile.is_verified}
    >
      {children}
    </DashboardShell>
  );
}
