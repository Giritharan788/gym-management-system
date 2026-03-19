import { X, AlertTriangle } from 'lucide-react'

// ─── BUTTON ───────────────────────────────────────────────────────────────────
export function Button({ children, variant = 'primary', size = 'md', className = '', ...props }) {
  const base = 'inline-flex items-center justify-center gap-2 font-medium rounded-full transition-all duration-150 active:scale-[0.97] disabled:opacity-40 disabled:cursor-not-allowed select-none'
  const variants = {
    primary: 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm',
    secondary: 'bg-white text-zinc-700 border border-zinc-300 hover:bg-zinc-50',
    ghost: 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100',
    danger: 'text-red-500 hover:text-red-600 hover:bg-red-50',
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
    default:  'bg-zinc-100 text-zinc-600',
    success:  'bg-emerald-100 text-emerald-700',
    warning:  'bg-amber-100 text-amber-700',
    danger:   'bg-red-100 text-red-600',
    info:     'bg-indigo-100 text-indigo-700',
    active:   'bg-emerald-100 text-emerald-700',
    expired:  'bg-red-100 text-red-600',
    inactive: 'bg-zinc-100 text-zinc-600',
  }
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${variants[variant]}`}>
      {children}
    </span>
  )
}

// ─── INPUT ────────────────────────────────────────────────────────────────────
export function Input({ label, error, className = '', ...props }) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && <label className="text-xs font-bold text-zinc-600 uppercase tracking-wide">{label}</label>}
      <input
        className={`w-full bg-zinc-50 border border-zinc-300 rounded-xl px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400
          focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 transition-all duration-150 ${className}`}
        {...props}
      />
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  )
}

// ─── SELECT ───────────────────────────────────────────────────────────────────
export function Select({ label, children, className = '', ...props }) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && <label className="text-xs font-bold text-zinc-600 uppercase tracking-wide">{label}</label>}
      <select
        className={`w-full bg-zinc-50 border border-zinc-300 rounded-xl px-3.5 py-2.5 text-sm text-zinc-900
          focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 transition-all duration-150 ${className}`}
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
      {label && <label className="text-xs font-bold text-zinc-600 uppercase tracking-wide">{label}</label>}
      <textarea
        className={`w-full bg-zinc-50 border border-zinc-300 rounded-xl px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400
          focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 transition-all duration-150 resize-none ${className}`}
        {...props}
      />
    </div>
  )
}

// ─── CARD ─────────────────────────────────────────────────────────────────────
export function Card({ children, className = '' }) {
  return (
    <div className={`bg-white border border-zinc-200 rounded-2xl ${className}`}>
      {children}
    </div>
  )
}

// ─── PAGE HEADER ──────────────────────────────────────────────────────────────
export function PageHeader({ title, count, action }) {
  return (
    <div className="flex items-center justify-between mb-6">
      <div>
        <h1 className="text-2xl font-black text-zinc-900 tracking-tight">
          {title}
          {count !== undefined && (
            <span className="text-zinc-400 font-normal ml-2 text-lg">{count}</span>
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
      <td colSpan={99} className="text-center py-16 text-zinc-500 text-sm font-medium">{message}</td>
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
            <tr className="border-b border-zinc-200 bg-zinc-50">
              {headers.map(h => (
                <th key={h} className="text-left px-6 py-3.5 text-xs font-bold text-zinc-600 uppercase tracking-wider">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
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
    <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 border border-zinc-200">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center shrink-0">
            <AlertTriangle size={18} className="text-red-500" />
          </div>
          <div>
            <h3 className="font-bold text-zinc-900 mb-1">Are you sure?</h3>
            <p className="text-sm text-zinc-600">{message}</p>
          </div>
        </div>
        <div className="flex gap-3 mt-6 justify-end">
          <Button variant="secondary" onClick={onCancel}>Cancel</Button>
          <Button variant="primary" className="bg-red-500 hover:bg-red-600" onClick={onConfirm}>Delete</Button>
        </div>
      </div>
    </div>
  )
}

// ─── FORM MODAL SHELL ─────────────────────────────────────────────────────────
export function FormModal({ title, onClose, children, wide = false }) {
  return (
    <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className={`bg-white rounded-2xl shadow-xl w-full ${wide ? 'max-w-2xl' : 'max-w-md'} border border-zinc-200 max-h-[90vh] flex flex-col`}>
        <div className="flex items-center justify-between px-6 py-5 border-b border-zinc-200">
          <h2 className="font-black text-zinc-900 tracking-tight">{title}</h2>
          <button onClick={onClose} className="w-8 h-8 rounded-full hover:bg-zinc-100 flex items-center justify-center text-zinc-500 hover:text-zinc-800 transition-colors">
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
    <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-xl mb-4 font-medium">
      {message}
    </div>
  )
}

// ─── LOADING STATE ────────────────────────────────────────────────────────────
export function LoadingState({ message = 'Loading...' }) {
  return (
    <div className="flex items-center justify-center h-64">
      <div className="flex items-center gap-3 text-zinc-500">
        <div className="w-4 h-4 border-2 border-zinc-300 border-t-indigo-500 rounded-full animate-spin" />
        <span className="text-sm font-medium">{message}</span>
      </div>
    </div>
  )
}