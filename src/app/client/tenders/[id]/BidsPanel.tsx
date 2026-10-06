'use client';

import React, { useState, useTransition } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { ChevronDown, ChevronUp, Loader2, User, CheckCircle2, ShieldCheck } from 'lucide-react';
import { awardBid } from './award-actions';
import { toast } from 'sonner';

interface Bid {
  id: string;
  price: number;
  timeline_days: number;
  note: string | null;
  proposed_milestones: any[];
  status: string;
  contractor: {
    full_name: string;
    company_name: string | null;
    city: string | null;
    is_verified: boolean;
    avgRating?: number | null;
    reviewCount?: number;
  };
}

interface BidsPanelProps {
  tenderId: string;
  bids: Bid[];
  isAwarded: boolean;
  estimateTotalMax: number | null;
}

export function BidsPanel({ tenderId, bids, isAwarded, estimateTotalMax }: BidsPanelProps) {
  const [expandedBidId, setExpandedBidId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [awardingId, setAwardingId] = useState<string | null>(null);
  
  // Sort bids by price ascending
  const sortedBids = [...bids].sort((a, b) => {
    // If awarded, push accepted bid to top regardless of price
    if (isAwarded) {
      if (a.status === 'accepted') return -1;
      if (b.status === 'accepted') return 1;
    }
    return a.price - b.price;
  });

  const toggleExpand = (id: string) => {
    setExpandedBidId(prev => prev === id ? null : id);
  };

  const handleAward = (bidId: string) => {
    if (!confirm('Are you sure you want to award the tender to this bid? This action cannot be undone and will close bidding for everyone else.')) {
      return;
    }
    
    setAwardingId(bidId);
    startTransition(async () => {
      const res = await awardBid(bidId, tenderId);
      if (res.ok) {
        toast.success('Tender awarded successfully!');
      } else {
        toast.error(res.error || 'Failed to award tender');
      }
      setAwardingId(null);
    });
  };

  if (bids.length === 0) {
    return (
      <div className="mt-12 space-y-4">
        <h2 className="text-lg font-semibold">Contractor Bids</h2>
        <Card className="bg-muted/30 border-dashed">
          <CardContent className="p-12 text-center text-muted-foreground">
            No bids have been submitted yet.
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mt-12 space-y-4">
      <div className="flex justify-between items-end">
        <h2 className="text-lg font-semibold">Contractor Bids ({bids.length})</h2>
        {isAwarded && (
          <Badge className="bg-green-100 text-green-800 border-green-200">
            Tender Awarded
          </Badge>
        )}
      </div>

      <div className="border rounded-lg overflow-hidden bg-card">
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead>Contractor</TableHead>
              <TableHead className="text-right">Price (₹)</TableHead>
              <TableHead className="text-right">Timeline</TableHead>
              <TableHead className="w-16"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedBids.map((bid) => {
              const isExpanded = expandedBidId === bid.id;
              const isAccepted = bid.status === 'accepted';
              const isRejected = bid.status === 'rejected';
              
              let priceColor = '';
              if (estimateTotalMax && bid.price <= estimateTotalMax) {
                priceColor = 'text-green-700 dark:text-green-400 font-medium';
              } else if (estimateTotalMax) {
                priceColor = 'text-amber-700 dark:text-amber-400';
              }

              return (
                <React.Fragment key={bid.id}>
                  {/* Main Row */}
                  <TableRow 
                    className={`hover:bg-muted/30 cursor-pointer ${
                      isAccepted ? 'bg-green-50/50 hover:bg-green-50/80 dark:bg-green-950/20' : 
                      isRejected ? 'opacity-60' : ''
                    }`}
                    onClick={() => toggleExpand(bid.id)}
                  >
                    <TableCell>
                      <div className="font-medium text-sm flex items-center gap-2">
                        {bid.contractor.company_name || bid.contractor.full_name}
                        {bid.contractor.is_verified && (
                          <span title="Verified Contractor" className="flex items-center"><ShieldCheck className="h-3.5 w-3.5 text-blue-500" /></span>
                        )}
                        {isAccepted && (
                          <Badge className="ml-2 bg-green-100 text-green-800 hover:bg-green-100 border-none px-1.5 py-0">
                            Winner
                          </Badge>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground flex items-center gap-2 mt-0.5">
                        <span className="flex items-center gap-1"><User className="h-3 w-3" /> {bid.contractor.full_name}</span>
                        {bid.contractor.city && <span>• {bid.contractor.city}</span>}
                        {bid.contractor.avgRating !== undefined && bid.contractor.avgRating !== null && (
                          <span className="flex items-center gap-1 ml-1 text-yellow-600 dark:text-yellow-500 font-medium">
                            ★ {bid.contractor.avgRating.toFixed(1)} ({bid.contractor.reviewCount})
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className={`text-right text-sm tabular-nums ${priceColor}`}>
                      {bid.price.toLocaleString()}
                    </TableCell>
                    <TableCell className="text-right text-sm">
                      {bid.timeline_days} days
                    </TableCell>
                    <TableCell className="text-right">
                      {isExpanded ? <ChevronUp className="h-4 w-4 text-muted-foreground ml-auto" /> : <ChevronDown className="h-4 w-4 text-muted-foreground ml-auto" />}
                    </TableCell>
                  </TableRow>

                  {/* Expanded Details Row */}
                  {isExpanded && (
                    <TableRow className={isAccepted ? 'bg-green-50/30 dark:bg-green-950/10' : 'bg-muted/10'}>
                      <TableCell colSpan={4} className="p-0 border-b-0">
                        <div className="p-4 space-y-4">
                          {bid.note && (
                            <div>
                              <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Message</h4>
                              <p className="text-sm bg-background border rounded-md p-3">
                                {bid.note}
                              </p>
                            </div>
                          )}
                          
                          <div>
                            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Proposed Milestones</h4>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                              {bid.proposed_milestones.map((m: any, i: number) => (
                                <div key={i} className="flex justify-between bg-background border p-2 rounded">
                                  <span>{m.title}</span>
                                  <span className="font-medium text-muted-foreground">{m.percentage}%</span>
                                </div>
                              ))}
                            </div>
                          </div>

                          {!isAwarded && bid.status === 'submitted' && (
                            <div className="pt-3 border-t flex justify-end">
                              <Button 
                                onClick={(e) => { e.stopPropagation(); handleAward(bid.id); }}
                                disabled={isPending}
                                className="gap-2"
                              >
                                {awardingId === bid.id ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <CheckCircle2 className="h-4 w-4" />
                                )}
                                Select this Bid
                              </Button>
                            </div>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </React.Fragment>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
