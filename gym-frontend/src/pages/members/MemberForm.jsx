import { useState } from 'react'
import api from '../../api/axios'
import { FormModal, Input, Select, Button, ErrorBanner } from '../../components/ui'

// Calculates subscription end date based on membership type, starting from today
function calculateEndDate(type) {
  const date = new Date()
  if (type === 'monthly')   date.setMonth(date.getMonth() + 1)
  if (type === 'quarterly') date.setMonth(date.getMonth() + 3)
  if (type === 'yearly')    date.setFullYear(date.getFullYear() + 1)
  return date.toISOString().split('T')[0]
}

function MemberForm({ onClose, onSuccess, editData }) {
  const [formData, setFormData] = useState({
    name: editData?.userId?.name || '',
    email: editData?.userId?.email || '',
    password: '',
    membershipType: editData?.membershipType || 'monthly',
    // New — track membership status in edit mode
    membershipStatus: editData?.membershipStatus || 'active',
    subscriptionEnd: editData?.subscriptionEnd
      ? new Date(editData.subscriptionEnd).toISOString().split('T')[0]
      : calculateEndDate('monthly'),
    height: editData?.height || '',
    initialWeight: editData?.initialWeight || '',
    bloodGroup: editData?.bloodGroup || '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [createdMember, setCreatedMember] = useState(null)

  const set = (e) => {
    const { name, value } = e.target
    // When membership type changes, auto-recalculate the end date
    if (name === 'membershipType') {
      setFormData(prev => ({
        ...prev,
        membershipType: value,
        subscriptionEnd: calculateEndDate(value)
      }))
    } else {
      setFormData(prev => ({ ...prev, [name]: value }))
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      if (editData) {
        await api.patch(`/members/${editData._id}`, {
          membershipType: formData.membershipType,
          membershipStatus: formData.membershipStatus,
          // If admin is setting status to active, recalculate dates from today
          // If paused or expired, we don't touch the dates
          ...(formData.membershipStatus === 'active' && {
            subscriptionStart: new Date(),
            subscriptionEnd: calculateEndDate(formData.membershipType),
          }),
          height: formData.height,
          initialWeight: formData.initialWeight,
          bloodGroup: formData.bloodGroup,
        })
        onSuccess()
        onClose()
      } else {
        const res = await api.post('/members', formData)
        setCreatedMember(res.data.data.member)
        onSuccess()
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  // ── Success screen after member creation ──────────────────────────────────
  if (createdMember) {
    return (
      <FormModal title="Member Created" onClose={onClose}>
        <div className="text-center py-4">
          <div className="w-14 h-14 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-2xl">✅</span>
          </div>
          <h3 className="text-lg font-black text-zinc-900">{createdMember.userId?.name}</h3>
          <p className="text-sm text-zinc-500 font-medium mt-0.5">{createdMember.userId?.email}</p>

          <div className="mt-6 bg-indigo-50 border-2 border-indigo-200 rounded-2xl p-5">
            <p className="text-xs font-bold text-indigo-500 uppercase tracking-widest mb-2">
              Kiosk Member Code
            </p>
            <p className="text-5xl font-black text-indigo-700 tracking-widest">
              {createdMember.memberCode ?? '—'}
            </p>
            <p className="text-xs text-indigo-400 font-medium mt-2">
              Share this code with the member for kiosk check-in
            </p>
          </div>

          <Button className="mt-6 w-full" onClick={onClose}>Done</Button>
        </div>
      </FormModal>
    )
  }

  // ── Default form ──────────────────────────────────────────────────────────
  return (
    <FormModal title={editData ? 'Edit Member' : 'Add Member'} onClose={onClose}>
      {error && <ErrorBanner message={error} />}
      <form onSubmit={handleSubmit} className="space-y-4">
        {!editData && (
          <>
            <Input label="Full Name" name="name" value={formData.name} onChange={set} required placeholder="John Doe" />
            <Input label="Email" type="email" name="email" value={formData.email} onChange={set} required placeholder="john@example.com" />
            <Input label="Password" type="password" name="password" value={formData.password} onChange={set} required placeholder="••••••••" />
          </>
        )}

        {/* Status dropdown — only shown in edit mode */}
        {editData && (
          <Select label="Membership Status" name="membershipStatus" value={formData.membershipStatus} onChange={set}>
            <option value="active">Active</option>
            <option value="paused">Paused</option>
            <option value="expired">Expired</option>
          </Select>
        )}

        <Select label="Membership Type" name="membershipType" value={formData.membershipType} onChange={set}>
          <option value="monthly">Monthly</option>
          <option value="quarterly">Quarterly</option>
          <option value="yearly">Yearly</option>
        </Select>

        {/* Only show the new end date preview when creating OR when reactivating */}
        {(!editData || formData.membershipStatus === 'active') && (
          <div className="bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3">
            <p className="text-xs font-bold text-zinc-500 uppercase tracking-wide mb-0.5">
              {editData ? 'New Subscription End Date' : 'Subscription End Date'}
            </p>
            <p className="text-sm font-semibold text-zinc-900">
              {new Date(calculateEndDate(formData.membershipType)).toLocaleDateString('en-GB', {
                year: 'numeric', month: 'long', day: 'numeric'
              })}
            </p>
            <p className="text-xs text-zinc-500 mt-0.5">Auto-calculated from today</p>
          </div>
        )}

        <div className="grid grid-cols-2 gap-4">
          <Input label="Height (cm)" type="number" name="height" value={formData.height} onChange={set} placeholder="170" />
          <Input label="Weight (kg)" type="number" name="initialWeight" value={formData.initialWeight} onChange={set} placeholder="70" />
        </div>

        <Select label="Blood Group" name="bloodGroup" value={formData.bloodGroup} onChange={set}>
          <option value="">Select</option>
          {['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'].map(bg => (
            <option key={bg} value={bg}>{bg}</option>
          ))}
        </Select>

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

export default MemberForm