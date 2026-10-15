'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  FilePlus,
  Briefcase,
  Search,
  Gavel,
  MessageSquare,
  Wallet,
  ShieldCheck,
  Users,
  AlertTriangle,
  X,
  type LucideIcon,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/status-badge';

const iconMap: Record<string, LucideIcon> = {
  dashboard: LayoutDashboard,
  'new-tender': FilePlus,
  'my-tenders': Briefcase,
  'tender-feed': Search,
  'my-bids': Gavel,
  messages: MessageSquare,
  wallet: Wallet,
  verification: ShieldCheck,
  verifications: ShieldCheck,
  users: Users,
  disputes: AlertTriangle,
};

export interface SidebarItem {
  label: string;
  href: string;
  icon: string;
  disabled?: boolean;
  weekTag?: string;
}

interface SidebarProps {
  items: SidebarItem[];
  userName: string;
  userRole: string;
  isVerified?: boolean;
  onItemClick?: () => void;
  onClose?: () => void;
}

export function Sidebar({
  items,
  userName,
  userRole,
  isVerified,
  onItemClick,
  onClose,
}: SidebarProps) {
  const pathname = usePathname();

  const isItemActive = (href: string) => {
    if (pathname === href) return true;
    if (href === '/client' || href === '/contractor' || href === '/admin') return false;
    return pathname.startsWith(href);
  };

  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      {/* Header */}
      <div className="flex h-16 shrink-0 items-center justify-between px-5 border-b border-sidebar-border">
        <Link
          href={userRole === 'contractor' ? '/contractor' : userRole === 'admin' ? '/admin' : '/client'}
          className="flex items-center gap-2.5 font-bold text-lg text-sidebar-foreground tracking-tight"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground font-black text-sm">
            C
          </div>
          <span>Construct</span>
        </Link>
        {onClose && (
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden text-sidebar-foreground hover:bg-sidebar-accent"
            onClick={onClose}
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </Button>
        )}
      </div>

      {/* Nav List - Scrollable */}
      <div className="flex-1 overflow-y-auto p-3">
        <nav className="flex flex-col gap-1">
          {items.map((item) => {
            const Icon = iconMap[item.icon] || LayoutDashboard;
            const isActive = isItemActive(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onItemClick}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-sidebar-primary text-sidebar-primary-foreground font-semibold shadow-xs'
                    : 'text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-sidebar-primary-foreground' : 'text-muted-foreground'}`} />
                <span className="flex-1 truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Footer with User & Role */}
      <div className="p-3 border-t border-sidebar-border bg-sidebar shrink-0">
        <div className="flex items-center gap-3 px-3 py-2 rounded-lg bg-sidebar-accent/50">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary font-semibold text-sm">
            {userName ? userName.charAt(0).toUpperCase() : 'U'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-sidebar-foreground truncate">
              {userName || 'User'}
            </p>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="text-xs text-muted-foreground capitalize">
                {userRole}
              </span>
              {userRole === 'contractor' && (
                <StatusBadge
                  status={isVerified ? 'verified' : 'unverified'}
                  label={isVerified ? 'Verified' : 'Unverified'}
                  className="text-[10px] h-4 px-1.5"
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
