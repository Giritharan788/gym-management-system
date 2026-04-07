import { Outlet } from 'react-router-dom'
import { SidebarProvider, useSidebar } from '../../context/SidebarContext'
import Sidebar from './Sidebar'
import Navbar from './Navbar'
import PushNotificationBanner from './PushNotificationBanner'

function LayoutContent() {
  const { isOpen } = useSidebar()

  return (
    <div
      className="min-h-screen transition-colors duration-200 flex flex-col"
      style={{ backgroundColor: 'var(--bg-surface-sub)' }}
    >
      <Sidebar />

      {/* Main content — shifts right when sidebar is open on desktop */}
      <div
        className={`flex flex-col flex-1 transition-all duration-300 ease-in-out ${
          isOpen ? 'lg:ml-64' : 'lg:ml-0'
        }`}
      >
        <Navbar />
        <PushNotificationBanner />
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

function DashboardLayout() {
  return (
    <SidebarProvider>
      <LayoutContent />
    </SidebarProvider>
  )
}

export default DashboardLayout