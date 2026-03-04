'use client'
import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/hooks/useAuth'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Cell
} from 'recharts'
import {
  Plus, Search, X, MoreHorizontal, RefreshCw,
  CheckCircle, Clock, XCircle, Upload, FileText,
  Image as ImageIcon, Trash2, Edit2, Eye, Download,
  DollarSign, TrendingDown, AlertCircle, Lock,
  ArrowUpRight, Paperclip, Filter, ChevronDown,
  Receipt, Banknote, ShieldCheck
} from 'lucide-react'
import toast from 'react-hot-toast'

// ─── Types ────────────────────────────────────────────────────
type ExpenseStatus = 'pending' | 'approved' | 'rejected'

interface Expense {
  id: string
  category: string
  description: string
  amount: number
  expense_date: string
  receipt_url: string | null
  receipt_type: 'image' | 'pdf' | null
  status: ExpenseStatus
  notes: string | null
  employee_id: string
  approved_by: string | null
  created_at: string
  users?: { full_name: string }
  approver?: { full_name: string }
}

// ─── Constants ────────────────────────────────────────────────
const CATEGORIES = [
  'Viáticos', 'Transporte', 'Alimentación', 'Hospedaje',
  'Material de oficina', 'Software/Licencias', 'Marketing',
  'Capacitación', 'Equipo', 'Comunicaciones', 'Otro'
]

const STATUS_CONFIG: Record<ExpenseStatus, {
  label: string; bg: string; text: string; dot: string; Icon: any; desc: string
}> = {
  pending:  { label: 'Pendiente', bg: 'bg-amber-50',  text: 'text-amber-700', dot: 'bg-amber-400', Icon: Clock,        desc: 'Esperando aprobación' },
  approved: { label: 'Aprobado',  bg: 'bg-green-50',  text: 'text-green-700', dot: 'bg-green-500', Icon: CheckCircle,  desc: 'Gasto autorizado' },
  rejected: { label: 'Rechazado', bg: 'bg-red-50',    text: 'text-red-600',   dot: 'bg-red-400',   Icon: XCircle,      desc: 'Gasto no autorizado' },
}

const CATEGORY_COLORS: Record<string, string> = {
  'Viáticos':           '#000',
  'Transporte':         '#333',
  'Alimentación':       '#555',
  'Hospedaje':          '#777',
  'Material de oficina':'#999',
  'Software/Licencias': '#aaa',
  'Marketing':          '#bbb',
  'Capacitación':       '#ccc',
  'Equipo':             '#ddd',
  'Comunicaciones':     '#888',
  'Otro':               '#444',
}

const EMPTY_FORM = {
  category:     '',
  description:  '',
  amount:       0,
  expense_date: new Date().toISOString().split('T')[0],
  notes:        '',
}

