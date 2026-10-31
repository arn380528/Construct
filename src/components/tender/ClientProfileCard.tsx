'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  User,
  Phone,
  Mail,
  ShieldCheck,
  Eye,
  EyeOff,
  Copy,
  Check,
  MapPin,
  ExternalLink,
} from 'lucide-react';
import { formatAadhaar, type ClientDetails } from '@/lib/auth/profile-utils';
import { toast } from 'sonner';

interface ClientProfileCardProps {
  client: {
    id: string;
    full_name: string;
    city?: string | null;
    is_verified?: boolean;
    created_at?: string;
  };
  details: ClientDetails;
}

export function ClientProfileCard({ client, details }: ClientProfileCardProps) {
  const [showAadhaar, setShowAadhaar] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const copyToClipboard = (text: string, fieldName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    toast.success(`${fieldName} copied to clipboard`);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const rawPhone = details.phone?.replace(/\D/g, '') || '';
  const displayAadhaar = details.aadhaar
    ? showAadhaar
      ? formatAadhaar(details.aadhaar, false)
      : formatAadhaar(details.aadhaar, true)
    : null;

  return (
    <Card className="border border-border/80 shadow-xs overflow-hidden">
      <CardHeader className="pb-3 border-b border-border/60 bg-muted/20">
        <div className="flex items-center justify-between">
          <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <User className="h-3.5 w-3.5 text-primary" /> Client Profile & Verification
          </CardTitle>
          {client.is_verified && (
            <Badge variant="outline" className="text-[10px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 gap-1 py-0.5">
              <ShieldCheck className="h-3 w-3" /> Verified Client
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="pt-4 space-y-3.5 text-xs">
        {/* Name and Avatar */}
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary font-bold text-base">
            {client.full_name ? client.full_name.charAt(0).toUpperCase() : 'C'}
          </div>
          <div className="min-w-0 flex-1">
            <h4 className="text-sm font-semibold text-foreground truncate">
              {client.full_name || 'Client'}
            </h4>
            <div className="flex items-center gap-1.5 text-muted-foreground mt-0.5">
              <MapPin className="h-3 w-3 text-muted-foreground/80 shrink-0" />
              <span className="truncate">{client.city || details.city || 'India'}</span>
            </div>
          </div>
        </div>

        {/* Contact Info List */}
        <div className="space-y-2 rounded-lg bg-muted/30 p-3 border border-border/50">
          {/* Phone */}
          {details.phone ? (
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Phone className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                <span className="font-medium text-foreground truncate">{details.phone}</span>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6 text-muted-foreground hover:text-foreground cursor-pointer"
                  onClick={() => copyToClipboard(details.phone!, 'Phone number')}
                  title="Copy Phone"
                >
                  {copiedField === 'Phone number' ? (
                    <Check className="h-3 w-3 text-emerald-500" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                </Button>
                <a
                  href={`tel:${rawPhone}`}
                  className="inline-flex h-6 items-center px-2 rounded text-[11px] font-medium bg-primary/10 text-primary hover:bg-primary/20 transition-colors"
                >
                  Call
                </a>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-muted-foreground">
              <Phone className="h-3.5 w-3.5" />
              <span>Phone available upon bid acceptance</span>
            </div>
          )}

          {/* Email */}
          {details.email && (
            <div className="flex items-center justify-between gap-2 pt-1 border-t border-border/40">
              <div className="flex items-center gap-2 min-w-0">
                <Mail className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                <span className="text-foreground truncate" title={details.email}>
                  {details.email}
                </span>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6 text-muted-foreground hover:text-foreground cursor-pointer"
                  onClick={() => copyToClipboard(details.email!, 'Email')}
                  title="Copy Email"
                >
                  {copiedField === 'Email' ? (
                    <Check className="h-3 w-3 text-emerald-500" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                </Button>
                <a
                  href={`mailto:${details.email}`}
                  className="inline-flex h-6 items-center px-2 rounded text-[11px] font-medium bg-muted hover:bg-muted/80 text-foreground transition-colors"
                >
                  <ExternalLink className="h-3 w-3 mr-1" /> Mail
                </a>
              </div>
            </div>
          )}

          {/* Aadhaar Verification */}
          {details.aadhaar && (
            <div className="flex items-center justify-between gap-2 pt-1 border-t border-border/40">
              <div className="flex items-center gap-2 min-w-0">
                <ShieldCheck className="h-3.5 w-3.5 text-accent shrink-0" />
                <span className="font-mono text-[11.5px] font-medium text-foreground tracking-wider">
                  {displayAadhaar}
                </span>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6 text-muted-foreground hover:text-foreground cursor-pointer"
                  onClick={() => setShowAadhaar(!showAadhaar)}
                  title={showAadhaar ? 'Mask Aadhaar' : 'Reveal full Aadhaar'}
                  aria-label={showAadhaar ? 'Mask Aadhaar' : 'Reveal full Aadhaar'}
                >
                  {showAadhaar ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                </Button>
                <Badge variant="outline" className="text-[10px] h-5 bg-primary/5 text-primary border-primary/20">
                  UIDAI Verified
                </Badge>
              </div>
            </div>
          )}
        </div>

        <p className="text-[11px] text-muted-foreground leading-normal">
          🔒 Contact details and Aadhaar identity verified for transparent bidding and agreement drafting.
        </p>
      </CardContent>
    </Card>
  );
}
