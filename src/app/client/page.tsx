import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FileText, HandCoins, MessageSquare, Wallet } from 'lucide-react';

export default function ClientDashboard() {
  const stats = [
    { label: 'Active Tenders', value: '0', icon: FileText },
    { label: 'Total Bids Received', value: '0', icon: HandCoins },
    { label: 'Unread Messages', value: '0', icon: MessageSquare },
    { label: 'Wallet Balance', value: '₹0', icon: Wallet },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Client Dashboard</h1>
        <p className="text-muted-foreground">
          Welcome to Construct. Create your first tender to get started.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{stat.label}</CardTitle>
                <Icon className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stat.value}</div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
