import { useState, useEffect } from 'react'
import api from '../../api/axios'
import { FormModal, Input, Select, Textarea, Button, ErrorBanner, Toast } from '../../components/ui'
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
  const [toast, setToast] = useState(null)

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
      if (err.response?.data?.isDemo) {
        setToast({ message: err.response?.data?.message, type: 'demo' })
      } else {
        setError(err.response?.data?.message || 'Something went wrong')
      }
    } finally { setLoading(false) }
  }

  const inputClass = "w-full bg-white border border-[#E5E7EB] rounded-lg px-3 py-2 text-sm text-[#000000] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 transition-all"

  return (
    <>
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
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
            <p className="text-xs font-medium text-[#6B7280] uppercase tracking-wide">Workout Days</p>
            {formData.days.length < 7 && (
              <button type="button" onClick={addDay} className="flex items-center gap-1 text-xs font-medium text-[#000000] hover:text-[#6B7280] transition-colors">
                <Plus size={12} /> Add Day
              </button>
            )}
          </div>
          <div className="space-y-3">
            {formData.days.map((day, index) => (
              <div key={index} className="bg-[#F8F9FA] rounded-xl p-4 border border-[#E5E7EB]">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold text-[#6B7280] uppercase tracking-widest">Day {day.dayNumber}</span>
                  {formData.days.length > 1 && (
                    <button type="button" onClick={() => removeDay(index)} className="text-[#6B7280] hover:text-[#000000] transition-colors">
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
                    className={inputClass}
                  />
                  <textarea
                    value={day.workout}
                    onChange={e => setDay(index, 'workout', e.target.value)}
                    required
                    rows={3}
                    placeholder="e.g. Bench Press 4x10, Tricep Dips 3x12..."
                    className={`${inputClass} resize-none`}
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
    </>
  )
}

export default WorkoutPlanForm