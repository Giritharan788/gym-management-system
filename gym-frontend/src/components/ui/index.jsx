import { X, AlertTriangle } from 'lucide-react'

// ─── BUTTON ───────────────────────────────────────────────────────────────────
export function Button({ children, variant = 'primary', size = 'md', className = '', ...props }) {
  const base = 'inline-flex items-center justify-center gap-2 font-semibold rounded-xl transition-all duration-150 active:scale-[0.97] disabled:opacity-40 disabled:cursor-not-allowed select-none'
  const variants = {
    primary: 'bg-[#000000] text-white border border-[#000000] hover:bg-[#2D3139] shadow-sm',
    secondary: 'bg-[#F8F9FA] text-[#4B5563] border border-[#E5E7EB] hover:bg-[#F1F3F5] hover:border-[#D1D5DB] shadow-sm',
    ghost: 'text-[#6B7280] hover:text-[#000000] hover:bg-[#F8F9FA]',
    danger: 'text-[#DC2626] hover:text-white hover:bg-[#DC2626] border border-transparent hover:border-[#DC2626]',
    accent: 'bg-[#000000] text-white hover:bg-[#2D3139] shadow-sm',
  }
  const sizes = {
    sm: 'text-xs px-3 py-1.5',
    md: 'text-sm px-4 py-2',
    lg: 'text-sm px-6 py-2.5',
  }
  return (
    <button className={`${base} ${variants[variant]} ${sizes[size]} ${className}`} {...props}>
      {children}
    </button>
  )
}