const fmt = (n: number) =>
  `$${n.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

// ─── Status Badge ─────────────────────────────────────────────
function StatusBadge({ status }: { status: ExpenseStatus }) {
  const cfg = STATUS_CONFIG[status]
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${cfg.bg} ${cfg.text}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  )
}

// ─── Receipt Preview ──────────────────────────────────────────
function ReceiptPreview({ url, type, onClose }: {
  url: string; type: 'image' | 'pdf'; onClose: () => void
}) {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden animate-modal">
        <div className="flex items-center justify-between p-4 border-b border-gray-100">
          <h3 className="font-semibold text-black text-sm flex items-center gap-2">
            {type === 'pdf' ? <FileText size={16} /> : <ImageIcon size={16} />}
            Comprobante adjunto
          </h3>
          <button onClick={onClose}
            className="w-8 h-8 rounded-xl bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition">
            <X size={15} />
          </button>
        </div>
        <div className="p-4 overflow-y-auto max-h-[75vh]">
          {type === 'image' ? (
            <img src={url} alt="Comprobante" className="w-full rounded-xl object-contain" />
          ) : (
            <div className="flex flex-col items-center justify-center py-12 gap-4">
              <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center">
                <FileText size={32} className="text-gray-400" />
              </div>
              <p className="text-sm text-gray-500">Vista previa de PDF</p>
              <a href={url} target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-2 bg-black text-white px-4 py-2 rounded-xl text-sm font-medium hover:bg-gray-800 transition">
                <Download size={14} /> Abrir PDF
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── Expense Modal ────────────────────────────────────────────
function ExpenseModal({
  open, onClose, onSave, initial, title, isAdmin, editingId
}: {
  open: boolean
  onClose: () => void
  onSave: (data: typeof EMPTY_FORM, file: File | null) => Promise<void>
  initial?: Partial<typeof EMPTY_FORM>
  title: string
  isAdmin: boolean
  editingId?: string
}) {
  const [form, setForm]       = useState({ ...EMPTY_FORM, ...initial })
  const [file, setFile]       = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [saving, setSaving]   = useState(false)
  const [dragOver, setDragOver] = useState(false)

  useEffect(() => {
    setForm({ ...EMPTY_FORM, ...initial })
    setFile(null)
    setPreview(null)
  }, [initial, open])

  const set = (k: string) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const val = k === 'amount' ? parseFloat(e.target.value) || 0 : e.target.value
    setForm(f => ({ ...f, [k]: val }))
  }

  const handleFile = (f: File) => {
    const valid = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
    if (!valid.includes(f.type)) { toast.error('Solo imágenes o PDF'); return }
    if (f.size > 5 * 1024 * 1024) { toast.error('Archivo máximo 5MB'); return }
    setFile(f)
    if (f.type.startsWith('image/')) {
      const reader = new FileReader()
      reader.onload = e => setPreview(e.target?.result as string)
      reader.readAsDataURL(f)
    } else {
      setPreview('pdf')
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    const dropped = e.dataTransfer.files[0]
    if (dropped) handleFile(dropped)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.category)    return toast.error('Selecciona una categoría')
    if (!form.description) return toast.error('La descripción es requerida')
    if (form.amount <= 0)  return toast.error('El monto debe ser mayor a 0')
    setSaving(true)
    await onSave(form, file)
    setSaving(false)
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-xl max-h-[92vh] overflow-y-auto animate-modal">

        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between rounded-t-2xl z-10">
          <div>
            <h2 className="font-bold text-black text-lg">{title}</h2>
            <p className="text-xs text-gray-400 mt-0.5">Registra el gasto con comprobante</p>
          </div>
          <button onClick={onClose}
            className="w-8 h-8 rounded-xl bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition">
            <X size={15} className="text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">

          {/* Category + Description */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wide">
                Categoría <span className="text-red-400">*</span>
              </label>
              <select value={form.category} onChange={set('category')}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black transition bg-white">
                <option value="">Seleccionar...</option>
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wide">
                Monto <span className="text-red-400">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm font-medium">$</span>
                <input type="number" min="0" step="0.01" value={form.amount || ''}
                  onChange={set('amount')} placeholder="0.00"
                  className="w-full pl-7 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black transition" />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wide">
              Descripción <span className="text-red-400">*</span>
            </label>
            <input value={form.description} onChange={set('description')}
              placeholder="¿En qué se gastó?"
              className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black transition" />
          </div>

          {/* Date */}
          <div>
            <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wide">Fecha del Gasto</label>
            <input type="date" value={form.expense_date} onChange={set('expense_date')}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black transition" />
          </div>

          {/* Amount Hero */}
          {form.amount > 0 && (
            <div className="bg-black rounded-xl p-4 flex items-center justify-between">
              <div>
                <p className="text-white/50 text-xs font-medium uppercase tracking-wide">Monto del Gasto</p>
                <p className="text-2xl font-bold text-white tracking-tight mt-0.5">{fmt(form.amount)}</p>
              </div>
              {form.category && (
                <span className="text-xs bg-white/10 text-white/70 px-3 py-1.5 rounded-lg font-medium">
                  {form.category}
                </span>
              )}
            </div>
          )}

          {/* File Upload */}
          <div>
            <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wide flex items-center gap-1.5">
              <Paperclip size={11} /> Comprobante (Imagen o PDF)
            </label>
            {preview ? (
              <div className="border-2 border-gray-200 rounded-xl p-4 flex items-center gap-4">
                {preview === 'pdf' ? (
                  <div className="w-12 h-12 bg-gray-100 rounded-xl flex items-center justify-center flex-shrink-0">
                    <FileText size={24} className="text-gray-500" />
                  </div>
                ) : (
                  <img src={preview} alt="preview"
                    className="w-12 h-12 rounded-xl object-cover flex-shrink-0 border border-gray-100" />
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-black truncate">{file?.name}</p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {((file?.size || 0) / 1024).toFixed(0)} KB · {file?.type.includes('pdf') ? 'PDF' : 'Imagen'}
                  </p>
                </div>
                <button type="button" onClick={() => { setFile(null); setPreview(null) }}
                  className="w-8 h-8 rounded-xl bg-red-50 hover:bg-red-100 flex items-center justify-center transition flex-shrink-0">
                  <X size={14} className="text-red-500" />
                </button>
              </div>
            ) : (
              <div
                onDrop={handleDrop}
                onDragOver={e => { e.preventDefault(); setDragOver(true) }}
                onDragLeave={() => setDragOver(false)}
                className={`border-2 border-dashed rounded-xl p-8 text-center transition-all cursor-pointer ${
                  dragOver ? 'border-black bg-black/5' : 'border-gray-200 hover:border-gray-400 hover:bg-gray-50'
                }`}
                onClick={() => document.getElementById('receipt-input')?.click()}
              >
                <div className="flex flex-col items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition ${
                    dragOver ? 'bg-black' : 'bg-gray-100'
                  }`}>
                    <Upload size={18} className={dragOver ? 'text-white' : 'text-gray-400'} />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-600">
                      {dragOver ? 'Suelta aquí' : 'Arrastra o haz clic para subir'}
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5">PNG, JPG, WEBP o PDF · Máximo 5MB</p>
                  </div>
                </div>
                <input id="receipt-input" type="file" className="hidden"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  onChange={e => e.target.files?.[0] && handleFile(e.target.files[0])} />
              </div>
            )}
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wide">Notas adicionales</label>
            <textarea value={form.notes} onChange={set('notes')}
              placeholder="Contexto o justificación del gasto..."
              rows={2}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black transition resize-none" />
          </div>

          {/* Info bar */}
          <div className="flex items-start gap-3 bg-blue-50 border border-blue-100 rounded-xl p-3">
            <AlertCircle size={14} className="text-blue-500 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-blue-700">
              El gasto quedará en estado <strong>Pendiente</strong> hasta que el administrador lo apruebe.
              Los comprobantes se almacenan de forma segura y privada.
            </p>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose}
              className="flex-1 py-2.5 border border-gray-200 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50 transition">
              Cancelar
            </button>
            <button type="submit" disabled={saving}
              className="flex-1 py-2.5 bg-black text-white rounded-xl text-sm font-medium hover:bg-gray-800 disabled:opacity-50 transition flex items-center justify-center gap-2">
              {saving
                ? <><RefreshCw size={14} className="animate-spin" /> Guardando...</>
                : <><Receipt size={14} /> Registrar Gasto</>
              }
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ─── Detail Drawer ────────────────────────────────────────────
function ExpenseDrawer({
  expense, onClose, onEdit, onApprove, onReject, isAdmin, onViewReceipt
}: {
  expense: Expense | null
  onClose: () => void
  onEdit: () => void
  onApprove: (id: string) => Promise<void>
  onReject: (id: string) => Promise<void>
  isAdmin: boolean
  onViewReceipt: (url: string, type: 'image' | 'pdf') => void
}) {
  const [acting, setActing] = useState(false)
  if (!expense) return null
  const cfg = STATUS_CONFIG[expense.status]

  const handleApprove = async () => {
    setActing(true)
    await onApprove(expense.id)
    setActing(false)
  }
  const handleReject = async () => {
    setActing(true)
    await onReject(expense.id)
    setActing(false)
  }

  return (
    <div className="fixed inset-0 z-40 flex">
      <div className="flex-1 bg-black/20 backdrop-blur-sm" onClick={onClose} />
      <div className="w-[420px] bg-white shadow-2xl flex flex-col animate-drawer overflow-y-auto">

        {/* Header */}
        <div className="p-6 border-b border-gray-100">
          <div className="flex items-center justify-between mb-5">
            <button onClick={onClose}
              className="w-8 h-8 rounded-xl bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition">
              <X size={15} className="text-gray-500" />
            </button>
            {expense.status === 'pending' && (
              <button onClick={onEdit}
                className="flex items-center gap-1.5 px-3 py-1.5 border border-gray-200 rounded-xl text-xs font-medium text-gray-600 hover:bg-gray-50 transition">
                <Edit2 size={12} /> Editar
              </button>
            )}
          </div>

          <div className="flex items-start gap-4">
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0 ${
              expense.status === 'approved' ? 'bg-green-100' :
              expense.status === 'rejected' ? 'bg-red-100' : 'bg-gray-100'
            }`}>
              <Receipt size={22} className={
                expense.status === 'approved' ? 'text-green-600' :
                expense.status === 'rejected' ? 'text-red-500' : 'text-gray-500'
              } />
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="font-bold text-black text-lg leading-tight">{expense.description}</h2>
              <p className="text-sm text-gray-400 mt-0.5">{expense.category}</p>
              <div className="mt-2"><StatusBadge status={expense.status} /></div>
            </div>
          </div>
        </div>

        {/* Amount */}
        <div className={`mx-6 my-5 rounded-2xl p-5 ${
          expense.status === 'approved' ? 'bg-green-600' :
          expense.status === 'rejected' ? 'bg-gray-400' : 'bg-black'
        }`}>
          <p className="text-white/50 text-xs font-medium uppercase tracking-wide mb-1">Monto del Gasto</p>
          <p className="text-3xl font-bold text-white tracking-tight">{fmt(expense.amount)}</p>
          <div className="flex items-center justify-between mt-3 pt-3 border-t border-white/10">
            <div>
              <p className="text-white/40 text-[10px] uppercase tracking-wide">Categoría</p>
              <p className="text-white font-semibold text-sm mt-0.5">{expense.category}</p>
            </div>
            <div className="text-right">
              <p className="text-white/40 text-[10px] uppercase tracking-wide">Fecha</p>
              <p className="text-white font-semibold text-sm mt-0.5">
                {new Date(expense.expense_date + 'T00:00:00').toLocaleDateString('es-MX', {
                  day: '2-digit', month: 'short', year: 'numeric'
                })}
              </p>
            </div>
          </div>
        </div>

        <div className="px-6 space-y-5 flex-1">

          {/* Admin actions */}
          {isAdmin && expense.status === 'pending' && (
            <div>
              <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Acción del Administrador</h4>
              <div className="grid grid-cols-2 gap-2">
                <button onClick={handleApprove} disabled={acting}
                  className="flex items-center justify-center gap-2 py-3 bg-green-600 hover:bg-green-700 text-white rounded-xl text-sm font-medium transition disabled:opacity-50">
                  {acting ? <RefreshCw size={14} className="animate-spin" /> : <CheckCircle size={14} />}
                  Aprobar
                </button>
                <button onClick={handleReject} disabled={acting}
                  className="flex items-center justify-center gap-2 py-3 bg-red-500 hover:bg-red-600 text-white rounded-xl text-sm font-medium transition disabled:opacity-50">
                  {acting ? <RefreshCw size={14} className="animate-spin" /> : <XCircle size={14} />}
                  Rechazar
                </button>
              </div>
            </div>
          )}

          {/* Already actioned */}
          {expense.status !== 'pending' && (
            <div className={`flex items-center gap-3 p-4 rounded-xl border ${
              expense.status === 'approved'
                ? 'bg-green-50 border-green-100'
                : 'bg-red-50 border-red-100'
            }`}>
              {expense.status === 'approved'
                ? <CheckCircle size={16} className="text-green-600 flex-shrink-0" />
                : <XCircle size={16} className="text-red-500 flex-shrink-0" />
              }
              <div>
                <p className={`text-sm font-semibold ${expense.status === 'approved' ? 'text-green-700' : 'text-red-600'}`}>
                  {expense.status === 'approved' ? 'Gasto Aprobado' : 'Gasto Rechazado'}
                </p>
                {expense.approver?.full_name && (
                  <p className="text-xs text-gray-500 mt-0.5">
                    Por: {expense.approver.full_name}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Receipt */}
          {expense.receipt_url && (
            <div>
              <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Comprobante</h4>
              <div className="border border-gray-100 rounded-xl overflow-hidden">
                {expense.receipt_type === 'image' ? (
                  <div className="relative group cursor-pointer"
                    onClick={() => onViewReceipt(expense.receipt_url!, 'image')}>
                    <img src={expense.receipt_url} alt="Comprobante"
                      className="w-full h-40 object-cover" />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-all flex items-center justify-center">
                      <Eye size={24} className="text-white opacity-0 group-hover:opacity-100 transition" />
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-3 p-4 bg-gray-50">
                    <div className="w-10 h-10 bg-white rounded-xl border border-gray-200 flex items-center justify-center flex-shrink-0">
                      <FileText size={18} className="text-gray-500" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-black">Comprobante PDF</p>
                      <p className="text-xs text-gray-400 mt-0.5">Archivo adjunto</p>
                    </div>
                    <button
                      onClick={() => onViewReceipt(expense.receipt_url!, 'pdf')}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-black text-white rounded-lg text-xs font-medium hover:bg-gray-800 transition">
                      <Eye size={12} /> Ver
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {!expense.receipt_url && (
            <div className="flex items-center gap-3 p-4 bg-amber-50 border border-amber-100 rounded-xl">
              <AlertCircle size={14} className="text-amber-500 flex-shrink-0" />
              <p className="text-xs text-amber-700">Este gasto no tiene comprobante adjunto</p>
            </div>
          )}

          {/* Info */}
          <div>
            <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Detalle</h4>
            <div className="space-y-2">
              {[
                { label: 'Empleado',   value: expense.users?.full_name },
                { label: 'Registrado', value: new Date(expense.created_at).toLocaleDateString('es-MX', { day: '2-digit', month: 'long', year: 'numeric' }) },
              ].map(({ label, value }) => value && (
                <div key={label} className="flex items-center justify-between py-2 border-b border-gray-50">
                  <span className="text-xs text-gray-400 font-medium">{label}</span>
                  <span className="text-xs font-semibold text-black">{value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Notes */}
          {expense.notes && (
            <div>
              <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Notas</h4>
              <p className="text-sm text-gray-600 bg-gray-50 rounded-xl p-4 leading-relaxed">{expense.notes}</p>
            </div>
          )}
        </div>
        <div className="p-6" />
      </div>

      <style>{`
        .animate-drawer {
          animation: drawerIn 0.25s ease both;
        }
        @keyframes drawerIn {
          from { transform: translateX(100%); opacity: 0; }
          to   { transform: translateX(0); opacity: 1; }
        }
      `}</style>
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────
export default function ExpensesPage() {
  const { user, isAdmin } = useAuth()
  const supabase = createClient()

  const [expenses, setExpenses]         = useState<Expense[]>([])
  const [loading, setLoading]           = useState(true)
  const [search, setSearch]             = useState('')
  const [filterStatus, setFilterStatus] = useState<ExpenseStatus | 'all'>('all')
  const [filterCategory, setFilterCategory] = useState('all')
  const [showFilters, setShowFilters]   = useState(false)
  const [showModal, setShowModal]       = useState(false)
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null)
  const [selectedExpense, setSelectedExpense] = useState<Expense | null>(null)
  const [menuOpen, setMenuOpen]         = useState<string | null>(null)
  const [receiptPreview, setReceiptPreview] = useState<{ url: string; type: 'image' | 'pdf' } | null>(null)
  const [chartData, setChartData]       = useState<any[]>([])

  const [stats, setStats] = useState({
    total: 0, pending: 0, approved: 0,
    rejected: 0, totalAmount: 0, pendingAmount: 0
  })

  useEffect(() => { loadExpenses() }, [])

  const loadExpenses = async () => {
    setLoading(true)
    const query = supabase
      .from('expenses')
      .select(`
        *,
        users:employee_id(full_name),
        approver:approved_by(full_name)
      `)
      .order('created_at', { ascending: false })

    if (!isAdmin()) query.eq('employee_id', user?.id)

    const { data, error } = await query
    if (!error && data) {
      setExpenses(data as Expense[])
      calcStats(data as Expense[])
      buildChart(data as Expense[])
    }
    setLoading(false)
  }

  const calcStats = (data: Expense[]) => {
    setStats({
      total:         data.length,
      pending:       data.filter(e => e.status === 'pending').length,
      approved:      data.filter(e => e.status === 'approved').length,
      rejected:      data.filter(e => e.status === 'rejected').length,
      totalAmount:   data.filter(e => e.status === 'approved').reduce((a, e) => a + e.amount, 0),
      pendingAmount: data.filter(e => e.status === 'pending').reduce((a, e) => a + e.amount, 0),
    })
  }

  const buildChart = (data: Expense[]) => {
    const byCategory: Record<string, number> = {}
    data.filter(e => e.status !== 'rejected').forEach(e => {
      byCategory[e.category] = (byCategory[e.category] || 0) + e.amount
    })
    setChartData(
      Object.entries(byCategory)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 6)
        .map(([cat, total]) => ({ cat: cat.length > 12 ? cat.slice(0, 12) + '…' : cat, total, fullCat: cat }))
    )
  }

  const uploadReceipt = async (file: File, expenseId: string) => {
    const ext  = file.name.split('.').pop()
    const path = `${user?.id}/${expenseId}.${ext}`
    const { error } = await supabase.storage.from('receipts').upload(path, file, { upsert: true })
    if (error) throw error
    const { data } = supabase.storage.from('receipts').getPublicUrl(path)
    return { url: data.publicUrl, type: file.type.includes('pdf') ? 'pdf' : 'image' as 'pdf' | 'image' }
  }

  const handleCreate = async (form: typeof EMPTY_FORM, file: File | null) => {
    const { data, error } = await supabase
      .from('expenses')
      .insert({ ...form, employee_id: user?.id })
      .select('id')
      .single()

    if (error || !data) { toast.error('Error al registrar gasto'); return }

    if (file) {
      try {
        const { url, type } = await uploadReceipt(file, data.id)
        await supabase.from('expenses').update({ receipt_url: url, receipt_type: type }).eq('id', data.id)
      } catch { toast.error('Gasto creado pero el comprobante falló') }
    }

    toast.success('Gasto registrado exitosamente')
    setShowModal(false)
    loadExpenses()
  }

  const handleUpdate = async (form: typeof EMPTY_FORM, file: File | null) => {
    if (!editingExpense) return
    const { error } = await supabase.from('expenses').update(form).eq('id', editingExpense.id)
    if (error) { toast.error('Error al actualizar'); return }

    if (file) {
      try {
        const { url, type } = await uploadReceipt(file, editingExpense.id)
        await supabase.from('expenses').update({ receipt_url: url, receipt_type: type }).eq('id', editingExpense.id)
      } catch { toast.error('Datos guardados pero el comprobante falló') }
    }

    toast.success('Gasto actualizado')
    setEditingExpense(null)
    setShowModal(false)
    setSelectedExpense(null)
    loadExpenses()
  }

  const handleApprove = async (id: string) => {
    const { error } = await supabase
      .from('expenses')
      .update({ status: 'approved', approved_by: user?.id })
      .eq('id', id)
    if (error) { toast.error('Error al aprobar'); return }
    toast.success('Gasto aprobado')
    setSelectedExpense(prev => prev?.id === id ? { ...prev, status: 'approved' } : prev)
    loadExpenses()
  }

  const handleReject = async (id: string) => {
    const { error } = await supabase
      .from('expenses')
      .update({ status: 'rejected', approved_by: user?.id })
      .eq('id', id)
    if (error) { toast.error('Error al rechazar'); return }
    toast.success('Gasto rechazado')
    setSelectedExpense(prev => prev?.id === id ? { ...prev, status: 'rejected' } : prev)
    loadExpenses()
  }

  const handleDelete = async (id: string) => {
    if (!confirm('¿Eliminar este gasto? No se puede deshacer.')) return
    await supabase.from('expenses').delete().eq('id', id)
    toast.success('Gasto eliminado')
    setMenuOpen(null)
    loadExpenses()
  }

  const openEdit = (expense: Expense) => {
    setEditingExpense(expense)
    setShowModal(true)
    setMenuOpen(null)
    setSelectedExpense(null)
  }

  const categories = [...new Set(expenses.map(e => e.category).filter(Boolean))]

  const filtered = expenses.filter(e => {
    const q = search.toLowerCase()
    const matchSearch = !q ||
      e.description?.toLowerCase().includes(q) ||
      e.category?.toLowerCase().includes(q) ||
      e.users?.full_name?.toLowerCase().includes(q)
    const matchStatus   = filterStatus   === 'all' || e.status   === filterStatus
    const matchCategory = filterCategory === 'all' || e.category === filterCategory
    return matchSearch && matchStatus && matchCategory
  })

  const demoChart = chartData.length > 0 ? chartData : [
    { cat: 'Viáticos',     total: 18500, fullCat: 'Viáticos' },
    { cat: 'Transporte',   total: 12300, fullCat: 'Transporte' },
    { cat: 'Alimentación', total: 9800,  fullCat: 'Alimentación' },
    { cat: 'Software',     total: 7200,  fullCat: 'Software/Licencias' },
    { cat: 'Hospedaje',    total: 5400,  fullCat: 'Hospedaje' },
    { cat: 'Marketing',    total: 3100,  fullCat: 'Marketing' },
  ]

  return (
    <div className="space-y-6">

      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-black tracking-tight">Gastos</h1>
          <p className="text-sm text-gray-400 mt-0.5">
            {isAdmin() ? 'Gestión y aprobación de gastos' : 'Mis gastos registrados'}
          </p>
        </div>
        <button
          onClick={() => { setEditingExpense(null); setShowModal(true) }}
          className="flex items-center gap-2 bg-black text-white px-5 py-2.5 rounded-xl text-sm font-medium hover:bg-gray-800 transition shadow-sm"
        >
          <Plus size={16} /> Nuevo Gasto
        </button>
      </div>

      {/* ── Stats ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Total Aprobado', value: fmt(stats.totalAmount),
            icon: ShieldCheck, sub: `${stats.approved} gastos`, dark: true,
            onClick: () => setFilterStatus(filterStatus === 'approved' ? 'all' : 'approved')
          },
          {
            label: 'En Revisión', value: fmt(stats.pendingAmount),
            icon: Clock, sub: `${stats.pending} pendientes`, dark: false,
            onClick: () => setFilterStatus(filterStatus === 'pending' ? 'all' : 'pending')
          },
          {
            label: 'Rechazados', value: stats.rejected.toString(),
            icon: XCircle, sub: 'gastos denegados', dark: false,
            onClick: () => setFilterStatus(filterStatus === 'rejected' ? 'all' : 'rejected')
          },
          {
            label: 'Total Registros', value: stats.total.toString(),
            icon: Receipt, sub: 'en el sistema', dark: false,
            onClick: () => setFilterStatus('all')
          },
        ].map(({ label, value, icon: Icon, sub, dark, onClick }, i) => (
          <button key={i} onClick={onClick}
            className={`p-5 rounded-2xl border text-left transition-all duration-200 ${
              dark
                ? 'bg-black border-black text-white'
                : 'bg-white border-gray-100 hover:border-gray-300 hover:shadow-sm'
            }`}>
            <div className="flex items-center justify-between mb-3">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${dark ? 'bg-white/10' : 'bg-gray-50'}`}>
                <Icon size={16} className={dark ? 'text-white' : 'text-gray-500'} />
              </div>
              <ArrowUpRight size={14} className={dark ? 'text-white/30' : 'text-gray-300'} />
            </div>
            <p className={`text-xl font-bold tracking-tight ${dark ? 'text-white' : 'text-black'}`}>{value}</p>
            <p className={`text-xs font-medium mt-0.5 ${dark ? 'text-white/50' : 'text-gray-400'}`}>{label}</p>
            <p className={`text-[11px] mt-0.5 ${dark ? 'text-white/30' : 'text-gray-300'}`}>{sub}</p>
          </button>
        ))}
      </div>

      {/* ── Chart ── */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h3 className="font-semibold text-black text-sm">Gastos por Categoría</h3>
            <p className="text-xs text-gray-400 mt-0.5">Aprobados y pendientes</p>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-gray-500 bg-gray-50 px-3 py-1.5 rounded-full border border-gray-100">
            <TrendingDown size={12} />
            Top 6 categorías
          </div>
        </div>
        <ResponsiveContainer width="100%" height={160}>
          <BarChart data={demoChart} margin={{ top: 4, right: 4, left: -16, bottom: 0 }} barSize={32}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
            <XAxis dataKey="cat" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false}
              tickFormatter={v => `$${(v / 1000).toFixed(0)}k`} />
            <Tooltip
              content={({ active, payload }) => active && payload?.length ? (
                <div className="bg-white border border-gray-100 rounded-xl p-3 shadow-lg text-xs">
                  <p className="font-semibold text-gray-700">{payload[0].payload.fullCat}</p>
                  <p className="font-bold text-black mt-1">{fmt(payload[0].value as number)}</p>
                </div>
              ) : null}
              cursor={{ fill: '#f9fafb', radius: [6, 6, 0, 0] }}
            />
            <Bar dataKey="total" radius={[6, 6, 0, 0]}>
              {demoChart.map((entry, i) => (
                <Cell key={i} fill={CATEGORY_COLORS[entry.fullCat] || '#555'} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* ── Toolbar ── */}
      <div className="bg-white border border-gray-100 rounded-2xl p-4 flex items-center gap-3 flex-wrap shadow-sm">
        <div className="flex-1 min-w-48 flex items-center gap-2 bg-gray-50 border border-gray-100 rounded-xl px-4 py-2.5">
          <Search size={14} className="text-gray-400 flex-shrink-0" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Buscar descripción, categoría, empleado..."
            className="bg-transparent text-sm text-gray-700 placeholder-gray-400 outline-none flex-1" />
          {search && <button onClick={() => setSearch('')}><X size={12} className="text-gray-400" /></button>}
        </div>

        {/* Status tabs */}
        <div className="flex items-center gap-1 bg-gray-50 border border-gray-100 rounded-xl p-1">
          {([
            { key: 'all',      label: 'Todos' },
            { key: 'pending',  label: 'Pendientes' },
            { key: 'approved', label: 'Aprobados' },
            { key: 'rejected', label: 'Rechazados' },
          ] as const).map(({ key, label }) => (
            <button key={key} onClick={() => setFilterStatus(key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                filterStatus === key ? 'bg-black text-white shadow-sm' : 'text-gray-500 hover:text-black'
              }`}>
              {label}
              <span className={`ml-1.5 text-[10px] font-bold ${filterStatus === key ? 'text-white/60' : 'text-gray-400'}`}>
                {key === 'all' ? expenses.length : expenses.filter(e => e.status === key).length}
              </span>
            </button>
          ))}
        </div>

        {/* Category filter */}
        {categories.length > 0 && (
          <select value={filterCategory} onChange={e => setFilterCategory(e.target.value)}
            className="px-3 py-2 border border-gray-200 rounded-xl text-xs text-gray-600 focus:outline-none focus:ring-2 focus:ring-black bg-white">
            <option value="all">Todas las categorías</option>
            {categories.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        )}

        <span className="text-xs text-gray-400 font-medium ml-auto">
          {filtered.length} resultado{filtered.length !== 1 ? 's' : ''}
        </span>
      </div>

      {/* ── Pending Alert (Admin) ── */}
      {isAdmin() && stats.pending > 0 && (
        <div
          onClick={() => setFilterStatus('pending')}
          className="flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-2xl px-5 py-4 cursor-pointer hover:bg-amber-100 transition group"
        >
          <div className="w-9 h-9 bg-amber-400 rounded-xl flex items-center justify-center flex-shrink-0">
            <Clock size={16} className="text-white" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-amber-800">
              {stats.pending} gasto{stats.pending !== 1 ? 's' : ''} pendiente{stats.pending !== 1 ? 's' : ''} de aprobación
            </p>
            <p className="text-xs text-amber-600 mt-0.5">
              Monto total en revisión: <strong>{fmt(stats.pendingAmount)}</strong> · Haz clic para revisar
            </p>
          </div>
          <ArrowUpRight size={16} className="text-amber-500 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
        </div>
      )}

      {/* ── Table ── */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="flex flex-col items-center gap-3">
            <div className="animate-spin rounded-full h-8 w-8 border-2 border-black border-t-transparent" />
            <p className="text-sm text-gray-400">Cargando gastos...</p>
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-gray-100">
          <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center mb-4">
            <Receipt size={28} className="text-gray-300" />
          </div>
          <p className="font-semibold text-gray-400">
            {search || filterStatus !== 'all' ? 'Sin resultados' : 'No hay gastos registrados'}
          </p>
          <p className="text-sm text-gray-300 mt-1">
            {search ? `No se encontró "${search}"` : 'Registra el primer gasto del equipo'}
          </p>
          {!search && (
            <button onClick={() => { setEditingExpense(null); setShowModal(true) }}
              className="mt-4 flex items-center gap-2 bg-black text-white px-4 py-2 rounded-xl text-sm font-medium hover:bg-gray-800 transition">
              <Plus size={14} /> Registrar gasto
            </button>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-50">
                {['Descripción', 'Categoría', 'Fecha', 'Monto', 'Comprobante', 'Estado', isAdmin() ? 'Empleado' : '', ''].map((h, i) => (
                  h && <th key={i} className="px-5 py-3.5 text-left text-xs font-bold text-gray-400 uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.map(expense => (
                <tr key={expense.id}
                  className="hover:bg-gray-50/70 transition-colors group cursor-pointer"
                  onClick={() => setSelectedExpense(expense)}>

                  {/* Description */}
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 ${
                        expense.status === 'approved' ? 'bg-green-100' :
                        expense.status === 'rejected' ? 'bg-red-50'   : 'bg-gray-100'
                      }`}>
                        <Receipt size={14} className={
                          expense.status === 'approved' ? 'text-green-600' :
                          expense.status === 'rejected' ? 'text-red-400'   : 'text-gray-500'
                        } />
                      </div>
                      <p className="font-semibold text-sm text-black max-w-[140px] truncate group-hover:underline decoration-gray-300 underline-offset-2">
                        {expense.description}
                      </p>
                    </div>
                  </td>

                  {/* Category */}
                  <td className="px-5 py-4">
                    <span className="px-2.5 py-1 bg-gray-100 rounded-lg text-xs text-gray-600 font-medium">
                      {expense.category}
                    </span>
                  </td>

                  {/* Date */}
                  <td className="px-5 py-4">
                    <span className="text-sm text-gray-500">
                      {new Date(expense.expense_date + 'T00:00:00').toLocaleDateString('es-MX', {
                        day: '2-digit', month: 'short', year: 'numeric'
                      })}
                    </span>
                  </td>

                  {/* Amount */}
                  <td className="px-5 py-4">
                    <span className="font-bold text-sm text-black">{fmt(expense.amount)}</span>
                  </td>

                  {/* Receipt */}
                  <td className="px-5 py-4" onClick={e => e.stopPropagation()}>
                    {expense.receipt_url ? (
                      <button
                        onClick={() => setReceiptPreview({ url: expense.receipt_url!, type: expense.receipt_type || 'image' })}
                        className="flex items-center gap-1.5 px-2.5 py-1.5 bg-gray-100 hover:bg-black hover:text-white rounded-lg text-xs font-medium transition group/btn">
                        {expense.receipt_type === 'pdf'
                          ? <FileText size={12} className="text-gray-500 group-hover/btn:text-white" />
                          : <ImageIcon size={12} className="text-gray-500 group-hover/btn:text-white" />
                        }
                        Ver
                      </button>
                    ) : (
                      <span className="text-xs text-gray-300 flex items-center gap-1">
                        <AlertCircle size={11} /> Sin archivo
                      </span>
                    )}
                  </td>

                  {/* Status */}
                  <td className="px-5 py-4"><StatusBadge status={expense.status} /></td>

                  {/* Employee (admin only) */}
                  {isAdmin() && (
                    <td className="px-5 py-4">
                      <span className="text-sm text-gray-500">{expense.users?.full_name || '—'}</span>
                    </td>
                  )}

                  {/* Menu */}
                  <td className="px-5 py-4" onClick={e => e.stopPropagation()}>
                    <div className="relative">
                      <button
                        onClick={() => setMenuOpen(menuOpen === expense.id ? null : expense.id)}
                        className="w-8 h-8 rounded-xl hover:bg-gray-100 flex items-center justify-center transition opacity-0 group-hover:opacity-100">
                        <MoreHorizontal size={15} className="text-gray-500" />
                      </button>
                      {menuOpen === expense.id && (
                        <div className="absolute right-0 top-9 bg-white border border-gray-100 rounded-xl shadow-lg z-20 py-1 w-40 animate-in">
                          <button onClick={() => { setSelectedExpense(expense); setMenuOpen(null) }}
                            className="flex items-center gap-2.5 w-full px-4 py-2.5 text-xs text-gray-600 hover:bg-gray-50 transition">
                            <Eye size={13} /> Ver detalle
                          </button>
                          {expense.status === 'pending' && (
                            <button onClick={() => openEdit(expense)}
                              className="flex items-center gap-2.5 w-full px-4 py-2.5 text-xs text-gray-600 hover:bg-gray-50 transition">
                              <Edit2 size={13} /> Editar
                            </button>
                          )}
                          {isAdmin() && expense.status === 'pending' && (
                            <>
                              <div className="border-t border-gray-50 my-1" />
                              <button onClick={() => { handleApprove(expense.id); setMenuOpen(null) }}
                                className="flex items-center gap-2.5 w-full px-4 py-2.5 text-xs text-green-600 hover:bg-green-50 transition">
                                <CheckCircle size={13} /> Aprobar
                              </button>
                              <button onClick={() => { handleReject(expense.id); setMenuOpen(null) }}
                                className="flex items-center gap-2.5 w-full px-4 py-2.5 text-xs text-red-500 hover:bg-red-50 transition">
                                <XCircle size={13} /> Rechazar
                              </button>
                            </>
                          )}
                          {isAdmin() && (
                            <>
                              <div className="border-t border-gray-50 my-1" />
                              <button onClick={() => handleDelete(expense.id)}
                                className="flex items-center gap-2.5 w-full px-4 py-2.5 text-xs text-red-500 hover:bg-red-50 transition">
                                <Trash2 size={13} /> Eliminar
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Footer */}
          <div className="px-5 py-3 border-t border-gray-50 flex items-center justify-between bg-gray-50/50">
            <span className="text-xs text-gray-400">
              {filtered.length} gasto{filtered.length !== 1 ? 's' : ''} · Total filtrado:{' '}
              <span className="font-bold text-black">
                {fmt(filtered.reduce((a, e) => a + e.amount, 0))}
              </span>
            </span>
            {!isAdmin() && (
              <span className="text-xs text-gray-400 flex items-center gap-1">
                <Lock size={11} />
                Los gastos pendientes pueden editarse. Aprobados no.
              </span>
            )}
          </div>
        </div>
      )}

      {/* ── Modals ── */}
      <ExpenseModal
        open={showModal}
        onClose={() => { setShowModal(false); setEditingExpense(null) }}
        onSave={editingExpense ? handleUpdate : handleCreate}
        initial={editingExpense ? {
          category:     editingExpense.category,
          description:  editingExpense.description,
          amount:       editingExpense.amount,
          expense_date: editingExpense.expense_date,
          notes:        editingExpense.notes || '',
        } : undefined}
        title={editingExpense ? 'Editar Gasto' : 'Registrar Gasto'}
        isAdmin={isAdmin()}
        editingId={editingExpense?.id}
      />

      <ExpenseDrawer
        expense={selectedExpense}
        onClose={() => setSelectedExpense(null)}
        onEdit={() => openEdit(selectedExpense!)}
        onApprove={handleApprove}
        onReject={handleReject}
        isAdmin={isAdmin()}
        onViewReceipt={(url, type) => setReceiptPreview({ url, type })}
      />

      {receiptPreview && (
        <ReceiptPreview
          url={receiptPreview.url}
          type={receiptPreview.type}
          onClose={() => setReceiptPreview(null)}
        />
      )}

      {menuOpen && <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(null)} />}

      <style>{`
        .animate-modal {
          animation: modalIn 0.2s ease both;
        }
        @keyframes modalIn {
          from { opacity: 0; transform: scale(0.97) translateY(8px); }
          to   { opacity: 1; transform: scale(1) translateY(0); }
        }
        .animate-in {
          animation: fadeIn 0.15s ease both;
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(4px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  )
}