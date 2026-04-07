import { useState, useEffect } from 'react'
import api from '../../api/axios'
import { useAuth } from '../../context/AuthContext'
import { FormModal, Input, Textarea, Button, ErrorBanner, Toast } from '../../components/ui'

function ProgressForm({ onClose, onSuccess, editData, members, myMemberId }) {
  const { user } = useAuth()
  const role = user?.role

  const [formData, setFormData] = useState({
    memberId: '',
    date: new Date().toISOString().split('T')[0],
    weight: '',
    measurements: { chest: '', waist: '', hips: '', biceps: '', thighs: '', calves: '' },
    memberNotes: ''
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [toast, setToast] = useState(null)

  useEffect(() => {
    if (editData) {
      setFormData({
        memberId: editData.memberId?._id || '',
        date: new Date(editData.date).toISOString().split('T')[0],
        weight: editData.weight || '',
        measurements: {
          chest: editData.measurements?.chest || '',
          waist: editData.measurements?.waist || '',
          hips: editData.measurements?.hips || '',
          biceps: editData.measurements?.biceps || '',
          thighs: editData.measurements?.thighs || '',
          calves: editData.measurements?.calves || '',
        },
        memberNotes: editData.memberNotes || ''
      })
    } else if (role === 'member' && myMemberId) {
      // Auto-set the member's own ID — they can only log for themselves
      setFormData(prev => ({ ...prev, memberId: myMemberId }))
    }
  }, [editData, myMemberId])

  const set = (e) => setFormData({ ...formData, [e.target.name]: e.target.value })
  const setMeasurement = (e) => setFormData({
    ...formData,
    measurements: { ...formData.measurements, [e.target.name]: e.target.value }
  })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const payload = {
        ...formData,
        measurements: Object.fromEntries(
          Object.entries(formData.measurements).filter(([_, v]) => v !== '')
        )
      }
      if (editData) {
        await api.patch(`/progress/${editData._id}`, payload)
      } else {
        await api.post('/progress', payload)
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

  return (
    <>
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      <FormModal title={editData ? 'Edit Progress Log' : 'Log My Progress'} onClose={onClose}>
        {error && <ErrorBanner message={error} />}
      <form onSubmit={handleSubmit} className="space-y-4">

        <div className="grid grid-cols-2 gap-4">
          <Input label="Date" type="date" name="date" value={formData.date} onChange={set} required />
          <Input label="Weight (kg)" type="number" name="weight" value={formData.weight} onChange={set} required step="0.1" placeholder="72.5" />
        </div>

        <div>
          <p className="text-xs font-medium text-[#6B7280] uppercase tracking-wide mb-3">Body Measurements (cm) — optional</p>
          <div className="grid grid-cols-3 gap-3">
            {['chest', 'waist', 'hips', 'biceps', 'thighs', 'calves'].map(field => (
              <Input key={field} label={field} type="number" name={field} value={formData.measurements[field]} onChange={setMeasurement} step="0.1" placeholder="—" />
            ))}
          </div>
        </div>

        <Textarea label="Notes" name="memberNotes" value={formData.memberNotes} onChange={set} rows={3} placeholder="How are you feeling? Any observations..." />

        <div className="flex gap-3 pt-2">
          <Button type="button" variant="secondary" className="flex-1" onClick={onClose}>Cancel</Button>
          <Button type="submit" className="flex-1" disabled={loading}>
            {loading ? 'Saving...' : editData ? 'Update Log' : 'Save Log'}
          </Button>
        </div>
      </form>
    </FormModal>
    </>
  )
}

export default ProgressForm