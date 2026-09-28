'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import {
  LayoutDashboard,
  FilePlus,
  FileText,
  MessageSquare,
  Handshake,
  Wallet,
  ShieldCheck,
  Users,
  AlertTriangle,
  Search,
  type LucideIcon,
} from 'lucide-react';

const iconMap: Record<string, LucideIcon> = {
  dashboard: LayoutDashboard,
  'new-tender': FilePlus,
  'my-tenders': FileText,
  'tender-feed': Search,
  'my-bids': FileText,
  messages: MessageSquare,
  agreements: Handshake,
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
  onItemClick?: () => void;
}

export function Sidebar({ items, onItemClick }: SidebarProps) {
  const pathname = usePathname();

  return (
    <nav className="flex flex-col gap-1 p-3">
      {items.map((item) => {
        const Icon = iconMap[item.icon] || LayoutDashboard;
        const isActive = pathname === item.href;

        if (item.disabled) {
          return (
            <div
              key={item.label}
              className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-muted-foreground cursor-not-allowed opacity-60"
            >
              <Icon className="h-4 w-4" />
              <span className="flex-1">{item.label}</span>
              {item.weekTag && (
                <Badge variant="outline" className="text-xs">
                  {item.weekTag}
                </Badge>
              )}
            </div>
          );
        }

        return (
          <Link
            key={item.label}
            href={item.href}
            onClick={onItemClick}
            className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors ${
              isActive
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground'
            }`}
          >
            <Icon className="h-4 w-4" />
            <span className="flex-1">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
