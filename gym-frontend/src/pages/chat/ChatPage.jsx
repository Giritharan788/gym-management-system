import { useState, useEffect, useRef } from 'react'
import api from '../../api/axios'
import { useAuth } from '../../context/AuthContext'
import { Card, Button, LoadingState, PageHeader } from '../../components/ui'
import { Send, MessageCircle, User } from 'lucide-react'

function ChatPage() {
  const { user } = useAuth()
  const role = user?.role

  // For member: auto-detect trainer. For trainer: list of conversations.
  const [conversations, setConversations] = useState([])
  const [activeChat, setActiveChat] = useState(null) // { _id, name } of the other user
  const [messages, setMessages] = useState([])
  const [newMessage, setNewMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)

  const messagesEndRef = useRef(null)
  const pollRef = useRef(null)

  useEffect(() => {
    initChat()
    return () => { if (pollRef.current) clearInterval(pollRef.current) }
  }, [])

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Poll for new messages every 10 seconds
  useEffect(() => {
    if (activeChat) {
      fetchMessages(activeChat._id)
      pollRef.current = setInterval(() => fetchMessages(activeChat._id), 10000)
      return () => clearInterval(pollRef.current)
    }
  }, [activeChat])

  const initChat = async () => {
    try {
      setLoading(true)

      if (role === 'member') {
        // Get member's assigned trainer
        const profileRes = await api.get('/members/me')
        const trainer = profileRes.data.data.member?.assignedTrainerId
        if (trainer) {
          setActiveChat({ _id: trainer._id || trainer, name: trainer.name || 'Trainer' })
        }
      }

      // Load conversations list
      const convRes = await api.get('/messages/conversations')
      setConversations(convRes.data.data.conversations || [])

      // Trainer: auto-select first conversation
      if (role === 'trainer' && convRes.data.data.conversations?.length > 0) {
        const first = convRes.data.data.conversations[0]
        setActiveChat(first.otherUser)
      }

    } catch (err) {
      console.error('Init chat error:', err)
    } finally {
      setLoading(false)
    }
  }

  const fetchMessages = async (otherId) => {
    try {
      const res = await api.get(`/messages/${otherId}`)
      setMessages(res.data.data.messages || [])
      // Refresh conversations to update unread counts
      if (role === 'trainer') {
        const convRes = await api.get('/messages/conversations')
        setConversations(convRes.data.data.conversations || [])
      }
    } catch { /* silent */ }
  }

  const handleSend = async (e) => {
    e.preventDefault()
    if (!newMessage.trim() || !activeChat) return

    setSending(true)
    try {
      await api.post('/messages', {
        receiverId: activeChat._id,
        content: newMessage.trim()
      })
      setNewMessage('')
      fetchMessages(activeChat._id)
    } catch (err) {
      console.error('Send error:', err)
    } finally { setSending(false) }
  }

  if (loading) return <LoadingState message="Loading chat..." />

  // Member with no trainer assigned
  if (role === 'member' && !activeChat) {
    return (
      <div>
        <PageHeader title="Chat with Trainer" />
        <Card className="p-12 text-center">
          <MessageCircle size={40} className="text-zinc-300 mx-auto mb-3" />
          <p className="text-zinc-500 font-medium">No trainer assigned to you yet.</p>
          <p className="text-zinc-400 text-sm mt-1">Contact the front desk to get a trainer assigned.</p>
        </Card>
      </div>
    )
  }

  return (
    <div>
      <PageHeader title={role === 'member' ? 'Chat with Trainer' : 'Member Chats'} />

      <div className="flex gap-4" style={{ height: 'calc(100vh - 200px)' }}>

        {/* Conversation List (Trainer only) */}
        {role === 'trainer' && (
          <div className="w-72 shrink-0">
            <Card className="h-full overflow-hidden flex flex-col">
              <div className="px-4 py-3 border-b border-zinc-200 bg-zinc-50">
                <p className="text-xs font-bold text-zinc-600 uppercase tracking-wider">Conversations</p>
              </div>
              <div className="flex-1 overflow-y-auto">
                {conversations.length === 0 ? (
                  <p className="text-sm text-zinc-400 p-4 text-center">No conversations yet</p>
                ) : conversations.map(conv => (
                  <button
                    key={conv.conversationId}
                    onClick={() => setActiveChat(conv.otherUser)}
                    className={`w-full text-left px-4 py-3 border-b border-zinc-100 hover:bg-zinc-50 transition-colors ${
                      activeChat?._id === conv.otherUser._id ? 'bg-indigo-50 border-l-2 border-l-indigo-500' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-zinc-200 flex items-center justify-center">
                          <User size={14} className="text-zinc-500" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-zinc-900 truncate">{conv.otherUser.name}</p>
                          <p className="text-xs text-zinc-500 truncate">{conv.lastMessage}</p>
                        </div>
                      </div>
                      {conv.unreadCount > 0 && (
                        <span className="bg-indigo-600 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center shrink-0">
                          {conv.unreadCount}
                        </span>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </Card>
          </div>
        )}

        {/* Chat Area */}
        <div className="flex-1 flex flex-col">
          <Card className="flex-1 flex flex-col overflow-hidden">
            {/* Chat Header */}
            {activeChat && (
              <div className="px-6 py-3 border-b border-zinc-200 bg-zinc-50 flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center">
                  <User size={14} className="text-indigo-600" />
                </div>
                <p className="font-semibold text-zinc-900 text-sm">{activeChat.name}</p>
              </div>
            )}

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-6 space-y-3">
              {messages.length === 0 ? (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center">
                    <MessageCircle size={32} className="text-zinc-300 mx-auto mb-2" />
                    <p className="text-zinc-400 text-sm">No messages yet. Say hello!</p>
                  </div>
                </div>
              ) : messages.map(msg => {
                const isMine = msg.senderId._id === user.userId || msg.senderId === user.userId
                return (
                  <div key={msg._id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[70%] px-4 py-2.5 rounded-2xl ${
                      isMine
                        ? 'bg-indigo-600 text-white rounded-br-md'
                        : 'bg-zinc-100 text-zinc-800 rounded-bl-md'
                    }`}>
                      <p className="text-sm whitespace-pre-line">{msg.content}</p>
                      <p className={`text-xs mt-1 ${isMine ? 'text-indigo-200' : 'text-zinc-400'}`}>
                        {new Date(msg.createdAt).toLocaleTimeString('en-US', {
                          hour: '2-digit', minute: '2-digit'
                        })}
                      </p>
                    </div>
                  </div>
                )
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Message Input */}
            {activeChat && (
              <form onSubmit={handleSend} className="px-4 py-3 border-t border-zinc-200 flex items-center gap-3">
                <input
                  type="text"
                  value={newMessage}
                  onChange={e => setNewMessage(e.target.value)}
                  placeholder="Type a message..."
                  className="flex-1 bg-zinc-100 rounded-full px-5 py-2.5 text-sm text-zinc-800 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-200 transition-all"
                />
                <button
                  type="submit"
                  disabled={sending || !newMessage.trim()}
                  className="w-10 h-10 rounded-full bg-indigo-600 text-white flex items-center justify-center hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                >
                  <Send size={16} />
                </button>
              </form>
            )}
          </Card>
        </div>
      </div>
    </div>
  )
}

export default ChatPage
