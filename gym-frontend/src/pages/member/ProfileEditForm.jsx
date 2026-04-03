import { useState, useEffect } from 'react'
import api from '../../api/axios'
import { FormModal, Input, Select, Button, ErrorBanner } from '../../components/ui'

function ProfileEditForm({ onClose, onSuccess, profile }) {
  const [formData, setFormData] = useState({
    height: '',
    bloodGroup: '',
    medicalConditions: '',
    emergencyName: '',
    emergencyPhone: '',
    emergencyRelationship: ''
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (profile) {
      setFormData({
        height: profile.height || '',
        bloodGroup: profile.bloodGroup || '',
        medicalConditions: (profile.medicalConditions || []).join(', '),
        emergencyName: profile.emergencyContact?.name || '',
        emergencyPhone: profile.emergencyContact?.phone || '',
        emergencyRelationship: profile.emergencyContact?.relationship || ''
      })
    }
  }, [profile])

  const set = (e) => setFormData({ ...formData, [e.target.name]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      await api.patch('/members/me', {
        height: formData.height ? Number(formData.height) : undefined,
        bloodGroup: formData.bloodGroup || undefined,
        medicalConditions: formData.medicalConditions
          ? formData.medicalConditions.split(',').map(s => s.trim()).filter(Boolean)
          : [],
        emergencyContact: {
          name: formData.emergencyName,
          phone: formData.emergencyPhone,
          relationship: formData.emergencyRelationship
        }
      })
      onSuccess()
      onClose()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update profile')
    } finally { setLoading(false) }
  }

  return (
    <FormModal title="Edit My Profile" onClose={onClose}>
      {error && <ErrorBanner message={error} />}
      <form onSubmit={handleSubmit} className="space-y-4">

        <div className="grid grid-cols-2 gap-4">
          <Input label="Height (cm)" type="number" name="height" value={formData.height} onChange={set} placeholder="175" />
          <Select label="Blood Group" name="bloodGroup" value={formData.bloodGroup} onChange={set}>
            <option value="">Select</option>
            {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(bg =>
              <option key={bg} value={bg}>{bg}</option>
            )}
          </Select>
        </div>

        <Input
          label="Medical Conditions"
          name="medicalConditions"
          value={formData.medicalConditions}
          onChange={set}
          placeholder="e.g. Asthma, Knee injury (comma-separated)"
        />

        <div>
          <p className="text-xs font-bold text-[#6B7280] uppercase tracking-wider mb-3">Emergency Contact</p>
          <div className="grid grid-cols-3 gap-3">
            <Input label="Name" name="emergencyName" value={formData.emergencyName} onChange={set} placeholder="John Doe" />
            <Input label="Phone" name="emergencyPhone" value={formData.emergencyPhone} onChange={set} placeholder="+91 98765 43210" />
            <Input label="Relationship" name="emergencyRelationship" value={formData.emergencyRelationship} onChange={set} placeholder="Father" />
          </div>
        </div>

        <div className="flex gap-3 pt-2">
          <Button type="button" variant="secondary" className="flex-1" onClick={onClose}>Cancel</Button>
          <Button type="submit" className="flex-1" disabled={loading}>
            {loading ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      </form>
    </FormModal>
  )
}

export default ProfileEditForm
