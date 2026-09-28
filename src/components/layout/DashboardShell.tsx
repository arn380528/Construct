'use client';

import { useState } from 'react';
import { Sidebar, type SidebarItem } from './Sidebar';
import { Topbar } from './Topbar';
import { Menu } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface DashboardShellProps {
  children: React.ReactNode;
  sidebarItems: SidebarItem[];
  userName: string;
  userRole: string;
  isVerified?: boolean;
}

export function DashboardShell({
  children,
  sidebarItems,
  userName,
  userRole,
  isVerified,
}: DashboardShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-muted/30">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-background border-r transform transition-transform duration-200 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between h-16 px-4 border-b">
          <h1 className="text-xl font-bold">Construct</h1>
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setSidebarOpen(false)}
          >
            <Menu className="h-5 w-5" />
          </Button>
        </div>
        <Sidebar items={sidebarItems} onItemClick={() => setSidebarOpen(false)} />
      </aside>

      {/* Main content */}
      <div className="lg:pl-64">
        <Topbar
          userName={userName}
          userRole={userRole}
          isVerified={isVerified}
          onMenuClick={() => setSidebarOpen(true)}
        />
        <main className="p-4 md:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
