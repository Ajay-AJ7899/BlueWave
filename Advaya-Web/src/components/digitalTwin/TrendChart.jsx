import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { chartLabels } from '../../pages/digitalTwinData';

function TrendChart({ title, data, color, yLabel, formatter = (value) => value }) {
  const chartData = data.map((value, index) => ({
    label: chartLabels[index] || `T${index + 1}`,
    value,
  }));

  return (
    <div className="rounded-[1.6rem] border border-white/60 bg-white/50 p-5 shadow-[0_14px_32px_rgba(127,155,197,0.08)]">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-slate-950">{title}</p>
          <p className="text-xs text-slate-500">{yLabel}</p>
        </div>
        <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
      </div>

      <div className="h-32 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 6, right: 6, left: -18, bottom: 0 }}>
            <defs>
              <linearGradient id={`trend-fill-${title.replace(/\s+/g, '-').toLowerCase()}`} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity={0.34} />
                <stop offset="100%" stopColor={color} stopOpacity={0.03} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="rgba(148,163,184,0.14)" vertical={false} />
            <XAxis
              dataKey="label"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 10, fill: '#64748b' }}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 10, fill: '#64748b' }}
              width={34}
              tickFormatter={(value) => formatter(value)}
            />
            <Tooltip
              cursor={{ stroke: color, strokeOpacity: 0.28, strokeDasharray: '4 4' }}
              contentStyle={{
                borderRadius: '16px',
                border: '1px solid rgba(255,255,255,0.8)',
                background: 'rgba(255,255,255,0.92)',
                boxShadow: '0 16px 38px rgba(127,155,197,0.14)',
                color: '#0f172a',
              }}
              labelStyle={{ color: '#475569', fontSize: 12 }}
              formatter={(value) => [formatter(value), yLabel]}
            />
            <Area
              type="monotone"
              dataKey="value"
              stroke={color}
              strokeWidth={3}
              fill={`url(#trend-fill-${title.replace(/\s+/g, '-').toLowerCase()})`}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export default TrendChart;
