import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'

export default function PasswordInput({ label, error, className = '', ...props }) {
  const [show, setShow] = useState(false)

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label className="text-xs font-semibold text-[#6B7280] uppercase tracking-wide">
          {label}
        </label>
      )}
      <div className="relative">
        <input
          {...props}
          type={show ? 'text' : 'password'}
          className={`w-full bg-white border border-[#E5E7EB] rounded-xl px-3.5 py-2.5 pr-11 text-sm text-[#000000] placeholder:text-[#9CA3AF]
            focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 transition-all duration-150 ${className}`}
        />
        <button
          type="button"
          onClick={() => setShow(!show)}
          tabIndex={-1}
          className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center justify-center w-8 h-8 rounded-lg text-[#9CA3AF] hover:text-[#6B7280] hover:bg-[#F8F9FA] transition-all duration-150"
          aria-label={show ? 'Hide password' : 'Show password'}
        >
          {show ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
      {error && <p className="text-xs text-[#DC2626] font-medium">{error}</p>}
    </div>
  )
}
