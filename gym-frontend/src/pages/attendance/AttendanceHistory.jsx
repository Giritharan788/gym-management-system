// gym-frontend/src/pages/attendance/AttendanceHistory.jsx

import { useState, useEffect } from 'react'
import api from '../../api/axios'
import { Badge, Card, LoadingState } from '../../components/ui'
import { Search, ChevronLeft, ChevronRight, Clock } from 'lucide-react'

// ─── HELPER: Format session duration ─────────────────────────────────────────
// The backend stores checkInTime and checkOutTime as "HH:MM:SS" strings.
// The Attendance model has a virtual `sessionDuration` that returns minutes,
// but since we're getting plain objects from the API (not Mongoose documents),
// virtuals don't come through. So we calculate duration here on the frontend.
//
// This is a pure function — no state, no side effects.
// Input:  "08:30:00", "09:45:00"
// Output: "1h 15m"
function formatDuration(checkIn, checkOut) {
  // If member hasn't checked out yet, we can't calculate duration
  if (!checkIn || !checkOut) return '—'

  // Split "08:30:00" into [8, 30, 0] and convert to total minutes
  const [inH, inM]   = checkIn.split(':').map(Number)
  const [outH, outM] = checkOut.split(':').map(Number)

  const totalMinutes = (outH * 60 + outM) - (inH * 60 + inM)

  // Negative duration means something went wrong with the data — show dash
  if (totalMinutes < 0) return '—'

  // Format nicely:  75 minutes → "1h 15m",  45 minutes → "45m"
  if (totalMinutes >= 60) {
    const hours   = Math.floor(totalMinutes / 60)
    const minutes = totalMinutes % 60
    // If exactly on the hour (e.g. 120 min = 2h), don't show "0m"
    return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`
  }
  return `${totalMinutes}m`
}

// ─── HELPER: Get today's date as "YYYY-MM-DD" string ─────────────────────────
// HTML date inputs need this format. We derive it from JavaScript's Date object.
// new Date().toISOString() → "2026-03-25T14:30:00.000Z"
// .split('T')[0]           → "2026-03-25"
function todayString() {
  return new Date().toISOString().split('T')[0]
}

// ─── HELPER: Get date 30 days ago as "YYYY-MM-DD" string ─────────────────────
// Default start date for the history filter.
// setDate() mutates the date object in place and returns the timestamp.
function thirtyDaysAgoString() {
  const d = new Date()
  d.setDate(d.getDate() - 30)
  return d.toISOString().split('T')[0]
}

// ─── MAIN COMPONENT ───────────────────────────────────────────────────────────
function AttendanceHistory() {

  // ── Attendance data state ──────────────────────────────────────────────────
  const [records, setRecords]       = useState([])   // the rows in the table
  const [loading, setLoading]       = useState(true)
  const [error, setError]           = useState('')

  // ── Member list for the dropdown filter ───────────────────────────────────
  // We fetch all members once so admin can filter by name.
  const [members, setMembers] = useState([])

  // ── Filter state (grouped into one object — see Concept 1 above) ──────────
  // Default: last 30 days, all members
  const [filters, setFilters] = useState({
    startDate: thirtyDaysAgoString(),
    endDate:   todayString(),
    memberId:  ''  // empty string = no filter = show all members
  })

  // ── Pagination state ───────────────────────────────────────────────────────
  const [currentPage, setCurrentPage]   = useState(1)
  const [totalPages, setTotalPages]     = useState(1)
  const [totalRecords, setTotalRecords] = useState(0)

  // How many rows to show per page
  const LIMIT = 15

  // ── Fetch members once on mount ────────────────────────────────────────────
  // The member dropdown never needs to refresh — members don't change while
  // the admin is on this page, so we fetch once with an empty dependency array.
  useEffect(() => {
    fetchMembers()
  }, [])

  // ── Fetch history whenever currentPage changes ─────────────────────────────
  // CONCEPT: This effect re-runs every time currentPage changes.
  // When admin clicks "Next Page", setCurrentPage(currentPage + 1) fires,
  // React sees currentPage changed, and runs this effect automatically.
  // We do NOT manually call fetchHistory() after setting the page — the
  // effect handles it for us.
  useEffect(() => {
    fetchHistory()
  }, [currentPage])

  // ── Fetch members for the dropdown ────────────────────────────────────────
  const fetchMembers = async () => {
    try {
      const res = await api.get('/members')
      setMembers(res.data.data.members)
    } catch (err) {
      console.error('Failed to load members', err)
    }
  }

  // ── Fetch attendance history ───────────────────────────────────────────────
  // CONCEPT: We build the params object conditionally.
  // If memberId is empty string, we don't include it in the request.
  // The backend treats a missing memberId as "return all members".
  const fetchHistory = async () => {
    try {
      setLoading(true)
      setError('')

      // Build params — only include memberId if one is actually selected
      // CONCEPT: Spread + conditional spread
      //   { ...baseParams }               always included
      //   ...(condition && { key: val })  only included when condition is true
      const params = {
        startDate: filters.startDate,
        endDate:   filters.endDate,
        page:      currentPage,
        limit:     LIMIT,
        // Only add memberId to the query if admin actually selected one
        ...(filters.memberId && { memberId: filters.memberId })
      }

      const res = await api.get('/attendance', { params })

      // Store the records array
      setRecords(res.data.data.attendances)

      // Store pagination info from backend response
      // CONCEPT: Optional chaining (?.) — if pagination is undefined,
      // don't crash, just use the fallback after ||
      setTotalPages(res.data.data.pagination?.totalPages || 1)
      setTotalRecords(res.data.data.pagination?.totalRecords || 0)

    } catch (err) {
      console.error('Failed to load attendance history', err)
      setError('Failed to load attendance history. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  // ── Handle filter form submit ──────────────────────────────────────────────
  // When admin clicks "Search", we:
  //   1. Reset to page 1 (because new filters = new result set from the start)
  //   2. If currentPage is already 1, the useEffect won't fire (no change),
  //      so we manually call fetchHistory() in that case.
  const handleSearch = () => {
    if (currentPage === 1) {
      // Already on page 1, useEffect won't re-run, so call manually
      fetchHistory()
    } else {
      // Setting page to 1 will trigger the useEffect, which calls fetchHistory
      setCurrentPage(1)
    }
  }

  // ── Handle filter field change ─────────────────────────────────────────────
  // CONCEPT: One handler for all three filter fields using computed property names.
  // e.target.name  → 'startDate', 'endDate', or 'memberId'
  // e.target.value → the new value the user typed/selected
  //
  // [e.target.name]: e.target.value  ← computed property name
  // This dynamically sets the key instead of hardcoding it.
  const handleFilterChange = (e) => {
    setFilters(prev => ({
      ...prev,                          // keep all existing filter values
      [e.target.name]: e.target.value  // update only the one that changed
    }))
  }

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-5">

      {/* ── Filter bar ─────────────────────────────────────────────────── */}
      {/* Admin can filter by date range and/or a specific member.         */}
      <Card className="p-5">
        <p className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-4">
          Filter Records
        </p>

        <div className="flex flex-wrap items-end gap-3">

          {/* Start date picker */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-zinc-600 uppercase tracking-wide">
              From
            </label>
            <input
              type="date"
              name="startDate"
              value={filters.startDate}
              onChange={handleFilterChange}
              className="bg-zinc-50 border border-zinc-300 rounded-xl px-3.5 py-2.5
                text-sm text-zinc-900 focus:outline-none focus:border-indigo-400
                focus:ring-2 focus:ring-indigo-100 transition-all"
            />
          </div>

          {/* End date picker */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-zinc-600 uppercase tracking-wide">
              To
            </label>
            <input
              type="date"
              name="endDate"
              value={filters.endDate}
              onChange={handleFilterChange}
              className="bg-zinc-50 border border-zinc-300 rounded-xl px-3.5 py-2.5
                text-sm text-zinc-900 focus:outline-none focus:border-indigo-400
                focus:ring-2 focus:ring-indigo-100 transition-all"
            />
          </div>

          {/* Member dropdown */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-zinc-600 uppercase tracking-wide">
              Member
            </label>
            <select
              name="memberId"
              value={filters.memberId}
              onChange={handleFilterChange}
              className="bg-zinc-50 border border-zinc-300 rounded-xl px-3.5 py-2.5
                text-sm text-zinc-900 focus:outline-none focus:border-indigo-400
                focus:ring-2 focus:ring-indigo-100 transition-all"
            >
              <option value="">All Members</option>
              {members.map(m => (
                <option key={m._id} value={m._id}>
                  {m.userId?.name}
                </option>
              ))}
            </select>
          </div>

          {/* Search button */}
          <button
            onClick={handleSearch}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700
              text-white text-sm font-semibold px-5 py-2.5 rounded-xl
              transition-all active:scale-[0.97]"
          >
            <Search size={14} /> Search
          </button>

        </div>
      </Card>

      {/* ── Results table ──────────────────────────────────────────────── */}
      <Card className="overflow-hidden">

        {/* Table header row with record count */}
        <div className="px-6 py-4 border-b border-zinc-200 bg-zinc-50 flex items-center justify-between">
          <h2 className="text-sm font-bold text-zinc-800">
            Attendance Records
          </h2>
          {/* Show total even while loading so the number doesn't flash away */}
          {!loading && (
            <span className="text-xs font-medium text-zinc-500">
              {totalRecords} record{totalRecords !== 1 ? 's' : ''} found
            </span>
          )}
        </div>

        {/* Loading state — replaces the table while fetching */}
        {loading ? (
          <div className="py-8">
            <LoadingState message="Loading history..." />
          </div>
        ) : error ? (
          // Error state
          <div className="px-6 py-8 text-center text-red-600 text-sm font-medium">
            {error}
          </div>
        ) : (
          <>
            {/* ── The table itself ────────────────────────────────────── */}
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-zinc-200">
                    {['Member', 'Date', 'Check In', 'Check Out', 'Duration', 'Status'].map(h => (
                      <th
                        key={h}
                        className="text-left px-6 py-3.5 text-xs font-bold
                          text-zinc-600 uppercase tracking-wider"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody className="divide-y divide-zinc-100">
                  {records.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="text-center py-16 text-zinc-500 text-sm font-medium"
                      >
                        No records found for the selected filters
                      </td>
                    </tr>
                  ) : (
                    records.map(record => (
                      <tr key={record._id} className="hover:bg-zinc-50 transition-colors">

                        {/* Member name */}
                        <td className="px-6 py-4 font-semibold text-zinc-900">
                          {record.memberId?.userId?.name || '—'}
                        </td>

                        {/* Date — stored as "YYYY-MM-DD", format to "25 Mar 2026" */}
                        <td className="px-6 py-4 text-zinc-700 font-medium">
                          {new Date(record.date).toLocaleDateString('en-GB', {
                            day:   '2-digit',
                            month: 'short',
                            year:  'numeric'
                          })}
                        </td>

                        {/* Check in time */}
                        <td className="px-6 py-4 text-zinc-700 font-medium">
                          <span className="flex items-center gap-1">
                            <Clock size={11} className="text-zinc-400" />
                            {record.checkInTime}
                          </span>
                        </td>

                        {/* Check out time — dash if still inside */}
                        <td className="px-6 py-4 text-zinc-700 font-medium">
                          {record.checkOutTime
                            ? (
                              <span className="flex items-center gap-1">
                                <Clock size={11} className="text-zinc-400" />
                                {record.checkOutTime}
                              </span>
                            )
                            : <span className="text-zinc-400">—</span>
                          }
                        </td>

                        {/* Duration — calculated by our helper function */}
                        <td className="px-6 py-4 text-zinc-700 font-medium">
                          {formatDuration(record.checkInTime, record.checkOutTime)}
                        </td>

                        {/* Status badge */}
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

            {/* ── Pagination controls ──────────────────────────────────── */}
            {/* Only show if there's more than one page worth of data.     */}
            {totalPages > 1 && (
              <div className="px-6 py-4 border-t border-zinc-200 flex items-center justify-between">

                {/* Page indicator */}
                <p className="text-xs font-medium text-zinc-500">
                  Page {currentPage} of {totalPages}
                </p>

                {/* Prev / Next buttons */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setCurrentPage(p => p - 1)}
                    disabled={currentPage === 1}
                    className="flex items-center gap-1 text-sm font-medium text-zinc-600
                      hover:text-zinc-900 disabled:opacity-40 disabled:cursor-not-allowed
                      bg-white border border-zinc-200 hover:bg-zinc-50 px-3 py-1.5
                      rounded-lg transition-all"
                  >
                    <ChevronLeft size={14} /> Prev
                  </button>

                  <button
                    onClick={() => setCurrentPage(p => p + 1)}
                    disabled={currentPage === totalPages}
                    className="flex items-center gap-1 text-sm font-medium text-zinc-600
                      hover:text-zinc-900 disabled:opacity-40 disabled:cursor-not-allowed
                      bg-white border border-zinc-200 hover:bg-zinc-50 px-3 py-1.5
                      rounded-lg transition-all"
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
