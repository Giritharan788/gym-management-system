// gym-frontend/src/pages/attendance/TodayAttendance.jsx

import { useState, useEffect } from 'react'
import { useAuth } from '../../context/AuthContext'
import api from '../../api/axios'
import { Badge, Card, LoadingState } from '../../components/ui'
import { LogOut, Activity } from 'lucide-react'

function TodayAttendance() {
  const { user } = useAuth()
  const isAdmin = user?.role === 'admin'

  const [todayList, setTodayList]     = useState([])
  const [currentlyIn, setCurrentlyIn] = useState([])
  const [loading, setLoading]         = useState(true)

  useEffect(() => {
    fetchTodayData()
  }, [])

  const fetchTodayData = async () => {
    try {
      setLoading(true)

      if (isAdmin) {
        const [todayRes, currentRes] = await Promise.all([
          api.get('/attendance/today'),
          api.get('/attendance/current'),
        ])
        setTodayList(todayRes.data.data.attendances.all)
        setCurrentlyIn(currentRes.data.data.members)
      } else {
        const todayRes = await api.get('/attendance/today')
        setTodayList(todayRes.data.data.attendances.all)
        setCurrentlyIn([])
      }
    } catch (err) {
      console.error('Failed to load today attendance', err)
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

  if (loading) return <LoadingState message="Loading today's attendance..." />

  return (
    <div className="space-y-5">

      {/* Currently In Gym (ADMIN ONLY) */}
      {isAdmin && (
        <Card className="p-5">
          <h2 className="text-sm font-bold text-[#6B7280] mb-4 flex items-center gap-2">
            <Activity size={15} className="text-[#16A34A]" />
            Currently In Gym
            <Badge variant="success">{currentlyIn.length} inside</Badge>
          </h2>

          {currentlyIn.length === 0 ? (
            <p className="text-sm text-[#6B7280] font-medium">
              Nobody currently in gym
            </p>
          ) : (
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {currentlyIn.map(record => (
                <div
                  key={record._id}
                  className="flex items-center justify-between p-3 bg-[#F8F9FA] rounded-xl border border-[#E5E7EB]"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#000000]">
                      {record.memberId?.userId?.name}
                    </p>
                    <p className="text-xs text-[#6B7280] font-medium mt-0.5">
                      {record.checkInTime}
                    </p>
                  </div>

                  <button
                    onClick={() => handleCheckOut(record._id)}
                    className="flex items-center gap-1.5 text-xs font-semibold text-[#DC2626]
                      hover:text-white bg-white border border-[#FECACA] px-3 py-1.5
                      rounded-full hover:bg-[#DC2626] hover:border-[#DC2626] transition-all"
                  >
                    <LogOut size={11} /> Check Out
                  </button>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Full Today Table */}
      <Card className="overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E5E7EB] bg-[#F8F9FA]">
          <h2 className="text-sm font-bold text-[#6B7280]">
            {isAdmin ? "Today's Attendance" : "My Members — Today's Attendance"}
            <span className="text-[#6B7280] font-medium ml-2 text-xs">
              ({todayList.length} check-ins)
            </span>
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#E5E7EB]">
                {['Member', 'Check In', 'Check Out', 'Status'].map(h => (
                  <th
                    key={h}
                    className="text-left px-6 py-3.5 text-xs font-bold text-[#6B7280] uppercase tracking-wider"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-[#F1F3F5]">
              {todayList.length === 0 ? (
                <tr>
                  <td colSpan={4} className="text-center py-16 text-[#6B7280] text-sm font-medium">
                    {isAdmin
                      ? 'No attendance recorded today'
                      : 'None of your members checked in today'}
                  </td>
                </tr>
              ) : (
                todayList.map(record => (
                  <tr key={record._id} className="hover:bg-[#F8F9FA] transition-colors">
                    <td className="px-6 py-4 font-semibold text-[#000000]">
                      {record.memberId?.userId?.name}
                    </td>
                    <td className="px-6 py-4 text-[#6B7280] font-medium">
                      {record.checkInTime}
                    </td>
                    <td className="px-6 py-4 text-[#6B7280] font-medium">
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

export default TodayAttendance