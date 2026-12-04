import React from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useDompet } from '../../context/DompetContext';
import { formatCurrency } from '../../utils/formatters';

export interface FinancialChartPoint {
  label: string;
  income: number;
  expense: number;
}

interface FinancialChartProps {
  data: FinancialChartPoint[];
  height?: number;
}

export const FinancialChart: React.FC<FinancialChartProps> = ({ data, height = 240 }) => {
  const { db, resolvedTheme } = useDompet();
  const primaryStroke = resolvedTheme === 'dark' ? '#FAFAFA' : '#09090B';
  const secondaryStroke = resolvedTheme === 'dark' ? '#71717A' : '#A1A1AA';

  if (data.length === 0) {
    return (
      <div
        className="flex items-center justify-center text-xs text-[var(--text-secondary)]"
        style={{ height }}
      >
        Belum ada data transaksi pada rentang ini.
      </div>
    );
  }

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <defs>
            <linearGradient id="dompetIncomeGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={primaryStroke} stopOpacity={0.18} />
              <stop offset="95%" stopColor={primaryStroke} stopOpacity={0} />
            </linearGradient>
            <linearGradient id="dompetExpenseGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={secondaryStroke} stopOpacity={0.16} />
              <stop offset="95%" stopColor={secondaryStroke} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid
            strokeDasharray="3 3"
            vertical={false}
            stroke="var(--glass-border-subtle)"
          />
          <XAxis
            dataKey="label"
            axisLine={false}
            tickLine={false}
            tick={{ fill: 'var(--text-secondary)', fontSize: 11 }}
            dy={6}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fill: 'var(--text-secondary)', fontSize: 11 }}
            tickFormatter={(val: number) =>
              formatCurrency(val, { compact: true, hide: db.profile.hideBalance })
            }
          />
          <Tooltip
            contentStyle={{
              backgroundColor: 'var(--bg-secondary)',
              border: '1px solid var(--glass-border)',
              borderRadius: '14px',
              fontSize: '12px',
              color: 'var(--text-primary)',
              boxShadow: '0 8px 24px rgba(0,0,0,0.18)',
            }}
            formatter={(value, name) => [
              formatCurrency(Number(value ?? 0), {
                currency: db.profile.currency,
                numberFormat: db.profile.numberFormat,
                hide: db.profile.hideBalance,
              }),
              name === 'income' ? 'Pemasukan' : 'Pengeluaran',
            ]}
          />
          <Area
            type="monotone"
            dataKey="income"
            stroke={primaryStroke}
            strokeWidth={2}
            fill="url(#dompetIncomeGrad)"
          />
          <Area
            type="monotone"
            dataKey="expense"
            stroke={secondaryStroke}
            strokeWidth={1.75}
            strokeDasharray="4 4"
            fill="url(#dompetExpenseGrad)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};
