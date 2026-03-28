// gym-frontend/src/pages/attendance/AttendancePage.jsx

import { useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import TodayAttendance from './TodayAttendance.jsx'
import AttendanceHistory from './AttendanceHistory.jsx'

// ─── CONCEPT: Tab Button Component ───────────────────────────────────────────
// Instead of repeating the same button styles twice, we make a small reusable
// TabButton component right inside this file (no need for a separate file
// since it's only used here).
//
// Props explained:
//   label     → the text shown on the button ("Today", "History")
//   isActive  → boolean — is this the currently selected tab?
//   onClick   → function to call when this tab is clicked
function TabButton({ label, isActive, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`px-5 py-2 text-sm font-semibold rounded-full transition-all duration-150
        ${isActive
          ? 'bg-indigo-600 text-white shadow-sm'       // active state
          : 'text-zinc-500 hover:text-zinc-800 hover:bg-zinc-100' // inactive state
        }`}
    >
      {label}
    </button>
  )
}

// ─── MAIN PAGE COMPONENT ─────────────────────────────────────────────────────
// This component's only job is:
//   1. Track which tab is active (state)
//   2. Render the tab buttons
//   3. Render the correct child component based on active tab
//
// It does NOT fetch any data — that's each child component's responsibility.
function AttendancePage() {
  // 'today' is the default tab when the page first loads
  const [activeTab, setActiveTab] = useState('today')
  const { user } = useAuth()
  const isAdmin = user?.role === 'admin'

  return (
    <div>
      {/* Page header */}
      <div className="mb-6">
        <h1 className="text-2xl font-black text-zinc-900 tracking-tight">
          Attendance
        </h1>
        <p className="text-sm font-medium text-zinc-500 mt-0.5">
          {isAdmin
            ? 'Track member check-ins and check-outs'
            : "View your members' attendance"}
        </p>
      </div>

      {/* Tab bar */}
      {/* CONCEPT: This is a controlled UI — the buttons don't navigate to
          a new URL, they just change local state, which re-renders the
          correct child component below. */}
      <div className="flex items-center gap-1 mb-6 bg-zinc-100 rounded-full p-1 w-fit">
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