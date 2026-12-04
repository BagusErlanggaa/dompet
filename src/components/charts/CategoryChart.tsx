import React from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { useDompet } from '../../context/DompetContext';
import type { CategoryBreakdownItem } from '../../services/financeCalculations';
import { formatCurrency } from '../../utils/formatters';

interface CategoryChartProps {
  data: CategoryBreakdownItem[];
}

export const CategoryChart: React.FC<CategoryChartProps> = ({ data }) => {
  const { db, resolvedTheme } = useDompet();
  const monoShades =
    resolvedTheme === 'dark'
      ? ['#FAFAFA', '#D4D4D8', '#A1A1AA', '#71717A', '#52525B', '#3F3F46']
      : ['#09090B', '#3F3F46', '#71717A', '#A1A1AA', '#D4D4D8', '#E4E4E7'];

  if (data.length === 0) {
    return (
      <div className="h-48 flex items-center justify-center text-xs text-[var(--text-secondary)]">
        Belum ada pengeluaran untuk ditampilkan.
      </div>
    );
  }

  return (
    <div className="flex flex-col sm:flex-row items-center gap-4">
      <div className="w-40 h-40 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="amount"
              nameKey="name"
              innerRadius={46}
              outerRadius={68}
              paddingAngle={3}
              stroke="none"
            >
              {data.map((entry, idx) => (
                <Cell key={entry.categoryId} fill={monoShades[idx % monoShades.length]} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                backgroundColor: 'var(--bg-secondary)',
                border: '1px solid var(--glass-border)',
                borderRadius: '12px',
                fontSize: '12px',
                color: 'var(--text-primary)',
              }}
              formatter={(value) =>
                formatCurrency(Number(value ?? 0), {
                  currency: db.profile.currency,
                  numberFormat: db.profile.numberFormat,
                  hide: db.profile.hideBalance,
                })
              }
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <div className="flex-1 w-full space-y-2">
        {data.slice(0, 5).map((item, idx) => (
          <div key={item.categoryId} className="flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: monoShades[idx % monoShades.length] }}
              />
              <span className="text-[var(--text-primary)] truncate">{item.name}</span>
            </div>
            <div className="flex items-center gap-2 shrink-0 tabular-nums">
              <span className="text-[var(--text-secondary)]">{item.percentage}%</span>
              <span className="font-medium text-[var(--text-primary)]">
                {formatCurrency(item.amount, {
                  currency: db.profile.currency,
                  numberFormat: db.profile.numberFormat,
                  hide: db.profile.hideBalance,
                })}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
