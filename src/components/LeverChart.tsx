'use client';

import { Bar, BarChart, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { usd } from '@/lib/format';
import type { LeverSavings } from '@/lib/engine/types';

import { LEVER_NAMES } from './leverNames';

export function LeverChart({ savings }: { savings: LeverSavings }) {
  const data = (Object.keys(LEVER_NAMES) as (keyof LeverSavings)[]).map((key) => ({
    name: LEVER_NAMES[key],
    value: Math.max(0, savings[key]),
  }));
  const summary = data.map((d) => `${d.name} ${usd(d.value)}`).join(', ');

  return (
    <div role="img" aria-label={`Monthly savings by lever: ${summary}`} className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 320, height: 224 }}>
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 64, bottom: 4, left: 4 }}>
          <XAxis type="number" hide domain={[0, 'dataMax']} />
          <YAxis
            type="category"
            dataKey="name"
            width={128}
            tickLine={false}
            axisLine={false}
            tick={{ fill: 'var(--foreground)', fontSize: 13 }}
          />
          <Tooltip
            cursor={false}
            formatter={(v) => [usd(Number(v)), 'Saved per month']}
            contentStyle={{
              background: 'var(--background)',
              border: '1px solid var(--border)',
              color: 'var(--foreground)',
            }}
            itemStyle={{ color: 'var(--foreground)' }}
            labelStyle={{ color: 'var(--foreground)' }}
          />
          <Bar dataKey="value" fill="var(--series-1)" barSize={20} radius={[0, 4, 4, 0]} isAnimationActive={false}>
            <LabelList
              dataKey="value"
              position="right"
              formatter={(v) => usd(Number(v))}
              fill="var(--foreground)"
              fontSize={13}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
