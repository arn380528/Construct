'use client';

import { useState } from 'react';
import { usePathname } from 'next/navigation';
import { Sidebar, type SidebarItem } from './Sidebar';
import { Topbar } from './Topbar';

interface DashboardShellProps {
  children: React.ReactNode;
  sidebarItems: SidebarItem[];
  userName: string;
  userRole: string;
  isVerified?: boolean;
  userEmail?: string | null;
  userPhone?: string | null;
  userAadhaar?: string | null;
  userCity?: string | null;
}

export function DashboardShell({
  children,
  sidebarItems,
  userName,
  userRole,
  isVerified,
  userEmail,
  userPhone,
  userAadhaar,
  userCity,
}: DashboardShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const pathname = usePathname();
  const isChatRoute = pathname.includes('/chat');

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-background text-foreground">
      {/* Mobile drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 transition-opacity backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <div className="relative flex w-72 max-w-[85vw] flex-1 flex-col bg-sidebar shadow-2xl z-10">
            <Sidebar
              items={sidebarItems}
              userName={userName}
              userRole={userRole}
              isVerified={isVerified}
              userEmail={userEmail}
              userPhone={userPhone}
              userAadhaar={userAadhaar}
              userCity={userCity}
              onItemClick={() => setSidebarOpen(false)}
              onClose={() => setSidebarOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Desktop sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:shrink-0 max-h-screen overflow-hidden border-r border-sidebar-border bg-sidebar">
        <Sidebar
          items={sidebarItems}
          userName={userName}
          userRole={userRole}
          isVerified={isVerified}
          userEmail={userEmail}
          userPhone={userPhone}
          userAadhaar={userAadhaar}
          userCity={userCity}
        />
      </aside>

      {/* Main column */}
      <div className="flex flex-col flex-1 min-w-0 h-screen overflow-hidden">
        <Topbar
          userName={userName}
          userRole={userRole}
          isVerified={isVerified}
          userEmail={userEmail}
          userPhone={userPhone}
          onMenuClick={() => setSidebarOpen(true)}
        />

        {isChatRoute ? (
          <main className="flex-1 min-h-0 overflow-hidden flex flex-col">
            {children}
          </main>
        ) : (
          <main className="flex-1 overflow-y-auto">
            <div className="max-w-7xl mx-auto p-4 md:p-6 lg:p-8">
              {children}
            </div>
          </main>
        )}
      </div>
    </div>
  );
}
