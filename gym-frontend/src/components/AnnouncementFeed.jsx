import { useState, useEffect } from 'react'
import api from '../api/axios'
import { Badge } from './ui'
import { Megaphone } from 'lucide-react'

const PRIORITY_STYLES = {
  urgent: { bg: 'bg-[#FEF2F2]', border: 'border-[#FECACA] border-l-4 border-l-[#DC2626]', title: 'text-[#DC2626]', text: 'text-[#000000]', badge: 'danger' },
  important: { bg: 'bg-[#FFFBEB]', border: 'border-[#FDE68A] border-l-4 border-l-[#D97706]', title: 'text-[#D97706]', text: 'text-[#000000]', badge: 'warning' },
  normal: { bg: 'bg-[#F8F9FA]', border: 'border-[#E5E7EB]', title: 'text-[#000000]', text: 'text-[#6B7280]', badge: 'info' }
}

function AnnouncementFeed() {
  const [announcements, setAnnouncements] = useState([])

  useEffect(() => {
    fetchAnnouncements()
  }, [])

  const fetchAnnouncements = async () => {
    try {
      const res = await api.get('/announcements')
      setAnnouncements(res.data.data.announcements || [])
    } catch { /* silent */ }
  }

  if (announcements.length === 0) return null

  // Sort: urgent first, then important, then normal
  const sorted = [...announcements].sort((a, b) => {
    const order = { urgent: 0, important: 1, normal: 2 }
    return (order[a.priority] || 2) - (order[b.priority] || 2)
  })

  return (
    <div className="mb-8">
      <div className="flex items-center gap-2 mb-4">
        <Megaphone size={16} className="text-[#6B7280]" />
        <h2 className="text-sm font-bold text-[#000000] uppercase tracking-wider">Announcements</h2>
      </div>
      <div className="space-y-3">
        {sorted.map(a => {
          const style = PRIORITY_STYLES[a.priority] || PRIORITY_STYLES.normal
          return (
            <div key={a._id} className={`${style.bg} ${style.border} border rounded-xl px-5 py-4`}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className={`font-semibold ${style.title}`}>{a.title}</p>
                  <p className={`text-sm mt-1 whitespace-pre-line ${style.text}`}>{a.content}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {a.priority !== 'normal' && <Badge variant={style.badge}>{a.priority}</Badge>}
                  <span className="text-xs text-[#6B7280] font-medium">
                    {new Date(a.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}
                  </span>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default AnnouncementFeed
