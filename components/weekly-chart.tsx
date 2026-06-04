"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import type { WeeklyChartRow } from "@/lib/types";

const chartConfig = {
  numero_battaglie: { label: "Battles", color: "var(--chart-1)" },
  vittorie: { label: "Victories", color: "var(--chart-2)" },
} satisfies ChartConfig;

export default function WeeklyChart({ data }: { data: WeeklyChartRow[] }) {
  const height = Math.max(400, data.length * 42);
  return (
    <ChartContainer
      config={chartConfig}
      className="aspect-auto w-full"
      style={{ height }}
    >
      <BarChart
        accessibilityLayer
        data={data}
        layout="vertical"
        margin={{ left: 24, right: 16, top: 8, bottom: 8 }}
      >
        <CartesianGrid horizontal={false} />
        <XAxis type="number" allowDecimals={false} />
        <YAxis
          dataKey="guild"
          type="category"
          width={150}
          tickLine={false}
          axisLine={false}
        />
        <ChartTooltip content={<ChartTooltipContent />} />
        <ChartLegend content={<ChartLegendContent />} />
        <Bar
          dataKey="numero_battaglie"
          fill="var(--color-numero_battaglie)"
          radius={3}
        />
        <Bar dataKey="vittorie" fill="var(--color-vittorie)" radius={3} />
      </BarChart>
    </ChartContainer>
  );
}
