import { useState } from 'react'
import api from '../../api/axios'
import { FormModal, Input, Select, Textarea, Button, ErrorBanner } from '../../components/ui'

function TrainerForm({ onClose, onSuccess, editData }) {
  const [formData, setFormData] = useState({
    name: editData?.userId?.name || '',
    email: editData?.userId?.email || '',
    // In edit mode password starts empty — only sent if admin types something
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

  const set = (e) => setFormData({ ...formData, [e.target.name]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const toArray = (str) => str.split(',').map(s => s.trim()).filter(Boolean)
      if (editData) {
        // Build the patch payload
        // name and email always included
        // password only included if admin actually typed something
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
        // Only add password to payload if it was filled in
        if (formData.password) {
          payload.password = formData.password
        }
        await api.patch(`/trainers/${editData._id}`, payload)
      } else {
        await api.post('/trainers', {
          ...formData,
          specialization: toArray(formData.specialization),
          certifications: toArray(formData.certifications),
        })
      }
      onSuccess()
      onClose()
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  return (
    <FormModal title={editData ? 'Edit Trainer' : 'Add Trainer'} onClose={onClose}>
      {error && <ErrorBanner message={error} />}
      <form onSubmit={handleSubmit} className="space-y-4">

        {/* Name and email shown in both create and edit mode */}
        <Input label="Full Name" name="name" value={formData.name} onChange={set} required placeholder="Jane Doe" />
        <Input label="Email" type="email" name="email" value={formData.email} onChange={set} required placeholder="jane@gym.com" />

        {/* Password — required on create, optional on edit */}
        <div>
          <Input
            label={editData ? 'New Password (leave blank to keep current)' : 'Password'}
            type="password"
            name="password"
            value={formData.password}
            onChange={set}
            required={!editData}
            placeholder="••••••••"
          />
        </div>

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
  )
}

export default TrainerForm