// ─── BADGE ────────────────────────────────────────────────────────────────────
export function Badge({ children, variant = 'default' }) {
  const variants = {
    default: 'bg-[#F8F9FA] text-[#6B7280] border border-[#E5E7EB]',
    success: 'bg-[#F0FDF4] text-[#16A34A] border border-[#BBF7D0]',
    warning: 'bg-[#FFFBEB] text-[#D97706] border border-[#FDE68A]',
    danger: 'bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA]',
    info: 'bg-[#EFF6FF] text-[#2563EB] border border-[#BFDBFE]',
    active: 'bg-[#F0FDF4] text-[#16A34A] border border-[#BBF7D0]',
    expired: 'bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA]',
    inactive: 'bg-[#F8F9FA] text-[#9CA3AF] border border-[#E5E7EB]',
  }
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold ${variants[variant]}`}>
      {children}
    </span>
  )
}

// ─── INPUT ────────────────────────────────────────────────────────────────────
export function Input({ label, error, className = '', ...props }) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && <label className="text-xs font-semibold text-[#6B7280] uppercase tracking-wide">{label}</label>}
      <input
        className={`w-full bg-[#FCFCFC] border border-[#D1D5DB] hover:border-[#9CA3AF] rounded-xl px-3.5 py-2.5 text-sm text-[#000000] placeholder:text-[#6B7280]
          focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 transition-all duration-150 ${className}`}
        {...props}
      />
      {error && <p className="text-xs text-[#DC2626] font-medium">{error}</p>}
    </div>
  )
}

// ─── SELECT ───────────────────────────────────────────────────────────────────
export function Select({ label, children, className = '', ...props }) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && <label className="text-xs font-semibold text-[#6B7280] uppercase tracking-wide">{label}</label>}
      <select
        className={`w-full bg-[#FCFCFC] border border-[#D1D5DB] hover:border-[#9CA3AF] rounded-xl px-3.5 py-2.5 text-sm text-[#000000]
          focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 transition-all duration-150 ${className}`}
        {...props}
      >
        {children}
      </select>
    </div>
  )
}

// ─── TEXTAREA ─────────────────────────────────────────────────────────────────
export function Textarea({ label, className = '', ...props }) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && <label className="text-xs font-semibold text-[#6B7280] uppercase tracking-wide">{label}</label>}
      <textarea
        className={`w-full bg-[#FCFCFC] border border-[#D1D5DB] hover:border-[#9CA3AF] rounded-xl px-3.5 py-2.5 text-sm text-[#000000] placeholder:text-[#6B7280]
          focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 transition-all duration-150 resize-none ${className}`}
        {...props}
      />
    </div>
  )
}

// ─── CARD ─────────────────────────────────────────────────────────────────────
export function Card({ children, className = '' }) {
  return (
    <div className={`bg-white border border-[#D1D5DB] rounded-2xl shadow-md ${className}`}>
      {children}
    </div>
  )
}

// ─── PAGE HEADER ──────────────────────────────────────────────────────────────
export function PageHeader({ title, count, action }) {
  return (
    <div className="flex items-center justify-between mb-6">
      <div>
        <h1 className="text-xl font-bold text-[#000000] tracking-tight sm:text-2xl">
          {title}
          {count !== undefined && (
            <span className="text-[#9CA3AF] font-normal ml-2 text-base sm:text-lg">{count}</span>
          )}
        </h1>
      </div>
      {action}
    </div>
  )
}

// ─── EMPTY STATE ──────────────────────────────────────────────────────────────
export function EmptyState({ message }) {
  return (
    <tr>
      <td colSpan={99} className="text-center py-16 text-[#9CA3AF] text-sm font-medium">{message}</td>
    </tr>
  )
}

// ─── TABLE ────────────────────────────────────────────────────────────────────
export function Table({ headers, children }) {
  return (
    <Card className="overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[#E5E7EB] bg-[#F8F9FA]">
              {headers.map(h => (
                <th key={h} className="text-left px-5 py-3 text-[11px] font-semibold text-[#6B7280] uppercase tracking-wider">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F1F3F5]">
            {children}
          </tbody>
        </table>
      </div>
    </Card>
  )
}

// ─── CONFIRM MODAL ────────────────────────────────────────────────────────────
export function ConfirmModal({ message, onConfirm, onCancel }) {
  return (
    <div className="fixed inset-0 bg-[#000000]/30 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 border border-[#D1D5DB] animate-scale-in">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-[#FEF2F2] flex items-center justify-center shrink-0">
            <AlertTriangle size={18} className="text-[#DC2626]" />
          </div>
          <div>
            <h3 className="font-bold text-[#000000] mb-1">Are you sure?</h3>
            <p className="text-sm text-[#6B7280]">{message}</p>
          </div>
        </div>
        <div className="flex gap-3 mt-6 justify-end">
          <Button variant="secondary" onClick={onCancel}>Cancel</Button>
          <Button variant="primary" className="!bg-[#DC2626] text-white !border-[#DC2626] hover:!bg-[#B91C1C]" onClick={onConfirm}>Delete</Button>
        </div>
      </div>
    </div>
  )
}

// ─── FORM MODAL SHELL ─────────────────────────────────────────────────────────
export function FormModal({ title, onClose, children, wide = false }) {
  return (
    <div className="fixed inset-0 bg-[#000000]/30 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className={`bg-white rounded-2xl shadow-xl w-full ${wide ? 'max-w-2xl' : 'max-w-md'} border border-[#D1D5DB] max-h-[90vh] flex flex-col animate-scale-in`}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E5E7EB]">
          <h2 className="font-bold text-[#000000] tracking-tight">{title}</h2>
          <button onClick={onClose} className="w-8 h-8 rounded-lg hover:bg-[#F8F9FA] flex items-center justify-center text-[#9CA3AF] hover:text-[#000000] transition-colors">
            <X size={16} />
          </button>
        </div>
        <div className="overflow-y-auto p-6">
          {children}
        </div>
      </div>
    </div>
  )
}

// ─── ERROR BANNER ─────────────────────────────────────────────────────────────
export function ErrorBanner({ message }) {
  return (
    <div className="bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] text-sm px-4 py-3 rounded-xl mb-4 font-medium flex items-center gap-2">
      <AlertTriangle size={14} className="text-[#DC2626] shrink-0" />
      {message}
    </div>
  )
}

// ─── LOADING STATE ────────────────────────────────────────────────────────────
export function LoadingState({ message = 'Loading...' }) {
  return (
    <div className="flex items-center justify-center h-64">
      <div className="flex items-center gap-3 text-[#6B7280]">
        <div className="w-4 h-4 border-2 border-[#E5E7EB] border-t-[#2563EB] rounded-full animate-spin" />
        <span className="text-sm font-medium">{message}</span>
      </div>
    </div>
  )
}

// ─── TOAST NOTIFICATION ───────────────────────────────────────────────────────
import { useEffect } from 'react'
import { ShieldAlert, CheckCircle2, AlertCircle } from 'lucide-react'

export function Toast({ message, type = 'error', onClose }) {
  useEffect(() => {
    const timer = setTimeout(onClose, 4500)
    return () => clearTimeout(timer)
  }, [onClose])

  const styles = {
    success: {
      bg: 'bg-[#F0FDF4]',
      border: 'border-[#BBF7D0]',
      text: 'text-[#16A34A]',
      Icon: CheckCircle2,
    },
    error: {
      bg: 'bg-[#FEF2F2]',
      border: 'border-[#FECACA]',
      text: 'text-[#DC2626]',
      Icon: AlertCircle,
    },
    demo: {
      bg: 'bg-[#FFFBEB]',
      border: 'border-[#FDE68A]',
      text: 'text-[#D97706]',
      Icon: ShieldAlert,
    },
  }

  const s = styles[type] || styles.error
  const Icon = s.Icon

  return (
    <div
      className={`fixed z-[100] flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-xl text-sm font-semibold border ${s.bg} ${s.border} ${s.text}`}
      style={{ top: '1.5rem', left: '50%', transform: 'translateX(-50%)', animation: 'toastSlideDown 0.35s ease-out' }}
    >
      <Icon size={18} className="shrink-0" />
      <span>{message}</span>
      <button
        onClick={onClose}
        className={`ml-2 ${s.text} opacity-60 hover:opacity-100 transition-opacity`}
      >
        <X size={14} />
      </button>
      <style>{`
        @keyframes toastSlideDown {
          from { opacity: 0; transform: translateX(-50%) translateY(-20px); }
          to   { opacity: 1; transform: translateX(-50%) translateY(0); }
        }
      `}</style>
    </div>
  )
}