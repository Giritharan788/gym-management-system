// gym-frontend/src/pages/attendance/AttendancePage.jsx

import { useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import TodayAttendance from './TodayAttendance.jsx'
import AttendanceHistory from './AttendanceHistory.jsx'

function TabButton({ label, isActive, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`px-5 py-2 text-sm font-semibold rounded-full transition-all duration-150
        ${isActive
          ? 'bg-[#000000] text-white border border-[#000000]  shadow-sm'
          : 'text-[#6B7280] hover:text-[#000000] hover:bg-[#F8F9FA]'
        }`}
    >
      {label}
    </button>
  )
}

function AttendancePage() {
  const [activeTab, setActiveTab] = useState('today')
  const { user } = useAuth()
  const isAdmin = user?.role === 'admin'

  return (
    <div>
      {/* Page header */}
      <div className="mb-6">
        <h1 className="text-2xl font-black text-[#000000] tracking-tight">
          Attendance
        </h1>
        <p className="text-sm font-medium text-[#6B7280] mt-0.5">
          {isAdmin
            ? 'Track member check-ins and check-outs'
            : "View your members' attendance"}
        </p>
      </div>

      {/* Tab bar */}
      <div className="flex items-center gap-1 mb-6 bg-[#F8F9FA] rounded-full p-1 w-fit">
        <TabButton
          label="Today"
          isActive={activeTab === 'today'}
          onClick={() => setActiveTab('today')}
        />
        <TabButton
          label="History"
          isActive={activeTab === 'history'}
          onClick={() => setActiveTab('history')}
        />
      </div>

      {/* Conditional rendering — only one tab renders at a time */}
      {activeTab === 'today'   && <TodayAttendance />}
      {activeTab === 'history' && <AttendanceHistory />}
    </div>
  )
}

export default AttendancePage