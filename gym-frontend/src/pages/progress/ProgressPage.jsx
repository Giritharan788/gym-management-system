import React, { useState, useEffect } from 'react'
import api from '../../api/axios'
import { useAuth } from '../../context/AuthContext'
import ProgressForm from './ProgressForm'
import ProgressCharts from './ProgressCharts'
import { Button, Badge, Card, Table, PageHeader, EmptyState, ConfirmModal, LoadingState, Toast } from '../../components/ui'
import Pagination from '../../components/ui/Pagination'
import { Plus, ChevronDown, ChevronUp, BarChart3, List, MessageSquare, Send } from 'lucide-react'

const ITEMS_PER_PAGE = 15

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
  const [commentLogId, setCommentLogId] = useState(null)
  const [commentText, setCommentText] = useState('')
  const [commentLoading, setCommentLoading] = useState(false)
  const [toast, setToast] = useState(null)

  const [currentPage, setCurrentPage] = useState(1)
  const [pagination, setPagination] = useState({ totalPages: 1, totalLogs: 0 })

  const [myMemberId, setMyMemberId] = useState(null)

  const { user } = useAuth()
  const role = user?.role

  useEffect(() => { fetchLogs(); if (role !== 'member') fetchMembers() }, [filterMemberId, currentPage])

  useEffect(() => {
    setCurrentPage(1)
    setActiveTab('logs')
  }, [filterMemberId])

  const fetchLogs = async () => {
    try {
      setLoading(true)
      if (role === 'member') {
        const res = await api.get('/progress/my-progress')
        const data = res.data.data
        setLogs(data.logs || [])
        setPagination({ totalPages: 1, totalLogs: (data.logs || []).length })
        if (data.logs && data.logs.length > 0 && data.logs[0].memberId) {
          setMyMemberId(data.logs[0].memberId._id || data.logs[0].memberId)
        } else {
          try {
            const profileRes = await api.get('/members/me')
            setMyMemberId(profileRes.data.data.member._id)
          } catch { /* ignore */ }
        }
      } else {
        const params = { page: currentPage, limit: ITEMS_PER_PAGE }
        if (filterMemberId) params.memberId = filterMemberId
        const res = await api.get('/progress', { params })
        setLogs(res.data.data.logs)
        setPagination(res.data.data.pagination)
      }
    } catch { setError('Failed to load progress logs') }
    finally { setLoading(false) }
  }

  const fetchMembers = async () => {
    try {
      const res = await api.get('/members', { params: { limit: 200 } })
      setMembers(res.data.data.members)
    } catch { console.error('Failed to load members') }
  }

  const handleDelete = async () => {
    try {
      await api.delete(`/progress/${confirmDelete}`)
      setConfirmDelete(null)
      fetchLogs()
    } catch (err) {
      setConfirmDelete(null)
      const isDemo = err.response?.data?.isDemo;
      setToast({ message: err.response?.data?.message || 'Failed to delete progress log', type: isDemo ? 'demo' : 'error' })
    }
  }

  const getMeasurementSummary = (measurements) => {
    if (!measurements) return null
    const fields = ['chest', 'waist', 'hips', 'biceps', 'thighs', 'calves']
    const filled = fields.filter(f => measurements[f])
    if (filled.length === 0) return null
    return filled
  }

  const toggleExpand = (id) => setExpandedLogId(expandedLogId === id ? null : id)

  const handleComment = async (logId) => {
    if (!commentText.trim()) return
    try {
      setCommentLoading(true)
      await api.patch(`/progress/${logId}/comment`, { trainerNotes: commentText })
      setCommentLogId(null)
      setCommentText('')
      fetchLogs()
    } catch (err) {
      console.error('Failed to add comment', err)
    } finally {
      setCommentLoading(false)
    }
  }

  const handlePageChange = (page) => {
    setCurrentPage(page)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  if (loading) return <LoadingState message="Loading progress logs..." />
  if (error) return <div className="bg-[#F8F9FA] text-[#000000] text-sm px-4 py-3 rounded-xl border border-[#E5E7EB] font-medium">{error}</div>

  const headers = role === 'member'
    ? ['Date', 'Weight', 'Details', 'Actions']
    : ['Member', 'Date', 'Weight', 'Details', 'Actions']

  return (
    <div>
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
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
        count={role !== 'member' ? pagination.totalLogs : undefined}
        action={
          role === 'member' && (
            <Button onClick={() => setShowForm(true)}>
              <Plus size={14} /> Add Log
            </Button>
          )
        }
      />

      {/* Tab toggle */}
      {(role === 'member' || filterMemberId) && (
        <div className="flex gap-1 bg-[#F8F9FA] rounded-xl p-1 w-fit mb-5">
          <button
            onClick={() => setActiveTab('logs')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
              activeTab === 'logs'
                ? 'bg-[#000000] text-white border border-[#000000]  shadow-sm'
                : 'text-[#6B7280] hover:text-[#000000]'
            }`}
          >
            <List size={14} /> Logs
          </button>
          <button
            onClick={() => setActiveTab('charts')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
              activeTab === 'charts'
                ? 'bg-[#000000] text-white border border-[#000000]  shadow-sm'
                : 'text-[#6B7280] hover:text-[#000000]'
            }`}
          >
            <BarChart3 size={14} /> Charts
          </button>
        </div>
      )}

      {activeTab === 'charts' && (role === 'member' || filterMemberId) ? (
        <ProgressCharts logs={logs} />
      ) : (
        <>
      {/* Member filter dropdown */}
      {role !== 'member' && (
        <div className="mb-5">
          <select
            value={filterMemberId}
            onChange={e => setFilterMemberId(e.target.value)}
            className="bg-white border border-[#E5E7EB] rounded-xl px-3.5 py-2.5 text-sm text-[#000000] font-medium focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 transition-all"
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
          const hasTrainerNotes = log.trainerNotes
          const hasDetails = measurements || hasNotes || hasTrainerNotes
          const isExpanded = expandedLogId === log._id
          const colSpan = role === 'member' ? 4 : 5

          return (
            <React.Fragment key={log._id}>
              <tr className="hover:bg-[#F8F9FA] transition-colors">
                {role !== 'member' && (
                  <td className="px-6 py-4 font-semibold text-[#000000] text-sm">{log.memberId?.userId?.name}</td>
                )}
                <td className="px-6 py-4 text-[#6B7280] text-sm font-medium">
                  {new Date(log.date).toLocaleDateString('en-GB', {
                    day: '2-digit', month: 'short', year: 'numeric'
                  })}
                </td>
                <td className="px-6 py-4 text-sm">
                  <span className="font-bold text-[#000000]">{log.weight}</span>
                  <span className="text-[#6B7280] ml-1 font-medium">kg</span>
                </td>
                <td className="px-6 py-4 text-sm">
                  {hasDetails ? (
                    <button
                      onClick={() => toggleExpand(log._id)}
                      className={`flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full border transition-all ${
                        isExpanded
                          ? 'bg-[#000000] text-white border border-[#000000]  border-[#E5E7EB]'
                          : 'bg-[#F8F9FA] text-[#6B7280] border-[#E5E7EB] hover:bg-[#F8F9FA]'
                      }`}
                    >
                      {isExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                      {(() => {
                        const parts = [];
                        if (measurements) parts.push(`${measurements.length} measurements`);
                        if (hasNotes) parts.push('note');
                        if (hasTrainerNotes) parts.push('feedback');
                        return parts.join(' + ');
                      })()}
                    </button>
                  ) : (
                    <span className="text-[#6B7280] text-xs">No details</span>
                  )}
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-1">
                    {role === 'trainer' && (
                      <Button variant="ghost" size="sm" onClick={() => { setCommentLogId(commentLogId === log._id ? null : log._id); setCommentText(log.trainerNotes || '') }}>
                        <MessageSquare size={13} /> Comment
                      </Button>
                    )}
                    {role === 'member' && !log.trainerId && (
                      <Button variant="ghost" size="sm" onClick={() => { setEditData(log); setShowForm(true) }}>Edit</Button>
                    )}
                    {(role === 'admin' || (role === 'member' && !log.trainerId)) && (
                      <Button variant="danger" size="sm" onClick={() => setConfirmDelete(log._id)}>Delete</Button>
                    )}
                  </div>
                </td>
              </tr>

              {/* Trainer Comment Form */}
              {commentLogId === log._id && role === 'trainer' && (
                <tr>
                  <td colSpan={colSpan} className="px-6 py-0">
                    <div className="bg-[#F8F9FA] rounded-xl border border-[#E5E7EB] p-4 mb-3 mt-1">
                      <p className="text-xs font-bold text-[#6B7280] uppercase tracking-wider mb-2">Add Comment</p>
                      <textarea
                        value={commentText}
                        onChange={e => setCommentText(e.target.value)}
                        placeholder="Write your feedback for this member's progress..."
                        rows={3}
                        className="w-full bg-white border border-[#E5E7EB] rounded-lg px-3 py-2.5 text-sm text-[#000000] focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 resize-none"
                      />
                      <div className="flex justify-end gap-2 mt-2">
                        <Button variant="ghost" size="sm" onClick={() => { setCommentLogId(null); setCommentText('') }}>Cancel</Button>
                        <Button size="sm" onClick={() => handleComment(log._id)} disabled={commentLoading || !commentText.trim()}>
                          <Send size={12} /> {commentLoading ? 'Saving...' : 'Submit'}
                        </Button>
                      </div>
                    </div>
                  </td>
                </tr>
              )}

              {/* Expanded Detail Row */}
              {isExpanded && hasDetails && (
                <tr>
                  <td colSpan={colSpan} className="px-6 py-0">
                    <div className="bg-[#F8F9FA] rounded-xl border border-[#E5E7EB] p-5 mb-4 mt-1">
                      <div className={`${measurements && hasNotes ? 'grid grid-cols-1 md:grid-cols-2 gap-5' : ''}`}>

                        {measurements && (
                          <div>
                            <p className="text-xs font-bold text-[#6B7280] uppercase tracking-wider mb-3">
                              Body Measurements
                            </p>
                            <div className="grid grid-cols-2 gap-2">
                              {measurements.map(field => (
                                <div
                                  key={field}
                                  className="flex items-center justify-between bg-white rounded-lg px-3 py-2 border border-[#E5E7EB]"
                                >
                                  <span className="text-xs text-[#6B7280] capitalize font-medium">{field}</span>
                                  <span className="text-sm font-bold text-[#000000]">{log.measurements[field]} <span className="text-[#6B7280] font-normal">cm</span></span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {hasNotes && (
                          <div>
                            <p className="text-xs font-bold text-[#6B7280] uppercase tracking-wider mb-3">
                              Member's Notes
                            </p>
                            <div className="bg-white rounded-lg border border-[#E5E7EB] px-4 py-3">
                              <p className="text-sm text-[#6B7280] leading-relaxed whitespace-pre-line">
                                {log.memberNotes}
                              </p>
                            </div>
                          </div>
                        )}

                        {hasTrainerNotes && (
                          <div>
                            <p className="text-xs pt-5 font-bold text-[#6B7280] uppercase tracking-wider mb-3">
                              Trainer's Feedback
                            </p>
                            <div className="bg-[#F8F9FA] rounded-lg border border-[#E5E7EB] px-4 py-3">
                              <p className="text-sm text-[#6B7280] leading-relaxed whitespace-pre-line">
                                {log.trainerNotes}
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

      {role !== 'member' && (
        <Pagination
          currentPage={currentPage}
          totalPages={pagination.totalPages}
          totalItems={pagination.totalLogs}
          itemsPerPage={ITEMS_PER_PAGE}
          onPageChange={handlePageChange}
        />
      )}
      </>
      )}
    </div>
  )
}

export default ProgressPage