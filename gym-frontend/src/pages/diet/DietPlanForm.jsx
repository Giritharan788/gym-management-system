import { useState, useEffect } from 'react'
import api from '../../api/axios'
import { FormModal, Input, Select, Textarea, Button, ErrorBanner, Toast } from '../../components/ui'

// ── INDIAN MEAL PLAN TEMPLATES ──────────────────────────────────────
const VEG_TEMPLATE = [
  { dayNumber: 1, dayName: 'Monday', meals: { breakfast: '2 Idli + Sambar + Coconut Chutney\n1 glass Milk', midMorning: '1 Banana + 10 Almonds', lunch: '2 Roti + Dal Fry + Mixed Veg Sabzi\nRice + Curd + Salad', evening: 'Green Tea + 2 Wheat Biscuits', dinner: '2 Roti + Paneer Bhurji\n1 bowl Salad' }},
  { dayNumber: 2, dayName: 'Tuesday', meals: { breakfast: 'Poha with Peanuts + Lemon\n1 glass Buttermilk', midMorning: '1 Apple + 5 Walnuts', lunch: '2 Roti + Rajma + Rice\nCurd + Cucumber Raita', evening: 'Sprouts Chaat + Lime Juice', dinner: '2 Roti + Lauki Sabzi\nDal Tadka' }},
  { dayNumber: 3, dayName: 'Wednesday', meals: { breakfast: 'Moong Dal Cheela (2) + Green Chutney\n1 glass Milk', midMorning: '1 Orange + Mixed Seeds', lunch: '2 Roti + Chole + Rice\nOnion Salad + Pickle', evening: 'Roasted Chana + Green Tea', dinner: '2 Roti + Palak Paneer\n1 bowl Salad' }},
  { dayNumber: 4, dayName: 'Thursday', meals: { breakfast: 'Upma with Vegetables\n1 glass Milk + 1 Banana', midMorning: 'Fruit Chaat (Seasonal)', lunch: '2 Roti + Aloo Gobi + Dal\nRice + Curd', evening: 'Masala Buttermilk + 2 Khakhra', dinner: '2 Roti + Mixed Veg Curry\nSalad' }},
  { dayNumber: 5, dayName: 'Friday', meals: { breakfast: '2 Besan Cheela + Curd\n1 glass Juice', midMorning: '1 Pear + 10 Cashews', lunch: '2 Roti + Kadhi Pakora + Rice\nSalad + Papad', evening: 'Green Tea + Makhana (Fox Nuts)', dinner: '2 Roti + Baingan Bharta\nDal + Salad' }},
  { dayNumber: 6, dayName: 'Saturday', meals: { breakfast: 'Aloo Paratha (2) + Curd\n1 glass Lassi', midMorning: 'Coconut Water + Dates (3)', lunch: '2 Roti + Chana Dal + Rice\nBhindi Fry + Raita', evening: 'Roasted Peanuts + Lime Soda', dinner: '2 Roti + Matar Paneer\nSalad' }},
  { dayNumber: 7, dayName: 'Sunday', meals: { breakfast: 'Dosa (2) + Sambar + Chutney\n1 glass Milk', midMorning: '1 Mango/Seasonal Fruit + Nuts', lunch: 'Veg Biryani + Raita\nDal + Salad + Papad', evening: 'Masala Chai + Besan Ladoo (1)', dinner: '2 Roti + Mushroom Curry\nSoup + Salad' }}
]

