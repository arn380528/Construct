import { Badge } from '@/components/ui/badge';
import { LogoutButton } from '@/components/auth/LogoutButton';
import { Button } from '@/components/ui/button';
import { Menu } from 'lucide-react';

interface TopbarProps {
  userName: string;
  userRole: string;
  isVerified?: boolean;
  onMenuClick: () => void;
}

export function Topbar({ userName, userRole, isVerified, onMenuClick }: TopbarProps) {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b bg-background px-4 md:px-6">
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden"
          onClick={onMenuClick}
        >
          <Menu className="h-5 w-5" />
        </Button>
        <span className="font-medium text-sm md:text-base truncate max-w-[200px]">
          {userName || 'User'}
        </span>
        <Badge variant="secondary" className="capitalize">
          {userRole}
        </Badge>
        {userRole === 'contractor' && (
          <Badge variant={isVerified ? 'default' : 'outline'}>
            {isVerified ? 'Verified' : 'Not verified'}
          </Badge>
        )}
      </div>
      <LogoutButton />
    </header>
  );
}
