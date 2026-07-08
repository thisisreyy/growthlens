"use client";

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { TimelineProjection } from "@/lib/audit/projection";
import { formatNumber } from "@/lib/utils";

/**
 * Follower growth projection. Current pace is a muted dashed reference;
 * the three scenarios take categorical slots 1 to 3. Legend is always shown
 * (4 series) and the tooltip carries exact values.
 */
export function ProjectionChart({ projection }: { projection: TimelineProjection }) {
  const horizon = Math.min(
    Math.max(projection.realistic.estimatedMonths ?? 12, projection.conservative.estimatedMonths ?? 12, 6),
    18,
  );

  const data = Array.from({ length: horizon + 1 }, (_, month) => {
    const at = (gain: number) => Math.min(projection.currentValue + gain * month, projection.targetValue * 1.05);
    return {
      month,
      current: at(projection.currentPace.monthlyGain),
      conservative: at(projection.conservative.monthlyGain),
      realistic: at(projection.realistic.monthlyGain),
      aggressive: at(projection.aggressive.monthlyGain),
      target: projection.targetValue,
    };
  });

  const series = [
    { key: "aggressive", name: "Aggressive", color: "var(--series-3)" },
    { key: "realistic", name: "Realistic", color: "var(--series-1)" },
    { key: "conservative", name: "Conservative", color: "var(--series-2)" },
  ];

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 16, bottom: 4, left: 8 }}>
          <CartesianGrid vertical={false} stroke="var(--hairline)" />
          <XAxis
            dataKey="month"
            tick={{ fill: "var(--muted-ink)", fontSize: 11 }}
            axisLine={{ stroke: "var(--hairline)" }}
            tickLine={false}
            label={{ value: "Months from now", position: "insideBottom", offset: -2, fill: "var(--muted-ink)", fontSize: 11 }}
          />
          <YAxis
            tick={{ fill: "var(--muted-ink)", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v: number) => formatNumber(v)}
            width={52}
          />
          <Tooltip
            contentStyle={{
              background: "var(--surface)",
              border: "1px solid var(--hairline)",
              borderRadius: 8,
              fontSize: 12,
            }}
            formatter={(value, name) => [formatNumber(Number(value)), String(name)]}
            labelFormatter={(month) => `Month ${month}`}
          />
          <Legend wrapperStyle={{ fontSize: 12 }} iconType="plainline" />
          <Line
            type="monotone"
            dataKey="target"
            name="Target"
            stroke="var(--muted-ink)"
            strokeWidth={1}
            strokeDasharray="2 4"
            dot={false}
            activeDot={false}
          />
          <Line
            type="monotone"
            dataKey="current"
            name="Current pace"
            stroke="var(--muted-ink)"
            strokeWidth={2}
            strokeDasharray="6 4"
            dot={false}
          />
          {series.map((s) => (
            <Line
              key={s.key}
              type="monotone"
              dataKey={s.key}
              name={s.name}
              stroke={s.color}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4, stroke: "var(--surface)", strokeWidth: 2 }}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
