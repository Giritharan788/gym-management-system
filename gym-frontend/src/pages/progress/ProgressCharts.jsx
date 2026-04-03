import { useMemo } from 'react'
import {
  AreaChart, Area, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer,
  CartesianGrid, Legend
} from 'recharts'
import { Card } from '../../components/ui'

const COLORS = {
  weight: '#2563EB',
  chest: '#DC2626',
  waist: '#D97706',
  hips: '#16A34A',
  biceps: '#7C3AED',
  thighs: '#2563EB',
  calves: '#0891B2',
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
        <p className="text-[#6B7280] font-medium">Need at least 2 progress logs to show charts.</p>
        <p className="text-[#6B7280] text-sm mt-1">Keep logging your progress!</p>
      </div>
    )
  }

  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload) return null
    return (
      <div style={{
        background: '#FFFFFF',
        border: '1px solid #E5E7EB',
        borderRadius: '10px',
        boxShadow: '0 4px 14px rgba(0,0,0,0.08)',
        padding: '10px 14px'
      }}>
        <p style={{ fontSize: 11, fontWeight: 700, color: '#9CA3AF', marginBottom: 4, textTransform: 'uppercase' }}>{label}</p>
        {payload.map((entry, i) => (
          <p key={i} style={{ fontSize: 13, fontWeight: 700, color: entry.color, margin: 0, textTransform: 'capitalize' }}>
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
        <h3 className="text-sm font-bold text-[#000000] uppercase tracking-wider mb-2">Weight Trend</h3>
        <p className="text-xs text-[#6B7280] mb-6 font-medium">Weight (kg)</p>
        <ResponsiveContainer width="100%" height={320}>
          <AreaChart data={weightData} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
            <defs>
              <linearGradient id="weightGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={COLORS.weight} stopOpacity={0.15} />
                <stop offset="95%" stopColor={COLORS.weight} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="#F1F3F5" strokeDasharray="3 3" />
            <XAxis
              dataKey="date"
              axisLine={{ stroke: '#E5E7EB' }}
              tickLine={false}
              tick={{ fontSize: 11, fill: '#9CA3AF', fontWeight: 500 }}
              padding={{ left: 20, right: 20 }}
            />
            <YAxis
              axisLine={{ stroke: '#E5E7EB' }}
              tickLine={false}
              tick={{ fontSize: 11, fill: '#9CA3AF', fontWeight: 500 }}
              domain={['dataMin - 2', 'dataMax + 2']}
              unit=" kg"
              width={60}
            />
            <Tooltip content={<CustomTooltip />} />
            <Area
              type="linear"
              dataKey="weight"
              stroke={COLORS.weight}
              strokeWidth={3}
              fill="url(#weightGradient)"
              dot={{ fill: '#FFFFFF', stroke: COLORS.weight, strokeWidth: 2, r: 4 }}
              activeDot={{ r: 6, stroke: COLORS.weight, strokeWidth: 2, fill: '#FFFFFF' }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </Card>

      {/* Measurements Trend */}
      {measurementData.length >= 2 && activeMeasurements.length > 0 && (
        <Card className="p-6">
          <h3 className="text-sm font-bold text-[#000000] uppercase tracking-wider mb-2">Body Measurements Trend</h3>
          <p className="text-xs text-[#6B7280] mb-6 font-medium">Measurements (cm)</p>
          <ResponsiveContainer width="100%" height={350}>
            <LineChart data={measurementData} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid stroke="#F1F3F5" strokeDasharray="3 3" />
              <XAxis
                dataKey="date"
                axisLine={{ stroke: '#E5E7EB' }}
                tickLine={false}
                tick={{ fontSize: 11, fill: '#9CA3AF', fontWeight: 500 }}
                padding={{ left: 20, right: 20 }}
              />
              <YAxis
                axisLine={{ stroke: '#E5E7EB' }}
                tickLine={false}
                tick={{ fontSize: 11, fill: '#9CA3AF', fontWeight: 500 }}
                unit=" cm"
                width={60}
              />
              <Tooltip content={<CustomTooltip />} />
              <Legend
                wrapperStyle={{ fontSize: 12, fontWeight: 600, paddingTop: 16, color: '#6B7280' }}
                iconType="circle"
                iconSize={8}
              />
              {activeMeasurements.map(field => (
                <Line
                  key={field}
                  type="monotone"
                  dataKey={field}
                  name={field}
                  stroke={COLORS[field]}
                  strokeWidth={2.5}
                  dot={{ fill: '#FFFFFF', stroke: COLORS[field], strokeWidth: 2, r: 4 }}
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
