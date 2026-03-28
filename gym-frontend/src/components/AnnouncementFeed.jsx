import { useState, useEffect } from 'react'
import api from '../api/axios'
import { Badge } from './ui'
import { Megaphone } from 'lucide-react'

const PRIORITY_STYLES = {
  urgent: { bg: 'bg-red-50', border: 'border-red-200', title: 'text-red-800', text: 'text-red-700', badge: 'danger' },
  important: { bg: 'bg-amber-50', border: 'border-amber-200', title: 'text-amber-800', text: 'text-amber-700', badge: 'warning' },
  normal: { bg: 'bg-blue-50', border: 'border-blue-200', title: 'text-blue-800', text: 'text-blue-700', badge: 'info' }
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
        <Megaphone size={16} className="text-zinc-500" />
        <h2 className="text-sm font-bold text-zinc-800 uppercase tracking-wider">Announcements</h2>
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
                  <span className="text-xs text-zinc-400 font-medium">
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
