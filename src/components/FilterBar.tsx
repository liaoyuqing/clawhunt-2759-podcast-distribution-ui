import { Button, Checkbox } from 'tdesign-react';
import type { MatrixFilters } from '../lib/distribution';

interface FilterBarProps {
  filters: MatrixFilters;
  visibleCount: number;
  totalCount: number;
  onChange: (filters: MatrixFilters) => void;
}

export function FilterBar({ filters, visibleCount, totalCount, onChange }: FilterBarProps) {
  const dirty = filters.onlyPendingTakedown || filters.onlyStaleSubmitted;
  return (
    <section className="filter-bar" data-testid="filter-bar" aria-label="矩阵筛选">
      <div className="filter-bar__group">
        <span data-testid="filter-pending-wrap">
          <Checkbox
            checked={filters.onlyPendingTakedown}
            onChange={(checked) => onChange({ ...filters, onlyPendingTakedown: checked })}
          >
            只看待下架（pending_takedown）
          </Checkbox>
        </span>
        <span data-testid="filter-stale-wrap">
          <Checkbox
            checked={filters.onlyStaleSubmitted}
            onChange={(checked) => onChange({ ...filters, onlyStaleSubmitted: checked })}
          >
            只看已提交超过 7 天（submitted &gt; 7 天）
          </Checkbox>
        </span>
      </div>
      <div className="filter-bar__meta">
        <span className="filter-bar__count" data-testid="row-count">
          当前显示 {visibleCount} / {totalCount} 期
        </span>
        <Button
          variant="text"
          theme="primary"
          aria-disabled={!dirty}
          onClick={() => {
            if (!dirty) return;
            onChange({ onlyPendingTakedown: false, onlyStaleSubmitted: false });
          }}
        >
          重置筛选
        </Button>
      </div>
    </section>
  );
}
