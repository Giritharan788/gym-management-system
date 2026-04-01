import { useMemo } from 'react'
import {
  AreaChart, Area, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer,
  CartesianGrid, Legend
} from 'recharts'
import { Card } from '../../components/ui'

const COLORS = {
  weight: '#6366f1',
  chest: '#f43f5e',
  waist: '#f59e0b',
  hips: '#10b981',
  biceps: '#3b82f6',
  thighs: '#8b5cf6',
  calves: '#ec4899'
}

function ProgressCharts({ logs }) {
  // Sort by date ASC, then by createdAt ASC as tiebreaker for same-day entries.
  // This guarantees identical ordering regardless of which API endpoint fetched the data.
  const sortedLogs = useMemo(() => {
    return [...logs].sort((a, b) => {
      const dateDiff = new Date(a.date).getTime() - new Date(b.date).getTime()
      if (dateDiff !== 0) return dateDiff
      // Same date — break tie using createdAt timestamp
      return new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime()
    })
  }, [logs])

  // Weight chart data — use index suffix to avoid duplicate X-axis labels
  const weightData = useMemo(() => {
    const dateCounts = {}
    return sortedLogs.map(log => {
      const dateStr = new Date(log.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })
      dateCounts[dateStr] = (dateCounts[dateStr] || 0) + 1
      const label = dateCounts[dateStr] > 1 ? `${dateStr} (${dateCounts[dateStr]})` : dateStr
      return { date: label, weight: log.weight }
    })
  }, [sortedLogs])

  // Measurement chart data
  const measurementData = useMemo(() => {
    const fields = ['chest', 'waist', 'hips', 'biceps', 'thighs', 'calves']
    const dateCounts = {}
    return sortedLogs
      .filter(log => log.measurements && fields.some(f => log.measurements[f]))
      .map(log => {
        const dateStr = new Date(log.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })
        dateCounts[dateStr] = (dateCounts[dateStr] || 0) + 1
        const label = dateCounts[dateStr] > 1 ? `${dateStr} (${dateCounts[dateStr]})` : dateStr
        return {
          date: label,
          ...Object.fromEntries(fields.map(f => [f, log.measurements?.[f] || null]))
        }
      })
  }, [sortedLogs])

  // Which measurement fields actually have data
  const activeMeasurements = useMemo(() => {
    const fields = ['chest', 'waist', 'hips', 'biceps', 'thighs', 'calves']
    return fields.filter(f => measurementData.some(d => d[f]))
  }, [measurementData])

  if (logs.length < 2) {
    return (
      <div className="text-center py-20">
        <p className="text-zinc-500 font-medium">Need at least 2 progress logs to show charts.</p>
        <p className="text-zinc-400 text-sm mt-1">Keep logging your progress!</p>
      </div>
    )
  }

  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload) return null
    return (
      <div style={{
        background: '#fff',
        border: '1px solid #e4e4e7',
        borderRadius: '10px',
        boxShadow: '0 4px 14px rgba(0,0,0,0.08)',
        padding: '10px 14px'
      }}>
        <p style={{ fontSize: 11, fontWeight: 700, color: '#71717a', marginBottom: 4 }}>{label}</p>
        {payload.map((entry, i) => (
          <p key={i} style={{ fontSize: 13, fontWeight: 600, color: entry.color, margin: 0 }}>
            {entry.name}: {entry.value} {entry.name === 'weight' ? 'kg' : 'cm'}
          </p>
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Weight Trend */}
      <Card className="p-6">
        <h3 className="text-sm font-bold text-zinc-800 uppercase tracking-wider mb-2">Weight Trend</h3>
        <p className="text-xs text-zinc-400 mb-6">Weight (kg)</p>
        <ResponsiveContainer width="100%" height={320}>
          <AreaChart data={weightData} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
            <defs>
              <linearGradient id="weightGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={COLORS.weight} stopOpacity={0.15} />
                <stop offset="95%" stopColor={COLORS.weight} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="#f4f4f5" strokeDasharray="3 3" />
            <XAxis
              dataKey="date"
              axisLine={{ stroke: '#d4d4d8' }}
              tickLine={false}
              tick={{ fontSize: 11, fill: '#71717a' }}
              padding={{ left: 20, right: 20 }}
            />
            <YAxis
              axisLine={{ stroke: '#d4d4d8' }}
              tickLine={false}
              tick={{ fontSize: 11, fill: '#71717a' }}
              domain={['dataMin - 2', 'dataMax + 2']}
              unit=" kg"
              width={60}
            />
            <Tooltip content={<CustomTooltip />} />
            <Area
              type="linear"
              dataKey="weight"
              stroke={COLORS.weight}
              strokeWidth={2.5}
              fill="url(#weightGradient)"
              dot={{ fill: '#fff', stroke: COLORS.weight, strokeWidth: 2, r: 5 }}
              activeDot={{ r: 7, stroke: COLORS.weight, strokeWidth: 2, fill: '#fff' }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </Card>

      {/* Measurements Trend */}
      {measurementData.length >= 2 && activeMeasurements.length > 0 && (
        <Card className="p-6">
          <h3 className="text-sm font-bold text-zinc-800 uppercase tracking-wider mb-2">Body Measurements Trend</h3>
          <p className="text-xs text-zinc-400 mb-6">Measurements (cm)</p>
          <ResponsiveContainer width="100%" height={350}>
            <LineChart data={measurementData} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid stroke="#f4f4f5" strokeDasharray="3 3" />
              <XAxis
                dataKey="date"
                axisLine={{ stroke: '#d4d4d8' }}
                tickLine={false}
                tick={{ fontSize: 11, fill: '#71717a' }}
                padding={{ left: 20, right: 20 }}
              />
              <YAxis
                axisLine={{ stroke: '#d4d4d8' }}
                tickLine={false}
                tick={{ fontSize: 11, fill: '#71717a' }}
                unit=" cm"
                width={60}
              />
              <Tooltip content={<CustomTooltip />} />
              <Legend
                wrapperStyle={{ fontSize: 12, fontWeight: 600, paddingTop: 16 }}
                iconType="circle"
                iconSize={8}
              />
              {activeMeasurements.map(field => (
                <Line
                  key={field}
                  type="linear"
                  dataKey={field}
                  name={field}
                  stroke={COLORS[field]}
                  strokeWidth={2}
                  dot={{ fill: '#fff', stroke: COLORS[field], strokeWidth: 2, r: 4 }}
                  activeDot={{ r: 6 }}
                  connectNulls
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </Card>
      )}
    </div>
  )
}

export default ProgressCharts
