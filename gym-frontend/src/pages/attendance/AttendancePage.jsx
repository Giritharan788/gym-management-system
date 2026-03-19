import { useState, useEffect } from 'react'
import api from '../../api/axios'
import { Badge, Card, LoadingState } from '../../components/ui'
import { Search, LogIn, LogOut, Clock, Activity } from 'lucide-react'

function AttendancePage() {
  const [todayList, setTodayList] = useState([])
  const [currentlyIn, setCurrentlyIn] = useState([])
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchLoading, setSearchLoading] = useState(false)
  const [checkInLoading, setCheckInLoading] = useState(null)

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
    } catch { console.error('Failed to load attendance') }
    finally { setLoading(false) }
  }

  const handleSearch = async (e) => {
    const query = e.target.value
    setSearchQuery(query)
    if (query.length < 2) { setSearchResults([]); return }
    try {
      setSearchLoading(true)
      const res = await api.get(`/attendance/search-member?query=${query}`)
      setSearchResults(res.data.data.results)
    } catch { console.error('Search failed') }
    finally { setSearchLoading(false) }
  }

  const handleCheckIn = async (memberId) => {
    try {
      setCheckInLoading(memberId)
      await api.post('/attendance/check-in', { memberId })
      setSearchQuery('')
      setSearchResults([])
      fetchTodayData()
    } catch (err) {
      alert(err.response?.data?.message || 'Check in failed')
    } finally { setCheckInLoading(null) }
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
        <p className="text-sm font-medium text-zinc-500 mt-0.5">Track member check-ins and check-outs</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

        {/* Check In */}
        <Card className="p-5">
          <h2 className="text-sm font-bold text-zinc-800 mb-4 flex items-center gap-2">
            <LogIn size={15} className="text-indigo-500" /> Check In Member
          </h2>
          <div className="relative">
            <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              placeholder="Search member by name or email..."
              value={searchQuery}
              onChange={handleSearch}
              className="w-full bg-zinc-50 border border-zinc-300 rounded-xl pl-9 pr-4 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-500 focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 transition-all"
            />
            {searchLoading && <p className="text-xs text-zinc-500 font-medium mt-2 px-1">Searching...</p>}
            {searchResults.length > 0 && (
              <div className="absolute top-full left-0 right-0 bg-white border border-zinc-200 rounded-xl shadow-lg z-10 mt-1.5 overflow-hidden">
                {searchResults.map(member => (
                  <div key={member.memberId} className="flex items-center justify-between px-4 py-3 hover:bg-zinc-50 border-b border-zinc-100 last:border-0 transition-colors">
                    <div>
                      <p className="text-sm font-semibold text-zinc-900">{member.name}</p>
                      <p className="text-xs text-zinc-600 mb-1">{member.email}</p>
                      <Badge variant={member.membershipStatus === 'active' ? 'success' : 'danger'}>
                        {member.membershipStatus}
                      </Badge>
                    </div>
                    <button
                      onClick={() => handleCheckIn(member.memberId)}
                      disabled={!member.canCheckIn || checkInLoading === member.memberId}
                      className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-4 py-1.5 rounded-full transition-all active:scale-[0.97] disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {checkInLoading === member.memberId ? 'Checking in...' : 'Check In'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>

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
                <div key={record._id} className="flex items-center justify-between p-3 bg-emerald-50 rounded-xl border border-emerald-200">
                  <div>
                    <p className="text-sm font-semibold text-zinc-900">{record.memberId?.userId?.name}</p>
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
      </div>

      {/* Today's table */}
      <Card className="overflow-hidden">
        <div className="px-6 py-4 border-b border-zinc-200 bg-zinc-50">
          <h2 className="text-sm font-bold text-zinc-800">
            Today's Attendance
            <span className="text-zinc-500 font-medium ml-2 text-xs">({todayList.length} check-ins)</span>
          </h2>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-zinc-200">
              {['Member', 'Check In', 'Check Out', 'Status'].map(h => (
                <th key={h} className="text-left px-6 py-3.5 text-xs font-bold text-zinc-600 uppercase tracking-wider">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {todayList.length === 0 ? (
              <tr><td colSpan={4} className="text-center py-16 text-zinc-500 text-sm font-medium">No attendance recorded today</td></tr>
            ) : todayList.map(record => (
              <tr key={record._id} className="hover:bg-zinc-50 transition-colors">
                <td className="px-6 py-4 font-semibold text-zinc-900">{record.memberId?.userId?.name}</td>
                <td className="px-6 py-4 text-zinc-700 font-medium">{record.checkInTime}</td>
                <td className="px-6 py-4 text-zinc-700 font-medium">{record.checkOutTime || '—'}</td>
                <td className="px-6 py-4">
                  <Badge variant={record.checkOutTime ? 'default' : 'success'}>
                    {record.checkOutTime ? 'Left' : 'Inside'}
                  </Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  )
}

export default AttendancePage