const NONVEG_TEMPLATE = [
  { dayNumber: 1, dayName: 'Monday', meals: { breakfast: '3 Egg Whites Omelette + 2 Toast\n1 glass Milk', midMorning: '1 Banana + 10 Almonds', lunch: '2 Roti + Chicken Curry + Rice\nSalad + Curd', evening: 'Green Tea + Boiled Egg (1)', dinner: '2 Roti + Grilled Fish\n1 bowl Salad' }},
  { dayNumber: 2, dayName: 'Tuesday', meals: { breakfast: 'Poha with Peanuts + 2 Boiled Eggs\n1 glass Buttermilk', midMorning: '1 Apple + Protein Shake', lunch: '2 Roti + Egg Curry + Rice\nDal + Raita', evening: 'Sprouts + Chicken Tikka (2 pcs)', dinner: '2 Roti + Keema Matar\nSalad' }},
  { dayNumber: 3, dayName: 'Wednesday', meals: { breakfast: 'Moong Dal Cheela (2) + 1 Boiled Egg\n1 glass Milk', midMorning: '1 Orange + Mixed Seeds', lunch: '2 Roti + Fish Curry + Rice\nSalad + Dal', evening: 'Green Tea + Roasted Chana', dinner: '2 Roti + Chicken Bhurji\n1 bowl Salad' }},
  { dayNumber: 4, dayName: 'Thursday', meals: { breakfast: 'Egg Bhurji (3 eggs) + 2 Toast\n1 glass Juice', midMorning: 'Fruit Chaat + 5 Walnuts', lunch: '2 Roti + Mutton Curry + Rice\nCurd + Onion Salad', evening: 'Protein Bar + Lime Juice', dinner: '2 Roti + Tandoori Chicken\nSoup + Salad' }},
  { dayNumber: 5, dayName: 'Friday', meals: { breakfast: '2 Besan Cheela + Egg White Omelette\n1 glass Milk', midMorning: '1 Pear + 10 Cashews', lunch: '2 Roti + Fish Fry + Dal + Rice\nSalad + Papad', evening: 'Green Tea + Boiled Eggs (2)', dinner: '2 Roti + Chicken Palak\nSalad' }},
  { dayNumber: 6, dayName: 'Saturday', meals: { breakfast: 'Paratha (2) + Curd + 2 Boiled Eggs\n1 glass Lassi', midMorning: 'Coconut Water + Dates (3)', lunch: 'Chicken Biryani + Raita\nSalad + Shorba', evening: 'Grilled Chicken Strips + Lime Soda', dinner: '2 Roti + Egg Curry\nSalad' }},
  { dayNumber: 7, dayName: 'Sunday', meals: { breakfast: 'Dosa (2) + Sambar + Egg Bhurji\n1 glass Milk', midMorning: '1 Mango/Seasonal Fruit + Nuts', lunch: 'Mutton Biryani + Raita\nSalad + Shorba', evening: 'Masala Chai + Chicken Momos (4)', dinner: 'Grilled Fish + Soup\n1 bowl Salad' }}
]

