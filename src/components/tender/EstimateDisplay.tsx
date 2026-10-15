import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatINR } from '@/lib/constants/format';
import { Info, Clock } from 'lucide-react';

interface EstimateDisplayProps {
  estimate: {
    line_items: Array<{
      item_name: string;
      rationale: string;
      quantity: number;
      unit: string;
      rate_min: number;
      rate_max: number;
      line_total_min: number;
      line_total_max: number;
    }>;
    assumptions: string[];
    milestones: Array<{
      title: string;
      percentage: number;
      amount_min: number;
      amount_max: number;
    }>;
    total_min: number;
    total_max: number;
    duration_days: number | null;
  };
}

export function EstimateDisplay({ estimate }: EstimateDisplayProps) {
  return (
    <div className="space-y-6">
      {/* Indicative Disclaimer */}
      <div className="flex items-start gap-3 rounded-lg border border-border bg-muted/40 p-4 text-xs text-muted-foreground">
        <Info className="h-4 w-4 text-accent shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-semibold text-foreground">Indicative AI Estimate</p>
          <p className="leading-relaxed">
            This estimate is calculated using current standard regional construction rates. Final quotes from verified contractors may vary based on exact site conditions, structural requirements, and material specifications.
          </p>
        </div>
      </div>

      {/* Summary Card */}
      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Estimated Project Cost Range
              </p>
              <p className="text-2xl font-bold tracking-tight text-foreground tabular-nums mt-1">
                {formatINR(estimate.total_min)} – {formatINR(estimate.total_max)}
              </p>
            </div>
            {estimate.duration_days && (
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground bg-muted/60 px-3 py-1.5 rounded-md self-start sm:self-auto tabular-nums">
                <Clock className="h-3.5 w-3.5 text-accent" />
                <span>Estimated: ~{estimate.duration_days} days</span>
              </div>
            )}
          </div>
        </CardHeader>
      </Card>

      {/* Line Items Table */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold">Cost Breakdown</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Item & Rationale</TableHead>
                <TableHead>Qty</TableHead>
                <TableHead className="text-right">Rate</TableHead>
                <TableHead className="text-right">Total Range</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {estimate.line_items.map((item, i) => (
                <TableRow key={i}>
                  <TableCell className="max-w-[280px]">
                    <div className="font-medium text-foreground text-sm">{item.item_name}</div>
                    {item.rationale && (
                      <div className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
                        {item.rationale}
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground tabular-nums">
                    {item.quantity} {item.unit}
                  </TableCell>
                  <TableCell className="text-right text-xs tabular-nums text-muted-foreground">
                    {formatINR(item.rate_min)} – {formatINR(item.rate_max)}
                  </TableCell>
                  <TableCell className="text-right text-sm font-medium text-foreground tabular-nums">
                    {formatINR(item.line_total_min)} – {formatINR(item.line_total_max)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Payment Milestones Table */}
      {estimate.milestones && estimate.milestones.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">Suggested Milestone Breakdown</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Phase</TableHead>
                  <TableHead className="text-right">Weight</TableHead>
                  <TableHead className="text-right">Estimated Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {estimate.milestones.map((ms, i) => (
                  <TableRow key={i}>
                    <TableCell className="font-medium text-foreground text-sm">
                      {ms.title}
                    </TableCell>
                    <TableCell className="text-right text-xs tabular-nums text-muted-foreground">
                      {ms.percentage}%
                    </TableCell>
                    <TableCell className="text-right text-sm font-medium text-foreground tabular-nums">
                      {formatINR(ms.amount_min)} – {formatINR(ms.amount_max)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Assumptions */}
      {estimate.assumptions && estimate.assumptions.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">Scope & Material Assumptions</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-1.5 text-xs text-muted-foreground list-disc pl-4">
              {estimate.assumptions.map((a, i) => (
                <li key={i} className="leading-relaxed">{a}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
