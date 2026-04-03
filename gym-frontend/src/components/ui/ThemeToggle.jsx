import { useTheme } from '../../context/ThemeContext'
import { Sun, Moon } from 'lucide-react'

export default function ThemeToggle({ className = '' }) {
  const { theme, toggleTheme } = useTheme()

  return (
    <button
      onClick={toggleTheme}
      className={`relative w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-200
        bg-transparent border border-[#E5E7EB] hover:border-[#9CA3AF] hover:bg-[#F8F9FA]
        dark:border-[#333333] dark:hover:border-[#555555] dark:hover:bg-[#1a1a1a]
        text-[#6B7280] hover:text-[#000000] dark:text-[#888888] dark:hover:text-[#FFFFFF]
        ${className}`}
      aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
      title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
    >
      {theme === 'dark' ? (
        <Sun size={16} className="transition-transform duration-200" />
      ) : (
        <Moon size={16} className="transition-transform duration-200" />
      )}
    </button>
  )
}
