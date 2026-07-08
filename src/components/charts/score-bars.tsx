"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export type ScoreDatum = { name: string; score: number };

/**
 * Single-measure score breakdown: one hue (categorical slot 1), thin bars
 * with rounded data-ends, hairline grid, direct value labels.
 */
export function ScoreBars({ data }: { data: ScoreDatum[] }) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 32, bottom: 4, left: 8 }} barCategoryGap="35%">
          <CartesianGrid horizontal={false} stroke="var(--hairline)" />
          <XAxis
            type="number"
            domain={[0, 100]}
            tick={{ fill: "var(--muted-ink)", fontSize: 11 }}
            axisLine={{ stroke: "var(--hairline)" }}
            tickLine={false}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={140}
            tick={{ fill: "var(--secondary-ink)", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            cursor={{ fill: "rgba(11,11,11,0.04)" }}
            contentStyle={{
              background: "var(--surface)",
              border: "1px solid var(--hairline)",
              borderRadius: 8,
              fontSize: 12,
            }}
            formatter={(value) => [`${value} / 100`, "Score"]}
          />
          <Bar dataKey="score" fill="var(--series-1)" radius={[0, 4, 4, 0]} maxBarSize={14}>
            <LabelList dataKey="score" position="right" style={{ fill: "var(--foreground)", fontSize: 11, fontWeight: 600 }} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
