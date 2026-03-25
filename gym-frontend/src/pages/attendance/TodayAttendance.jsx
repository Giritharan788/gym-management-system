// gym-frontend/src/pages/attendance/TodayAttendance.jsx

import { useState, useEffect } from 'react'
import api from '../../api/axios'
import { Badge, Card, LoadingState } from '../../components/ui'
import { LogOut, Clock, Activity } from 'lucide-react'

// ─── CONCEPT: Single Responsibility ──────────────────────────────────────────
// This component owns exactly one concern: "what is happening at the gym TODAY"
// It fetches two things:
//   1. todayList  → everyone who checked in today (including those who left)
//   2. currentlyIn → only people still inside right now (no checkout time)
//
// Both are fetched in parallel using Promise.all (faster than fetching one
// after the other sequentially).
function TodayAttendance() {
  // ── State ──────────────────────────────────────────────────────────────────
  // todayList    → array of ALL attendance records for today
  // currentlyIn  → array of records where checkOutTime is null (still inside)
  // loading      → boolean to show spinner while data loads
  const [todayList, setTodayList]     = useState([])
  const [currentlyIn, setCurrentlyIn] = useState([])
  const [loading, setLoading]         = useState(true)

  // ── Fetch on mount ─────────────────────────────────────────────────────────
  // CONCEPT: useEffect with [] runs once when this component first renders.
  // We don't need to re-fetch unless the user manually refreshes — this is
  // today's data, it doesn't change unless someone checks in/out.
  useEffect(() => {
    fetchTodayData()
  }, [])

  // ── Data fetching ──────────────────────────────────────────────────────────
  // CONCEPT: Promise.all([...]) fires BOTH api calls at the same time.
  // Without it you'd wait for call 1 to finish before starting call 2.
  // With Promise.all both run simultaneously — faster page load.
  const fetchTodayData = async () => {
    try {
      setLoading(true)
      const [todayRes, currentRes] = await Promise.all([
        api.get('/attendance/today'),    // all check-ins today
        api.get('/attendance/current'),  // only people still inside
      ])
      setTodayList(todayRes.data.data.attendances.all)
      setCurrentlyIn(currentRes.data.data.members)
    } catch (err) {
      console.error('Failed to load today attendance', err)
    } finally {
      // CONCEPT: finally always runs — whether try succeeded or catch fired.
      // Perfect for turning off a loading spinner.
      setLoading(false)
    }
  }

  // ── Check out a member ─────────────────────────────────────────────────────
  // When admin clicks "Check Out" next to a member's name, we PATCH that
  // specific attendance record's checkOutTime, then re-fetch fresh data.
  const handleCheckOut = async (attendanceId) => {
    try {
      await api.patch(`/attendance/${attendanceId}/check-out`)
      fetchTodayData() // re-fetch so the UI reflects the checkout immediately
    } catch (err) {
      alert(err.response?.data?.message || 'Check out failed')
    }
  }

  // ── Loading guard ──────────────────────────────────────────────────────────
  // CONCEPT: Early return — if we're still loading, stop here and show spinner.
  // Nothing below this line renders until loading is false.
  if (loading) return <LoadingState message="Loading today's attendance..." />

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-5">

      {/* ── Card 1: Currently In Gym ────────────────────────────────────── */}
      {/* Shows only members who checked in but haven't checked out yet.    */}
      <Card className="p-5">
        <h2 className="text-sm font-bold text-zinc-800 mb-4 flex items-center gap-2">
          <Activity size={15} className="text-emerald-500" />
          Currently In Gym
          <Badge variant="success">{currentlyIn.length} inside</Badge>
        </h2>

        {currentlyIn.length === 0 ? (
          <p className="text-sm text-zinc-600 font-medium">
            Nobody currently in gym
          </p>
        ) : (
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {currentlyIn.map(record => (
              <div
                key={record._id}
                className="flex items-center justify-between p-3 bg-emerald-50 rounded-xl border border-emerald-200"
              >
                {/* Member name + check-in time */}
                <div>
                  <p className="text-sm font-semibold text-zinc-900">
                    {record.memberId?.userId?.name}
                  </p>
                  <p className="text-xs text-zinc-600 flex items-center gap-1 mt-0.5">
                    <Clock size={10} /> {record.checkInTime}
                  </p>
                </div>

                {/* Check out button — calls handleCheckOut with this record's _id */}
                <button
                  onClick={() => handleCheckOut(record._id)}
                  className="flex items-center gap-1.5 text-xs font-semibold text-red-600
                    hover:text-red-700 bg-white border border-red-200 px-3 py-1.5
                    rounded-full hover:bg-red-50 transition-all"
                >
                  <LogOut size={11} /> Check Out
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* ── Card 2: Full Today Table ────────────────────────────────────── */}
      {/* Shows ALL check-ins today — both people still inside and those    */}
      {/* who already left. The Status column tells them apart.             */}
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
                      {/* If no checkout time yet, show a dash */}
                      {record.checkOutTime || '—'}
                    </td>
                    <td className="px-6 py-4">
                      {/* Green badge = still inside, grey = left */}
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