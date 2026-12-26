"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from "recharts";
import { usePrefs } from "@/components/prefs/prefs-provider";


// Validated with the dataviz validator on both chart surfaces (dark #191B20, light #FFFFFF):
// both slots pass CVD separation and contrast, so the series colors are the same in both themes.
export const SERIES = { primary: "#B88A3A", secondary: "#5B8FD9" } as const;
const CHROME = {
  dark: { grid: "#24262C", axis: "#6B6E76", cursor: "#3a3d44", dotRing: "#191B20" },
  light: { grid: "#ECE9E3", axis: "#7E818A", cursor: "#CDC9C0", dotRing: "#FFFFFF" },
} as const;

export interface Point {
  label: string;
  [key: string]: string | number;
}

function ChartTooltip({ active, payload, label, format }: TooltipContentProps<number, string> & { format: (v: number) => string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-line bg-card px-3 py-2 text-[12px] shadow-[var(--shadow-pop)]">
      <p className="mb-1 text-faint">{label}</p>
      {payload.map((p) => (
        <p key={String(p.dataKey)} className="flex items-center gap-2 text-ink">
          <span className="size-2 rounded-sm" style={{ background: p.color }} aria-hidden />
          <span className="text-muted">{p.name}</span>
          <span className="tabular ms-auto ps-3 font-medium">{format(Number(p.value))}</span>
        </p>
      ))}
    </div>
  );
}

const axisProps = (fill: string) => ({ tick: { fill, fontSize: 11 }, tickLine: false, axisLine: false }) as const;

export function TrendLine({
  data,
  dataKey,
  name,
  format,
  height = 220,
}: {
  data: Point[];
  dataKey: string;
  name: string;
  format?: (v: number) => string;
  height?: number;
}) {
  const { f, t, theme } = usePrefs();
  const fmt = format ?? f.compact;
  const c = CHROME[theme];
  return (
    <div dir="ltr" style={{ height }} role="img" aria-label={t(name)}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -8 }}>
          <CartesianGrid stroke={c.grid} vertical={false} />
          <XAxis dataKey="label" {...axisProps(c.axis)} minTickGap={16} />
          <YAxis {...axisProps(c.axis)} tickFormatter={(v: number) => f.compact(v)} width={44} />
          <Tooltip
            cursor={{ stroke: c.cursor, strokeWidth: 1 }}
            content={(p) => <ChartTooltip {...(p as TooltipContentProps<number, string>)} format={fmt} />}
          />
          <Line
            type="monotone"
            dataKey={dataKey}
            name={t(name)}
            stroke={SERIES.primary}
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 4, stroke: c.dotRing, strokeWidth: 2 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function PairedBars({
  data,
  keys,
  format,
  height = 240,
}: {
  data: Point[];
  keys: [{ key: string; name: string }, { key: string; name: string }];
  format?: (v: number) => string;
  height?: number;
}) {
  const { f, t, theme } = usePrefs();
  const fmt = format ?? f.compact;
  const c = CHROME[theme];
  return (
    <div dir="ltr" style={{ height }} role="img" aria-label={`${t(keys[0].name)} / ${t(keys[1].name)}`}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -8 }} barGap={2} barCategoryGap="28%">
          <CartesianGrid stroke={c.grid} vertical={false} />
          <XAxis dataKey="label" {...axisProps(c.axis)} />
          <YAxis {...axisProps(c.axis)} tickFormatter={(v: number) => f.compact(v)} width={44} />
          <Tooltip
            cursor={{ fill: "rgba(255,255,255,0.03)" }}
            content={(p) => <ChartTooltip {...(p as TooltipContentProps<number, string>)} format={fmt} />}
          />
          <Legend
            verticalAlign="top"
            align="right"
            height={28}
            iconType="square"
            iconSize={8}
            formatter={(v: string) => <span className="text-[11.5px] text-muted">{v}</span>}
          />
          <Bar dataKey={keys[0].key} name={t(keys[0].name)} fill={SERIES.secondary} radius={[4, 4, 0, 0]} maxBarSize={22} />
          <Bar dataKey={keys[1].key} name={t(keys[1].name)} fill={SERIES.primary} radius={[4, 4, 0, 0]} maxBarSize={22} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Horizontal share bars in plain HTML (category breakdowns, top lists). */
export function ShareBars({
  rows,
  format,
  empty,
}: {
  rows: { label: string; value: number }[];
  format: (v: number) => string;
  empty?: string;
}) {
  const { t } = usePrefs();
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (rows.length === 0) return <p className="py-6 text-center text-[12.5px] text-faint">{t(empty ?? "Nothing recorded yet.")}</p>;
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.label} title={`${r.label}: ${format(r.value)}`}>
          <div className="mb-1 flex items-baseline justify-between gap-3 text-[12.5px]">
            <span className="truncate text-muted">{r.label}</span>
            <span className="tabular shrink-0 text-ink">{format(r.value)}</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-line-soft">
            <div className="h-full rounded-full" style={{ width: `${(r.value / max) * 100}%`, background: SERIES.primary }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
