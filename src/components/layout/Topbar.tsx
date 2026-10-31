'use client';

import { usePathname, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Menu, LogOut, ChevronDown } from 'lucide-react';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import { StatusBadge } from '@/components/ui/status-badge';
import { createClient } from '@/lib/supabase/client';
import { LogoutButton } from '@/components/auth/LogoutButton';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface TopbarProps {
  userName: string;
  userRole: string;
  isVerified?: boolean;
  userEmail?: string | null;
  userPhone?: string | null;
  onMenuClick: () => void;
}

const routeTitles: Record<string, string> = {
  '/client': 'Dashboard',
  '/client/tenders': 'My Tenders',
  '/client/tenders/new': 'New Tender',
  '/client/messages': 'Messages',
  '/client/wallet': 'Wallet',
  '/contractor': 'Dashboard',
  '/contractor/tenders': 'Tender Feed',
  '/contractor/bids': 'My Bids',
  '/contractor/messages': 'Messages',
  '/contractor/verification': 'Verification',
  '/contractor/wallet': 'Wallet',
  '/admin': 'Dashboard',
  '/admin/verifications': 'Contractor Verifications',
  '/admin/users': 'User Management',
  '/admin/disputes': 'Dispute Queue',
};

export function Topbar({ userName, userRole, isVerified, userEmail, userPhone, onMenuClick }: TopbarProps) {
  const pathname = usePathname();
  const router = useRouter();

  const getPageTitle = () => {
    if (routeTitles[pathname]) return routeTitles[pathname];
    if (pathname.includes('/chat')) return 'Project Discussion';
    if (pathname.includes('/agreement')) return 'Agreement';
    if (pathname.includes('/edit')) return 'Edit Tender';
    if (pathname.includes('/review')) return 'Review & Ratings';
    if (pathname.startsWith('/client/tenders/')) return 'Tender Overview';
    if (pathname.startsWith('/contractor/tenders/')) return 'Tender Overview';
    return 'Construct';
  };

  const handleLogout = async () => {
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      window.location.href = '/login';
    } catch {
      window.location.href = '/login';
    }
  };

  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-border bg-background px-4 md:px-6 z-30">
      <div className="flex items-center gap-3 min-w-0">
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden h-9 w-9 text-muted-foreground hover:text-foreground shrink-0"
          onClick={onMenuClick}
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </Button>
        <div className="flex items-center gap-2 min-w-0">
          <h2 className="text-base font-semibold text-foreground truncate">
            {getPageTitle()}
          </h2>
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        <ThemeToggle />

        {/* User Dropdown Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant="ghost"
                size="sm"
                className="flex items-center gap-2 pl-2 pr-2.5 h-9 rounded-full border border-border hover:bg-muted"
                aria-label="User menu"
              >
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-semibold">
                  {userName ? userName.charAt(0).toUpperCase() : 'U'}
                </div>
                <span className="hidden sm:inline-block text-xs font-medium max-w-[120px] truncate">
                  {userName || 'User'}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
              </Button>
            }
          />
          <DropdownMenuContent align="end" className="w-64 p-2 shadow-lg">
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col space-y-1">
                <p className="text-sm font-semibold leading-none truncate text-foreground">{userName || 'User'}</p>
                {userEmail && (
                  <p className="text-xs text-muted-foreground truncate">{userEmail}</p>
                )}
                <div className="flex items-center gap-2 mt-1.5 pt-0.5">
                  <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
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
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              onClick={handleLogout}
              className="cursor-pointer gap-2 text-destructive focus:bg-destructive/10 focus:text-destructive py-2"
            >
              <LogOut className="h-4 w-4" />
              <span className="font-medium text-xs">Log out</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Visible direct logout button */}
        <Button
          variant="ghost"
          size="sm"
          onClick={handleLogout}
          className="h-9 px-2.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 gap-1.5 shrink-0"
          title="Log out"
          aria-label="Log out"
        >
          <LogOut className="h-4 w-4" />
          <span className="hidden md:inline text-xs font-medium">Log out</span>
        </Button>
      </div>
    </header>
  );
}
