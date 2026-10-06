'use client';

import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Search } from 'lucide-react';
import Link from 'next/link';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function UsersTable({ users }: { users: any[] }) {
  const [search, setSearch] = useState('');

  const filteredUsers = users.filter((user) => {
    const term = search.toLowerCase();
    return (
      user.full_name?.toLowerCase().includes(term) ||
      user.role.toLowerCase().includes(term) ||
      user.city?.toLowerCase().includes(term)
    );
  });

  return (
    <div className="space-y-4">
      <div className="relative max-w-sm">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search users..."
          className="pl-8"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr className="border-b">
                  <th className="text-left py-3 px-4 font-medium">Name</th>
                  <th className="text-left py-3 px-4 font-medium">Role</th>
                  <th className="text-left py-3 px-4 font-medium">City</th>
                  <th className="text-left py-3 px-4 font-medium">Verified</th>
                  <th className="text-left py-3 px-4 font-medium">Joined</th>
                  <th className="text-left py-3 px-4 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((user) => (
                  <tr key={user.id} className="border-b last:border-0 hover:bg-muted/30">
                    <td className="py-3 px-4 font-medium">{user.full_name || '—'}</td>
                    <td className="py-3 px-4">
                      <Badge variant="secondary" className="capitalize">
                        {user.role}
                      </Badge>
                    </td>
                    <td className="py-3 px-4">{user.city || '—'}</td>
                    <td className="py-3 px-4">
                      {user.role === 'contractor' ? (
                        <Badge variant={user.is_verified ? 'default' : 'outline'}>
                          {user.is_verified ? 'Yes' : 'No'}
                        </Badge>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="py-3 px-4 text-muted-foreground">
                      {new Date(user.created_at).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4">
                      {user.role === 'contractor' && (
                        <Link 
                          href={`/admin/verifications?contractor=${user.id}`}
                          className="text-primary hover:underline text-xs"
                        >
                          View History
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
                {filteredUsers.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-muted-foreground">
                      No users found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
