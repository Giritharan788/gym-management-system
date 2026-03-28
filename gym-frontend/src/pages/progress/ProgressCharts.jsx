import { useMemo } from 'react'
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer,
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
  // Reverse so oldest is first (left of chart)
  const sortedLogs = useMemo(() => [...logs].reverse(), [logs])

  // Weight chart data
  const weightData = useMemo(() =>
    sortedLogs.map(log => ({
      date: new Date(log.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }),
      weight: log.weight
    }))
  , [sortedLogs])

  // Measurement chart data — only include logs that have measurements
  const measurementData = useMemo(() => {
    const fields = ['chest', 'waist', 'hips', 'biceps', 'thighs', 'calves']
    return sortedLogs
      .filter(log => log.measurements && fields.some(f => log.measurements[f]))
      .map(log => ({
        date: new Date(log.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }),
        ...Object.fromEntries(fields.map(f => [f, log.measurements?.[f] || null]))
      }))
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
      <div className="bg-white border border-zinc-200 rounded-xl shadow-lg px-4 py-3">
        <p className="text-xs font-bold text-zinc-500 mb-1.5">{label}</p>
        {payload.map((entry, i) => (
          <p key={i} className="text-sm font-semibold" style={{ color: entry.color }}>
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
        <h3 className="text-sm font-bold text-zinc-800 uppercase tracking-wider mb-6">Weight Trend</h3>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={weightData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#71717a' }} />
            <YAxis
              tick={{ fontSize: 11, fill: '#71717a' }}
              domain={['dataMin - 2', 'dataMax + 2']}
              unit=" kg"
            />
            <Tooltip content={<CustomTooltip />} />
            <Line
              type="monotone"
              dataKey="weight"
              stroke={COLORS.weight}
              strokeWidth={2.5}
              dot={{ fill: COLORS.weight, r: 4 }}
              activeDot={{ r: 6 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </Card>

      {/* Measurements Trend */}
      {measurementData.length >= 2 && activeMeasurements.length > 0 && (
        <Card className="p-6">
          <h3 className="text-sm font-bold text-zinc-800 uppercase tracking-wider mb-6">Body Measurements Trend</h3>
          <ResponsiveContainer width="100%" height={350}>
            <LineChart data={measurementData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#71717a' }} />
              <YAxis tick={{ fontSize: 11, fill: '#71717a' }} unit=" cm" />
              <Tooltip content={<CustomTooltip />} />
              <Legend
                wrapperStyle={{ fontSize: 12, fontWeight: 600 }}
                iconType="circle"
              />
              {activeMeasurements.map(field => (
                <Line
                  key={field}
                  type="monotone"
                  dataKey={field}
                  name={field}
                  stroke={COLORS[field]}
                  strokeWidth={2}
                  dot={{ fill: COLORS[field], r: 3 }}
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
