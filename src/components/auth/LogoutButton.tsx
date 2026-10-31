'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { LogOut } from 'lucide-react';

interface LogoutButtonProps {
  className?: string;
  variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link';
  size?: 'default' | 'sm' | 'lg' | 'icon';
  showText?: boolean;
  text?: string;
  onLogout?: () => void;
}

export function LogoutButton({
  className,
  variant = 'ghost',
  size = 'sm',
  showText = true,
  text = 'Log out',
  onLogout,
}: LogoutButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleLogout = async () => {
    setLoading(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      if (onLogout) onLogout();
      window.location.href = '/login';
    } catch (err) {
      console.error('Logout error:', err);
      window.location.href = '/login';
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      variant={variant}
      size={size}
      onClick={handleLogout}
      disabled={loading}
      className={className}
      aria-label="Log out"
      title="Log out"
    >
      <LogOut className={`h-4 w-4 ${showText ? 'mr-2' : ''}`} />
      {showText && <span>{loading ? 'Logging out...' : text}</span>}
    </Button>
  );
}
