import { useState, useEffect } from 'react'
import api from '../../api/axios'
import { FormModal, Input, Select, Textarea, Button, ErrorBanner } from '../../components/ui'
import { Plus, Trash2 } from 'lucide-react'

function WorkoutPlanForm({ onClose, onSuccess, editData, members }) {
  const [formData, setFormData] = useState({
    memberId: '',
    planName: '',
    generalNotes: '',
    days: [{ dayNumber: 1, dayName: '', workout: '' }]
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (editData) {
      setFormData({
        memberId: editData.memberId?._id || '',
        planName: editData.planName || '',
        generalNotes: editData.generalNotes || '',
        days: editData.days || [{ dayNumber: 1, dayName: '', workout: '' }]
      })
    }
  }, [editData])

  const set = (e) => setFormData({ ...formData, [e.target.name]: e.target.value })

  const setDay = (index, field, value) => {
    const updated = formData.days.map((day, i) => i === index ? { ...day, [field]: value } : day)
    setFormData({ ...formData, days: updated })
  }

  const addDay = () => {
    if (formData.days.length >= 7) return
    setFormData({
      ...formData,
      days: [...formData.days, { dayNumber: formData.days.length + 1, dayName: '', workout: '' }]
    })
  }

  const removeDay = (index) => {
    if (formData.days.length === 1) return
    const updated = formData.days
      .filter((_, i) => i !== index)
      .map((day, i) => ({ ...day, dayNumber: i + 1 }))
    setFormData({ ...formData, days: updated })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      if (editData) {
        await api.patch(`/workout-plans/${editData._id}`, formData)
      } else {
        await api.post('/workout-plans', formData)
      }
      onSuccess()
      onClose()
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong')
    } finally { setLoading(false) }
  }

  return (
    <FormModal title={editData ? 'Edit Workout Plan' : 'Create Workout Plan'} onClose={onClose} wide>
      {error && <ErrorBanner message={error} />}
      <form onSubmit={handleSubmit} className="space-y-5">

        {!editData && (
          <Select label="Member" name="memberId" value={formData.memberId} onChange={set} required>
            <option value="">Select a member</option>
            {members.map(m => <option key={m._id} value={m._id}>{m.userId?.name}</option>)}
          </Select>
        )}

        <Input label="Plan Name" name="planName" value={formData.planName} onChange={set} required placeholder="e.g. 4-Week Strength Program" />

        <div>
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-medium text-zinc-500 uppercase tracking-wide">Workout Days</p>
            {formData.days.length < 7 && (
              <button type="button" onClick={addDay} className="flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700 transition-colors">
                <Plus size={12} /> Add Day
              </button>
            )}
          </div>
          <div className="space-y-3">
            {formData.days.map((day, index) => (
              <div key={index} className="bg-zinc-50 rounded-xl p-4 border border-zinc-200">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Day {day.dayNumber}</span>
                  {formData.days.length > 1 && (
                    <button type="button" onClick={() => removeDay(index)} className="text-zinc-300 hover:text-red-400 transition-colors">
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
                <div className="space-y-2">
                  <input
                    type="text"
                    value={day.dayName}
                    onChange={e => setDay(index, 'dayName', e.target.value)}
                    required
                    placeholder="e.g. Chest & Triceps"
                    className="w-full bg-white border border-zinc-200 rounded-lg px-3 py-2 text-sm placeholder:text-zinc-400 focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 transition-all"
                  />
                  <textarea
                    value={day.workout}
                    onChange={e => setDay(index, 'workout', e.target.value)}
                    required
                    rows={3}
                    placeholder="e.g. Bench Press 4x10, Tricep Dips 3x12..."
                    className="w-full bg-white border border-zinc-200 rounded-lg px-3 py-2 text-sm placeholder:text-zinc-400 focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 transition-all resize-none"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <Textarea label="General Notes (optional)" name="generalNotes" value={formData.generalNotes} onChange={set} rows={2} placeholder="Any overall instructions or tips..." />

        <div className="flex gap-3 pt-2">
          <Button type="button" variant="secondary" className="flex-1" onClick={onClose}>Cancel</Button>
          <Button type="submit" className="flex-1" disabled={loading}>
            {loading ? 'Saving...' : editData ? 'Update Plan' : 'Create Plan'}
          </Button>
        </div>
      </form>
    </FormModal>
  )
}

export default WorkoutPlanForm