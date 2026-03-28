import React, { useState, useEffect } from 'react'
import api from '../../api/axios'
import { useAuth } from '../../context/AuthContext'
import ProgressForm from './ProgressForm'
import ProgressCharts from './ProgressCharts'
import { Button, Badge, Card, Table, PageHeader, EmptyState, ConfirmModal, LoadingState } from '../../components/ui'
import { Plus, ChevronDown, ChevronUp, BarChart3, List } from 'lucide-react'

function ProgressPage() {
  const [logs, setLogs] = useState([])
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filterMemberId, setFilterMemberId] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editData, setEditData] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [expandedLogId, setExpandedLogId] = useState(null)
  const [activeTab, setActiveTab] = useState('logs')

  // Member's own memberId (only used when role === 'member')
  const [myMemberId, setMyMemberId] = useState(null)

  const { user } = useAuth()
  const role = user?.role

  useEffect(() => { fetchLogs(); if (role !== 'member') fetchMembers() }, [filterMemberId])

  const fetchLogs = async () => {
    try {
      setLoading(true)

      if (role === 'member') {
        // Member uses their own dedicated endpoint
        const res = await api.get('/progress/my-progress')
        const data = res.data.data
        setLogs(data.logs || [])

        // Extract memberId from the first log for use in the form
        if (data.logs && data.logs.length > 0 && data.logs[0].memberId) {
          setMyMemberId(data.logs[0].memberId._id || data.logs[0].memberId)
        } else {
          // If no logs yet, fetch profile to get memberId
          try {
            const profileRes = await api.get('/members/me')
            setMyMemberId(profileRes.data.data.member._id)
          } catch { /* ignore */ }
        }
      } else {
        // Admin/Trainer sees all (scoped by backend)
        const res = await api.get('/progress', {
          params: filterMemberId ? { memberId: filterMemberId } : {}
        })
        setLogs(res.data.data.logs)
      }
    } catch { setError('Failed to load progress logs') }
    finally { setLoading(false) }
  }

  const fetchMembers = async () => {
    try {
      const res = await api.get('/members')
      setMembers(res.data.data.members)
    } catch { console.error('Failed to load members') }
  }

  const handleDelete = async () => {
    try {
      await api.delete(`/progress/${confirmDelete}`)
      setConfirmDelete(null)
      fetchLogs()
    } catch { setConfirmDelete(null) }
  }

  // Helper: format measurement values into readable strings
  const getMeasurementSummary = (measurements) => {
    if (!measurements) return null
    const fields = ['chest', 'waist', 'hips', 'biceps', 'thighs', 'calves']
    const filled = fields.filter(f => measurements[f])
    if (filled.length === 0) return null
    return filled
  }

  const toggleExpand = (id) => setExpandedLogId(expandedLogId === id ? null : id)

  if (loading) return <LoadingState message="Loading progress logs..." />
  if (error) return <div className="bg-red-50 text-red-700 text-sm px-4 py-3 rounded-xl border border-red-200 font-medium">{error}</div>

  // Column headers change based on role
  const headers = role === 'member'
    ? ['Date', 'Weight', 'Details', 'Actions']
    : ['Member', 'Date', 'Weight', 'Details', 'Actions']

  return (
    <div>
      {confirmDelete && (
        <ConfirmModal
          message="This will permanently delete this progress log."
          onConfirm={handleDelete}
          onCancel={() => setConfirmDelete(null)}
        />
      )}
      {showForm && (
        <ProgressForm
          onClose={() => { setShowForm(false); setEditData(null) }}
          onSuccess={fetchLogs}
          editData={editData}
          members={members}
          myMemberId={myMemberId}
        />
      )}

      <PageHeader
        title={role === 'member' ? 'My Progress' : 'Progress Logs'}
        count={role !== 'member' ? logs.length : undefined}
        action={
          role === 'member' && (
            <Button onClick={() => setShowForm(true)}>
              <Plus size={14} /> Add Log
            </Button>
          )
        }
      />

      {/* Tab toggle — Logs | Charts */}
      <div className="flex gap-1 bg-zinc-100 rounded-xl p-1 w-fit mb-5">
        <button
          onClick={() => setActiveTab('logs')}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
            activeTab === 'logs'
              ? 'bg-white text-zinc-900 shadow-sm'
              : 'text-zinc-500 hover:text-zinc-700'
          }`}
        >
          <List size={14} /> Logs
        </button>
        <button
          onClick={() => setActiveTab('charts')}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
            activeTab === 'charts'
              ? 'bg-white text-zinc-900 shadow-sm'
              : 'text-zinc-500 hover:text-zinc-700'
          }`}
        >
          <BarChart3 size={14} /> Charts
        </button>
      </div>

      {activeTab === 'charts' ? (
        <ProgressCharts logs={logs} />
      ) : (
        <>
      {/* Member filter dropdown — only for admin/trainer */}
      {role !== 'member' && (
        <div className="mb-5">
          <select
            value={filterMemberId}
            onChange={e => setFilterMemberId(e.target.value)}
            className="bg-white border border-zinc-300 rounded-xl px-3.5 py-2.5 text-sm text-zinc-800 font-medium focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 transition-all"
          >
            <option value="">All Members</option>
            {members.map(m => (
              <option key={m._id} value={m._id}>{m.userId?.name}</option>
            ))}
          </select>
        </div>
      )}

      <Table headers={headers}>
        {logs.length === 0 ? (
          <EmptyState message={role === 'member' ? 'No progress logs yet. Click "Add Log" to get started!' : 'No progress logs found'} />
        ) : logs.map(log => {
          const measurements = getMeasurementSummary(log.measurements)
          const hasNotes = log.memberNotes
          const hasDetails = measurements || hasNotes
          const isExpanded = expandedLogId === log._id
          const colSpan = role === 'member' ? 4 : 5

          return (
            <React.Fragment key={log._id}>
              {/* ── Main Row ─────────────────────────────────────────── */}
              <tr className="hover:bg-zinc-50 transition-colors">
                {/* Member name (admin/trainer only) */}
                {role !== 'member' && (
                  <td className="px-6 py-4 font-semibold text-zinc-900 text-sm">{log.memberId?.userId?.name}</td>
                )}

                {/* Date */}
                <td className="px-6 py-4 text-zinc-700 text-sm font-medium">
                  {new Date(log.date).toLocaleDateString('en-GB', {
                    day: '2-digit', month: 'short', year: 'numeric'
                  })}
                </td>

                {/* Weight */}
                <td className="px-6 py-4 text-sm">
                  <span className="font-bold text-zinc-900">{log.weight}</span>
                  <span className="text-zinc-600 ml-1 font-medium">kg</span>
                </td>

                {/* Details toggle */}
                <td className="px-6 py-4 text-sm">
                  {hasDetails ? (
                    <button
                      onClick={() => toggleExpand(log._id)}
                      className={`flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full border transition-all ${
                        isExpanded
                          ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                          : 'bg-zinc-50 text-zinc-600 border-zinc-200 hover:bg-zinc-100'
                      }`}
                    >
                      {isExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                      {measurements ? `${measurements.length} measurements` : ''}
                      {measurements && hasNotes ? ' + note' : ''}
                      {!measurements && hasNotes ? 'View note' : ''}
                    </button>
                  ) : (
                    <span className="text-zinc-400 text-xs">No details</span>
                  )}
                </td>

                {/* Actions */}
                <td className="px-6 py-4">
                  <div className="flex items-center gap-1">
                    {role === 'member' && !log.trainerId && (
                      <Button variant="ghost" size="sm" onClick={() => { setEditData(log); setShowForm(true) }}>Edit</Button>
                    )}
                    {(role === 'admin' || (role === 'member' && !log.trainerId)) && (
                      <Button variant="danger" size="sm" onClick={() => setConfirmDelete(log._id)}>Delete</Button>
                    )}
                  </div>
                </td>
              </tr>

              {/* ── Expanded Detail Row ──────────────────────────────── */}
              {isExpanded && hasDetails && (
                <tr>
                  <td colSpan={colSpan} className="px-6 py-0">
                    <div className="bg-zinc-50 rounded-xl border border-zinc-200 p-5 mb-4 mt-1">
                      <div className={`${measurements && hasNotes ? 'grid grid-cols-1 md:grid-cols-2 gap-5' : ''}`}>

                        {/* Measurements panel */}
                        {measurements && (
                          <div>
                            <p className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-3">
                              Body Measurements
                            </p>
                            <div className="grid grid-cols-2 gap-2">
                              {measurements.map(field => (
                                <div
                                  key={field}
                                  className="flex items-center justify-between bg-white rounded-lg px-3 py-2 border border-zinc-100"
                                >
                                  <span className="text-xs text-zinc-500 capitalize font-medium">{field}</span>
                                  <span className="text-sm font-bold text-zinc-800">{log.measurements[field]} <span className="text-zinc-400 font-normal">cm</span></span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Notes panel */}
                        {hasNotes && (
                          <div>
                            <p className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-3">
                              Member's Notes
                            </p>
                            <div className="bg-white rounded-lg border border-zinc-100 px-4 py-3">
                              <p className="text-sm text-zinc-700 leading-relaxed whitespace-pre-line">
                                {log.memberNotes}
                              </p>
                            </div>
                          </div>
                        )}

                      </div>
                    </div>
                  </td>
                </tr>
              )}
            </React.Fragment>
          )
        })}
      </Table>
      </>
      )}
    </div>
  )
}

export default ProgressPage