function DietPlanForm({ onClose, onSuccess, editData, members }) {
  const [planName, setPlanName] = useState('')
  const [memberId, setMemberId] = useState('')
  const [dietType, setDietType] = useState('')
  const [generalNotes, setGeneralNotes] = useState('')
  const [days, setDays] = useState(
    Array.from({ length: 7 }, (_, i) => ({
      dayNumber: i + 1,
      dayName: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][i],
      meals: { breakfast: '', midMorning: '', lunch: '', evening: '', dinner: '' }
    }))
  )
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [toast, setToast] = useState(null)
  const [activeDay, setActiveDay] = useState(1)

  useEffect(() => {
    if (editData) {
      setPlanName(editData.planName || '')
      setMemberId(editData.memberId?._id || '')
      setDietType(editData.dietType || '')
      setGeneralNotes(editData.generalNotes || '')
      if (editData.days) setDays(editData.days)
    }
  }, [editData])

  const loadTemplate = (template, type) => {
    setDays(template.map(t => ({ ...t })))
    setDietType(type)
  }

  const updateMeal = (dayIndex, mealKey, value) => {
    const updated = [...days]
    updated[dayIndex] = {
      ...updated[dayIndex],
      meals: { ...updated[dayIndex].meals, [mealKey]: value }
    }
    setDays(updated)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const payload = { memberId, planName, dietType, days, generalNotes }
      if (editData) {
        await api.patch(`/diet-plans/${editData._id}`, payload)
      } else {
        await api.post('/diet-plans', payload)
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

  const currentDay = days[activeDay - 1]

  return (
    <>
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      <FormModal title={editData ? 'Edit Diet Plan' : 'Create Diet Plan'} onClose={onClose} wide>
        {error && <ErrorBanner message={error} />}
      <form onSubmit={handleSubmit} className="space-y-4">

        <div className="grid grid-cols-2 gap-4">
          {!editData && (
            <Select label="Member" name="memberId" value={memberId} onChange={e => setMemberId(e.target.value)} required>
              <option value="">Select a member</option>
              {members.map(m => <option key={m._id} value={m._id}>{m.userId?.name}</option>)}
            </Select>
          )}
          <Input label="Plan Name" value={planName} onChange={e => setPlanName(e.target.value)} required placeholder="e.g. Weight Loss Diet" />
        </div>

        <Select label="Diet Type" name="dietType" value={dietType} onChange={e => setDietType(e.target.value)} required>
          <option value="">Select diet type</option>
          <option value="veg">🥬 Vegetarian</option>
          <option value="nonveg">🍗 Non-Vegetarian</option>
        </Select>

        {/* Template Buttons */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-[#6B7280] uppercase">Load Template:</span>
          <button type="button" onClick={() => loadTemplate(VEG_TEMPLATE, 'veg')}
            className="text-xs font-semibold px-3 py-1.5 rounded-full border border-[#E5E7EB] bg-[#F8F9FA] text-[#000000] hover:bg-[#F0FDF4] transition-all">
            🥬 Vegetarian
          </button>
          <button type="button" onClick={() => loadTemplate(NONVEG_TEMPLATE, 'nonveg')}
            className="text-xs font-semibold px-3 py-1.5 rounded-full border border-[#E5E7EB] bg-[#F8F9FA] text-[#000000] hover:bg-[#FEF2F2] transition-all">
            🍗 Non-Vegetarian
          </button>
        </div>

        {/* Day Tabs */}
        <div className="flex gap-1 overflow-x-auto pb-1">
          {days.map((day) => (
            <button
              key={day.dayNumber}
              type="button"
              onClick={() => setActiveDay(day.dayNumber)}
              className={`px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                activeDay === day.dayNumber
                  ? 'bg-[#000000] text-white border border-[#000000] '
                  : 'bg-[#F8F9FA] text-[#6B7280] hover:bg-[#F1F3F5]'
              }`}
            >
              {day.dayName.substring(0, 3)}
            </button>
          ))}
        </div>

        {/* Active Day's Meals */}
        {currentDay && (
          <div className="space-y-3 bg-[#F8F9FA] rounded-xl p-4 border border-[#E5E7EB]">
            <p className="text-xs font-bold text-[#6B7280] uppercase">
              Day {currentDay.dayNumber} — {currentDay.dayName}
            </p>
            {[
              ['breakfast', '🌅 Breakfast'],
              ['midMorning', '🍎 Mid-Morning Snack'],
              ['lunch', '🍛 Lunch'],
              ['evening', '☕ Evening Snack'],
              ['dinner', '🌙 Dinner']
            ].map(([key, label]) => (
              <Textarea
                key={key}
                label={label}
                value={currentDay.meals[key]}
                onChange={e => updateMeal(activeDay - 1, key, e.target.value)}
                rows={2}
                placeholder={`Enter ${label.split(' ').slice(1).join(' ').toLowerCase()}...`}
              />
            ))}
          </div>
        )}

        <Textarea label="General Notes (optional)" value={generalNotes} onChange={e => setGeneralNotes(e.target.value)} rows={2} placeholder="Drink 3-4 liters of water daily..." />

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

export default DietPlanForm
