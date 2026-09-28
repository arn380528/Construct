import { getCurrentProfile } from '@/lib/auth/getCurrentProfile';
import { redirect } from 'next/navigation';
import { getDashboardForRole } from '@/lib/auth/roles';
import { DashboardShell } from '@/components/layout/DashboardShell';
import type { SidebarItem } from '@/components/layout/Sidebar';

const adminSidebarItems: SidebarItem[] = [
  { label: 'Dashboard', href: '/admin', icon: 'dashboard' },
  { label: 'Verifications', href: '/admin/verifications', icon: 'verifications', disabled: true, weekTag: 'W7' },
  { label: 'Users', href: '/admin/users', icon: 'users' },
  { label: 'Disputes', href: '/admin/disputes', icon: 'disputes', disabled: true, weekTag: 'W7' },
];

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { profile } = await getCurrentProfile();

  // Role guard: redirect non-admins to their own dashboard
  if (profile.role !== 'admin') {
    redirect(getDashboardForRole(profile.role));
  }

  return (
    <DashboardShell
      sidebarItems={adminSidebarItems}
      userName={profile.full_name}
      userRole={profile.role}
    >
      {children}
    </DashboardShell>
  );
}
