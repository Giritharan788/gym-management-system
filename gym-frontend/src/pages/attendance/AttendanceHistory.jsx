// gym-frontend/src/pages/attendance/AttendanceHistory.jsx

import { useState, useEffect } from 'react'
import { useAuth } from '../../context/AuthContext'
import api from '../../api/axios'
import { Badge, Card, LoadingState } from '../../components/ui'
import { ChevronLeft, ChevronRight } from 'lucide-react'

function formatDuration(checkIn, checkOut) {
  if (!checkIn || !checkOut) return '—'
  const [inH, inM]   = checkIn.split(':').map(Number)
  const [outH, outM] = checkOut.split(':').map(Number)
  const totalMinutes = (outH * 60 + outM) - (inH * 60 + inM)
  if (totalMinutes < 0) return '—'
  if (totalMinutes >= 60) {
    const hours   = Math.floor(totalMinutes / 60)
    const minutes = totalMinutes % 60
    return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`
  }
  return `${totalMinutes}m`
}

function todayString() {
  return new Date().toISOString().split('T')[0]
}

function thirtyDaysAgoString() {
  const d = new Date()
  d.setDate(d.getDate() - 30)
  return d.toISOString().split('T')[0]
}

function AttendanceHistory({ attendanceType = 'members' }) {
  const { user } = useAuth()
  const isAdmin = user?.role === 'admin'
  const isTrainerMode = attendanceType === 'trainers'

  const [records, setRecords]       = useState([])
  const [loading, setLoading]       = useState(true)
  const [error, setError]           = useState('')
  const [filterList, setFilterList] = useState([]) // members or trainers

  const [filters, setFilters] = useState({
    startDate: thirtyDaysAgoString(),
    endDate:   todayString(),
    entityId:  '' // memberId or trainerId
  })

  const [currentPage, setCurrentPage]   = useState(1)
  const [totalPages, setTotalPages]     = useState(1)
  const [totalRecords, setTotalRecords] = useState(0)

  const LIMIT = 15

  useEffect(() => {
    fetchFilterList()
    // Reset entity filter when switching type
    setFilters(prev => ({ ...prev, entityId: '' }))
    setCurrentPage(1)
  }, [attendanceType])

  useEffect(() => {
    fetchHistory()
  }, [currentPage, filters, attendanceType])

  const fetchFilterList = async () => {
    try {
      if (isTrainerMode) {
        const res = await api.get('/trainers', { params: { limit: 200 } })
        setFilterList(res.data.data.trainers)
      } else {
        const res = await api.get('/members', { params: { limit: 200 } })
        setFilterList(res.data.data.members)
      }
    } catch (err) {
      console.error('Failed to load filter list', err)
    }
  }

  const fetchHistory = async () => {
    try {
      setLoading(true)
      setError('')

      const endpoint = isTrainerMode ? '/attendance/trainer' : '/attendance'
      const entityParam = isTrainerMode ? 'trainerId' : 'memberId'

      const params = {
        startDate: filters.startDate,
        endDate:   filters.endDate,
        page:      currentPage,
        limit:     LIMIT,
        ...(filters.entityId && { [entityParam]: filters.entityId })
      }
      const res = await api.get(endpoint, { params })
      setRecords(res.data.data.attendances)
      setTotalPages(res.data.data.pagination?.totalPages || 1)
      setTotalRecords(res.data.data.pagination?.totalRecords || 0)
    } catch (err) {
      console.error('Failed to load attendance history', err)
      setError('Failed to load attendance history. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleFilterChange = (e) => {
    setFilters(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }))
    setCurrentPage(1)
  }

  // Get the display name from the record depending on mode
  const getRecordName = (record) => {
    if (isTrainerMode) {
      return record.trainerId?.userId?.name || '—'
    }
    return record.memberId?.userId?.name || '—'
  }

  const entityLabel = isTrainerMode ? 'Trainer' : 'Member'

  const inputClass = "bg-white border border-[#E5E7EB] rounded-xl px-3.5 py-2.5 text-sm text-[#000000] focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 transition-all"

  return (
    <div className="space-y-5">

      {/* Filter bar */}
      <Card className="p-5">
        <p className="text-xs font-bold text-[#6B7280] uppercase tracking-wider mb-4">
          Filter Records
        </p>

        <div className="flex flex-wrap items-end gap-3">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-[#6B7280] uppercase tracking-wide">From</label>
            <input type="date" name="startDate" value={filters.startDate} onChange={handleFilterChange} className={inputClass} />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-[#6B7280] uppercase tracking-wide">To</label>
            <input type="date" name="endDate" value={filters.endDate} onChange={handleFilterChange} className={inputClass} />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-[#6B7280] uppercase tracking-wide flex justify-between items-center">
              <span>{isTrainerMode ? 'Trainer' : (isAdmin ? 'Member' : 'My Member')}</span>
              {filters.entityId && !loading && (
                <span className="text-[#2563EB] bg-[#2563EB]/10 normal-case px-2 py-0.5 rounded-md font-bold text-xs ml-2">
                  {totalRecords} {totalRecords === 1 ? 'visit' : 'visits'}
                </span>
              )}
            </label>
            <select name="entityId" value={filters.entityId} onChange={handleFilterChange} className={inputClass}>
              <option value="">{isTrainerMode ? 'All Trainers' : (isAdmin ? 'All Members' : 'All My Members')}</option>
              {filterList.map(item => (
                <option key={item._id} value={item._id}>{item.userId?.name}</option>
              ))}
            </select>
          </div>
        </div>
      </Card>

      {/* Results table */}
      <Card className="overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E5E7EB] bg-[#F8F9FA] flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#6B7280]">{isTrainerMode ? 'Trainer' : ''} Attendance Records</h2>
          {!loading && (
            <span className="text-xs font-medium text-[#6B7280]">
              {totalRecords} record{totalRecords !== 1 ? 's' : ''} found
            </span>
          )}
        </div>

        {loading ? (
          <div className="py-8">
            <LoadingState message="Loading history..." />
          </div>
        ) : error ? (
          <div className="px-6 py-8 text-center text-[#000000] text-sm font-medium">{error}</div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[#E5E7EB]">
                    {[entityLabel, 'Date', 'Check In', 'Check Out', 'Duration', 'Status'].map(h => (
                      <th key={h} className="text-left px-6 py-3.5 text-xs font-bold text-[#6B7280] uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#F1F3F5]">
                  {records.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center py-16 text-[#6B7280] text-sm font-medium">
                        No records found for the selected filters
                        {!isAdmin && ' (only your assigned members are shown)'}
                      </td>
                    </tr>
                  ) : (
                    records.map(record => (
                      <tr key={record._id} className="hover:bg-[#F8F9FA] transition-colors">
                        <td className="px-6 py-4 font-semibold text-[#000000]">{getRecordName(record)}</td>
                        <td className="px-6 py-4 text-[#6B7280] font-medium">
                          {new Date(record.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                        </td>
                        <td className="px-6 py-4 text-[#6B7280] font-medium">
                            {record.checkInTime}
                        </td>
                        <td className="px-6 py-4 text-[#6B7280] font-medium">
                          {record.checkOutTime || '—'}
                        </td>
                        <td className="px-6 py-4 text-[#6B7280] font-medium">{formatDuration(record.checkInTime, record.checkOutTime)}</td>
                        <td className="px-6 py-4">
                          <Badge variant={record.checkOutTime ? 'default' : 'success'}>
                            {record.checkOutTime ? 'Completed' : 'Active'}
                          </Badge>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="px-6 py-4 border-t border-[#E5E7EB] flex items-center justify-between">
                <p className="text-xs font-medium text-[#6B7280]">Page {currentPage} of {totalPages}</p>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setCurrentPage(p => p - 1)}
                    disabled={currentPage === 1}
                    className="flex items-center gap-1 text-sm font-medium text-[#6B7280] hover:text-[#000000] disabled:opacity-40 disabled:cursor-not-allowed bg-white border border-[#E5E7EB] hover:bg-[#F8F9FA] px-3 py-1.5 rounded-lg transition-all"
                  >
                    <ChevronLeft size={14} /> Prev
                  </button>
                  <button
                    onClick={() => setCurrentPage(p => p + 1)}
                    disabled={currentPage === totalPages}
                    className="flex items-center gap-1 text-sm font-medium text-[#6B7280] hover:text-[#000000] disabled:opacity-40 disabled:cursor-not-allowed bg-white border border-[#E5E7EB] hover:bg-[#F8F9FA] px-3 py-1.5 rounded-lg transition-all"
                  >
                    Next <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </Card>
    </div>
  )
}

export default AttendanceHistory
