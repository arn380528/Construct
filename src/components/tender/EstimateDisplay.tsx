import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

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
  const formatAmt = (amt: number) => `₹${Math.round(amt).toLocaleString()}`;

  return (
    <div className="space-y-6">
      {/* Disclaimer */}
      <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 rounded-lg p-4 text-sm text-amber-800 dark:text-amber-200">
        <strong>Indicative AI Estimate</strong>
        <p className="mt-1 opacity-90">
          This estimate is based on typical market rates and your provided details. Final quotes from contractors may vary based on exact site conditions and material choices.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm flex justify-between">
            <span>Estimated Cost Range</span>
            <span>{formatAmt(estimate.total_min)} – {formatAmt(estimate.total_max)}</span>
          </CardTitle>
          {estimate.duration_days && (
            <p className="text-sm text-muted-foreground mt-1">
              Estimated duration: ~{estimate.duration_days} days
            </p>
          )}
        </CardHeader>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Cost Breakdown</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead>Item</TableHead>
                <TableHead>Qty</TableHead>
                <TableHead>Rate (₹)</TableHead>
                <TableHead className="text-right">Total (₹)</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {estimate.line_items.map((item, i) => (
                <TableRow key={i}>
                  <TableCell>
                    <div className="font-medium text-sm">{item.item_name}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">{item.rationale}</div>
                  </TableCell>
                  <TableCell className="text-sm">
                    {item.quantity} {item.unit}
                  </TableCell>
                  <TableCell className="text-sm tabular-nums">
                    {item.rate_min.toLocaleString()} - {item.rate_max.toLocaleString()}
                  </TableCell>
                  <TableCell className="text-right text-sm tabular-nums">
                    {Math.round(item.line_total_min).toLocaleString()} - {Math.round(item.line_total_max).toLocaleString()}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Payment Milestones</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead>Phase</TableHead>
                <TableHead className="text-right">%</TableHead>
                <TableHead className="text-right">Amount (₹)</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {estimate.milestones.map((ms, i) => (
                <TableRow key={i}>
                  <TableCell className="font-medium text-sm">{ms.title}</TableCell>
                  <TableCell className="text-right text-sm">{ms.percentage}%</TableCell>
                  <TableCell className="text-right text-sm tabular-nums">
                    {Math.round(ms.amount_min).toLocaleString()} - {Math.round(ms.amount_max).toLocaleString()}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {estimate.assumptions.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Assumptions</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="list-disc pl-5 space-y-1 text-sm text-muted-foreground">
              {estimate.assumptions.map((a, i) => (
                <li key={i}>{a}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
