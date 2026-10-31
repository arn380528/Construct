import { getCurrentProfile } from '@/lib/auth/getCurrentProfile';
import { redirect } from 'next/navigation';
import { getDashboardForRole } from '@/lib/auth/roles';
import { DashboardShell } from '@/components/layout/DashboardShell';
import type { SidebarItem } from '@/components/layout/Sidebar';

const clientSidebarItems: SidebarItem[] = [
  { label: 'Dashboard', href: '/client', icon: 'dashboard' },
  { label: 'New Tender', href: '/client/tenders/new', icon: 'new-tender' },
  { label: 'My Tenders', href: '/client/tenders', icon: 'my-tenders' },
  { label: 'Messages', href: '/client/messages', icon: 'messages' },
  { label: 'Wallet', href: '/client/wallet', icon: 'wallet' },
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
      isVerified={profile.is_verified}
      userEmail={profile.details?.email}
      userPhone={profile.details?.phone}
      userAadhaar={profile.details?.aadhaar}
      userCity={profile.details?.city || profile.city}
    >
      {children}
    </DashboardShell>
  );
}
