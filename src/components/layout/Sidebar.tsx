'use client';

import { useState } from 'react';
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
  Mail,
  Phone,
  Eye,
  EyeOff,
  MapPin,
  type LucideIcon,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/status-badge';
import { LogoutButton } from '@/components/auth/LogoutButton';
import { formatAadhaar } from '@/lib/auth/profile-utils';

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
  userEmail?: string | null;
  userPhone?: string | null;
  userAadhaar?: string | null;
  userCity?: string | null;
  onItemClick?: () => void;
  onClose?: () => void;
}

export function Sidebar({
  items,
  userName,
  userRole,
  isVerified,
  userEmail,
  userPhone,
  userAadhaar,
  userCity,
  onItemClick,
  onClose,
}: SidebarProps) {
  const pathname = usePathname();
  const [showAadhaar, setShowAadhaar] = useState(false);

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

      {/* Footer with User Profile Card & Info */}
      <div className="p-3 border-t border-sidebar-border bg-sidebar shrink-0">
        <div className="rounded-xl border border-sidebar-border/80 bg-sidebar-accent/50 p-3 space-y-2.5">
          {/* Main User Row */}
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary font-bold text-sm">
              {userName ? userName.charAt(0).toUpperCase() : 'U'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-sidebar-foreground truncate" title={userName || 'User'}>
                {userName || 'User'}
              </p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground bg-muted/70 px-1.5 py-0.2 rounded capitalize">
                  {userRole}
                </span>
                {isVerified && (
                  <span className="inline-flex items-center gap-0.5 text-[10px] font-medium text-emerald-500 bg-emerald-500/10 px-1 py-0.2 rounded">
                    <ShieldCheck className="h-3 w-3" /> Verified
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* User Details: Email, Phone, Aadhaar, City */}
          <div className="space-y-1.5 pt-1.5 border-t border-sidebar-border/60 text-[11px] text-muted-foreground">
            {userEmail && (
              <div className="flex items-center gap-1.5 truncate" title={userEmail}>
                <Mail className="h-3 w-3 shrink-0 text-muted-foreground/70" />
                <span className="truncate">{userEmail}</span>
              </div>
            )}
            {userPhone && (
              <div className="flex items-center gap-1.5 truncate" title={userPhone}>
                <Phone className="h-3 w-3 shrink-0 text-muted-foreground/70" />
                <span>{userPhone}</span>
              </div>
            )}
            {userAadhaar && (
              <div className="flex items-center justify-between gap-1 text-[11px]">
                <div className="flex items-center gap-1.5 min-w-0">
                  <ShieldCheck className="h-3 w-3 shrink-0 text-accent" />
                  <span className="font-mono text-[10.5px]">
                    {showAadhaar ? formatAadhaar(userAadhaar, false) : formatAadhaar(userAadhaar, true)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAadhaar(!showAadhaar)}
                  className="text-muted-foreground hover:text-foreground p-0.5 transition-colors cursor-pointer"
                  title={showAadhaar ? 'Hide Aadhaar' : 'Show full Aadhaar'}
                  aria-label={showAadhaar ? 'Hide Aadhaar' : 'Show full Aadhaar'}
                >
                  {showAadhaar ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                </button>
              </div>
            )}
            {userCity && (
              <div className="flex items-center gap-1.5 truncate text-[10.5px]">
                <MapPin className="h-3 w-3 shrink-0 text-muted-foreground/70" />
                <span className="truncate">{userCity}</span>
              </div>
            )}
          </div>

          {/* Prominent Log out Button */}
          <div className="pt-1">
            <LogoutButton
              onLogout={onClose}
              variant="outline"
              size="sm"
              showText={true}
              text="Log out"
              className="w-full h-7 text-xs font-medium text-destructive hover:bg-destructive/10 hover:text-destructive border-border/60 justify-center cursor-pointer"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
