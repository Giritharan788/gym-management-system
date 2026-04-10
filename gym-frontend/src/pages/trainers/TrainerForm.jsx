import { useState } from 'react'
import api from '../../api/axios'
import { FormModal, Input, Select, Textarea, Button, ErrorBanner, Toast } from '../../components/ui'
import PasswordInput from '../../components/ui/PasswordInput'

function TrainerForm({ onClose, onSuccess, editData }) {
  const [formData, setFormData] = useState({
    name: editData?.userId?.name || '',
    email: editData?.userId?.email || '',
    password: '',
    specialization: editData?.specialization?.join(', ') || '',
    certifications: editData?.certifications?.join(', ') || '',
    experience: editData?.experience || '',
    bio: editData?.bio || '',
    employmentType: editData?.employmentType || 'full-time',
    salary: editData?.salary || '',
    maxMembers: editData?.maxMembers || 20,
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [toast, setToast] = useState(null)
  const [createdTrainer, setCreatedTrainer] = useState(null)

  const set = (e) => setFormData({ ...formData, [e.target.name]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const toArray = (str) => str.split(',').map(s => s.trim()).filter(Boolean)
      if (editData) {
        const payload = {
          name: formData.name,
          email: formData.email,
          specialization: toArray(formData.specialization),
          certifications: toArray(formData.certifications),
          experience: formData.experience,
          bio: formData.bio,
          employmentType: formData.employmentType,
          salary: formData.salary,
          maxMembers: formData.maxMembers,
        }
        if (formData.password) {
          payload.password = formData.password
        }
        await api.patch(`/trainers/${editData._id}`, payload)
        onSuccess()
        onClose()
      } else {
        const res = await api.post('/trainers', {
          ...formData,
          specialization: toArray(formData.specialization),
          certifications: toArray(formData.certifications),
        })
        setCreatedTrainer(res.data.data.trainer)
        onSuccess()
      }
    } catch (err) {
      if (err.response?.data?.isDemo) {
        setToast({ message: err.response?.data?.message, type: 'demo' })
      } else {
        setError(err.response?.data?.message || 'Something went wrong')
      }
    } finally {
      setLoading(false)
    }
  }

  if (createdTrainer) {
    return (
      <FormModal title="Trainer Created" onClose={onClose}>
        <div className="text-center py-4">
          <div className="w-14 h-14 bg-[#F0FDF4] border border-[#BBF7D0] rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-2xl">✅</span>
          </div>
          <h3 className="text-lg font-bold text-[#000000]">{createdTrainer.userId?.name}</h3>
          <p className="text-sm text-[#6B7280] font-medium mt-0.5">{createdTrainer.userId?.email}</p>

          <div className="mt-6 bg-[#000000] text-white border border-[#000000] rounded-2xl p-5">
            <p className="text-[10px] font-bold text-white/50 uppercase tracking-widest mb-2">
              Reception Trainer Code
            </p>
            <p className="text-5xl font-black text-white tracking-widest">
              {createdTrainer.trainerCode ?? '—'}
            </p>
            <p className="text-xs text-white/60 font-medium mt-2">
              Share this code with the trainer for reception check-in
            </p>
          </div>

          <Button className="mt-6 w-full" onClick={onClose}>Done</Button>
        </div>
      </FormModal>
    )
  }

  return (
    <>
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      <FormModal title={editData ? 'Edit Trainer' : 'Add Trainer'} onClose={onClose}>
        {error && <ErrorBanner message={error} />}
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input label="Full Name" name="name" value={formData.name} onChange={set} required placeholder="Jane Doe" />
        <Input label="Email" type="email" name="email" value={formData.email} onChange={set} required placeholder="jane@gym.com" />

        <PasswordInput
          label={editData ? 'New Password (leave blank to keep current)' : 'Password'}
          name="password"
          value={formData.password}
          onChange={set}
          required={!editData}
          placeholder="••••••••"
        />

        <Input label="Specialization (comma separated)" name="specialization" value={formData.specialization} onChange={set} required placeholder="Weight Training, Yoga" />
        <Input label="Certifications (comma separated)" name="certifications" value={formData.certifications} onChange={set} placeholder="ACE, NASM" />

        <div className="grid grid-cols-2 gap-4">
          <Input label="Experience (years)" type="number" name="experience" value={formData.experience} onChange={set} placeholder="5" />
          <Input label="Max Members" type="number" name="maxMembers" value={formData.maxMembers} onChange={set} />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Select label="Employment Type" name="employmentType" value={formData.employmentType} onChange={set}>
            <option value="full-time">Full Time</option>
            <option value="part-time">Part Time</option>
            <option value="contract">Contract</option>
          </Select>
          <Input label="Salary (Rupees)" type="number" name="salary" value={formData.salary} onChange={set} placeholder="30000" />
        </div>

        <Textarea label="Bio" name="bio" value={formData.bio} onChange={set} rows={3} placeholder="Brief bio..." />

        <div className="flex gap-3 pt-2">
          <Button type="button" variant="secondary" className="flex-1" onClick={onClose}>Cancel</Button>
          <Button type="submit" className="flex-1" disabled={loading}>
            {loading ? 'Saving...' : editData ? 'Update' : 'Create'}
          </Button>
        </div>
      </form>
    </FormModal>
    </>
  )
}

export default TrainerForm