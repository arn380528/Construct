import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Trash2, Plus } from 'lucide-react';

export interface MilestoneItem {
  title: string;
  percentage: number;
}

interface MilestoneSplitEditorProps {
  value: MilestoneItem[];
  onChange: (value: MilestoneItem[]) => void;
  readOnly?: boolean;
}

export function MilestoneSplitEditor({ value, onChange, readOnly = false }: MilestoneSplitEditorProps) {
  const milestoneSum = value.reduce((acc, m) => acc + m.percentage, 0);
  const isValidMilestones = Math.abs(milestoneSum - 100) < 0.01;

  const handleChange = (index: number, field: 'title' | 'percentage', val: string | number) => {
    const updated = [...value];
    if (field === 'title') updated[index].title = val as string;
    if (field === 'percentage') updated[index].percentage = val as number;
    onChange(updated);
  };

  const handleRemove = (index: number) => {
    onChange(value.filter((_, i) => i !== index));
  };

  const handleAdd = () => {
    onChange([...value, { title: 'New Milestone', percentage: 0 }]);
  };

  return (
    <div className="border rounded-lg p-4 space-y-4 bg-background">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-sm">Payment Milestones</h3>
        <span
          className={`text-xs font-medium px-2 py-1 rounded-full ${
            isValidMilestones ? 'bg-green-100 text-green-700' : 'bg-destructive/10 text-destructive'
          }`}
        >
          Sum: {milestoneSum}%
        </span>
      </div>

      <div className="space-y-3">
        {value.map((m, i) => (
          <div key={i} className="flex items-center gap-2">
            <Input
              className="h-8 text-sm"
              value={m.title}
              onChange={(e) => handleChange(i, 'title', e.target.value)}
              placeholder="Phase name"
              disabled={readOnly}
            />
            <div className="relative shrink-0 w-24">
              <Input
                className="h-8 text-sm pr-6 tabular-nums"
                type="number"
                min={0}
                max={100}
                step={0.1}
                value={m.percentage}
                onChange={(e) => handleChange(i, 'percentage', parseFloat(e.target.value) || 0)}
                disabled={readOnly}
              />
              <span className="absolute right-2 top-1.5 text-xs text-muted-foreground">%</span>
            </div>
            {!readOnly && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-8 w-8 shrink-0 text-muted-foreground hover:text-destructive"
                onClick={() => handleRemove(i)}
              >
                <Trash2 className="h-3 w-3" />
              </Button>
            )}
          </div>
        ))}
        {!readOnly && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleAdd}
            className="w-full h-8 gap-1 border-dashed"
          >
            <Plus className="h-3 w-3" /> Add Phase
          </Button>
        )}
      </div>
    </div>
  );
}
