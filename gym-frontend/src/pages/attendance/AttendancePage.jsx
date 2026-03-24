import { useState, useEffect } from 'react'
import api from '../../api/axios'
import { Badge, Card, LoadingState } from '../../components/ui'
import { LogOut, Clock, Activity } from 'lucide-react'

function AttendancePage() {
  const [todayList, setTodayList] = useState([])
  const [currentlyIn, setCurrentlyIn] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => { fetchTodayData() }, [])

  const fetchTodayData = async () => {
    try {
      setLoading(true)
      const [todayRes, currentRes] = await Promise.all([
        api.get('/attendance/today'),
        api.get('/attendance/current'),
      ])
      setTodayList(todayRes.data.data.attendances.all)
      setCurrentlyIn(currentRes.data.data.members)
    } catch {
      console.error('Failed to load attendance')
    } finally {
      setLoading(false)
    }
  }

  const handleCheckOut = async (attendanceId) => {
    try {
      await api.patch(`/attendance/${attendanceId}/check-out`)
      fetchTodayData()
    } catch (err) {
      alert(err.response?.data?.message || 'Check out failed')
    }
  }

  if (loading) return <LoadingState message="Loading attendance..." />

  return (
    <div className="space-y-5">
      <div className="mb-6">
        <h1 className="text-2xl font-black text-zinc-900 tracking-tight">Attendance</h1>
        <p className="text-sm font-medium text-zinc-500 mt-0.5">
          Track member check-ins and check-outs
        </p>
      </div>

      {/* Currently In Gym */}
      <Card className="p-5">
        <h2 className="text-sm font-bold text-zinc-800 mb-4 flex items-center gap-2">
          <Activity size={15} className="text-emerald-500" />
          Currently In Gym
          <Badge variant="success">{currentlyIn.length} inside</Badge>
        </h2>

        {currentlyIn.length === 0 ? (
          <p className="text-sm text-zinc-600 font-medium">Nobody currently in gym</p>
        ) : (
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {currentlyIn.map(record => (
              <div
                key={record._id}
                className="flex items-center justify-between p-3 bg-emerald-50 rounded-xl border border-emerald-200"
              >
                <div>
                  <p className="text-sm font-semibold text-zinc-900">
                    {record.memberId?.userId?.name}
                  </p>
                  <p className="text-xs text-zinc-600 flex items-center gap-1 mt-0.5">
                    <Clock size={10} /> {record.checkInTime}
                  </p>
                </div>
                <button
                  onClick={() => handleCheckOut(record._id)}
                  className="flex items-center gap-1.5 text-xs font-semibold text-red-600 hover:text-red-700 bg-white border border-red-200 px-3 py-1.5 rounded-full hover:bg-red-50 transition-all"
                >
                  <LogOut size={11} /> Check Out
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Today's full attendance table */}
      <Card className="overflow-hidden">
        <div className="px-6 py-4 border-b border-zinc-200 bg-zinc-50">
          <h2 className="text-sm font-bold text-zinc-800">
            Today's Attendance
            <span className="text-zinc-500 font-medium ml-2 text-xs">
              ({todayList.length} check-ins)
            </span>
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-200">
                {['Member', 'Check In', 'Check Out', 'Status'].map(h => (
                  <th
                    key={h}
                    className="text-left px-6 py-3.5 text-xs font-bold text-zinc-600 uppercase tracking-wider"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {todayList.length === 0 ? (
                <tr>
                  <td colSpan={4} className="text-center py-16 text-zinc-500 text-sm font-medium">
                    No attendance recorded today
                  </td>
                </tr>
              ) : (
                todayList.map(record => (
                  <tr key={record._id} className="hover:bg-zinc-50 transition-colors">
                    <td className="px-6 py-4 font-semibold text-zinc-900">
                      {record.memberId?.userId?.name}
                    </td>
                    <td className="px-6 py-4 text-zinc-700 font-medium">
                      {record.checkInTime}
                    </td>
                    <td className="px-6 py-4 text-zinc-700 font-medium">
                      {record.checkOutTime || '—'}
                    </td>
                    <td className="px-6 py-4">
                      <Badge variant={record.checkOutTime ? 'default' : 'success'}>
                        {record.checkOutTime ? 'Left' : 'Inside'}
                      </Badge>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}

export default AttendancePage