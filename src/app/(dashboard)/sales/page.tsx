'use client'
import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/hooks/useAuth'
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer
} from 'recharts'
import {
  Plus, Search, Filter, X, MoreHorizontal, RefreshCw,
  CheckCircle, Clock, XCircle, DollarSign, TrendingUp,
  ShoppingCart, Award, ChevronDown, Eye, Edit2,
  AlertCircle, Banknote, Users, ArrowUpRight, Lock
} from 'lucide-react'
import toast from 'react-hot-toast'

// ─── Types ────────────────────────────────────────────────────
type SaleStatus = 'pending' | 'completed' | 'cancelled' | 'refunded'

interface Sale {
  id: string
  description: string
  quantity: number
  unit_price: number
  total_amount: number
  discount_percent: number
  final_amount: number
  status: SaleStatus
  sale_date: string
  notes: string
  client_id: string
  employee_id: string
  clients?: { company_name: string }
  users?: { full_name: string }
  commissions?: { commission_amount: number; status: string }[]
}

interface Client { id: string; company_name: string }

// ─── Constants ────────────────────────────────────────────────
const STATUS_CONFIG: Record<SaleStatus, {
  label: string; bg: string; text: string; dot: string; Icon: any
}> = {
  pending:   { label: 'Pendiente',  bg: 'bg-amber-50',  text: 'text-amber-700',  dot: 'bg-amber-400',  Icon: Clock },
  completed: { label: 'Completada', bg: 'bg-green-50',  text: 'text-green-700',  dot: 'bg-green-500',  Icon: CheckCircle },
  cancelled: { label: 'Cancelada',  bg: 'bg-red-50',    text: 'text-red-600',    dot: 'bg-red-400',    Icon: XCircle },
  refunded:  { label: 'Reembolsada',bg: 'bg-gray-100',  text: 'text-gray-500',   dot: 'bg-gray-400',   Icon: RefreshCw },
}

const EMPTY_FORM = {
  client_id: '',
  description: '',
  quantity: 1,
  unit_price: 0,
  discount_percent: 0,
  status: 'pending' as SaleStatus,
  sale_date: new Date().toISOString().split('T')[0],
  notes: '',
}

// ─── Helpers ──────────────────────────────────────────────────
const fmt = (n: number) => `$${n.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const calcFinal = (qty: number, price: number, disc: number) =>
  Math.round(qty * price * (1 - disc / 100) * 100) / 100

// ─── Sub-components ───────────────────────────────────────────
function StatusBadge({ status }: { status: SaleStatus }) {
  const cfg = STATUS_CONFIG[status]
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${cfg.bg} ${cfg.text}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  )
}

function CustomTooltip({ active, payload, label }: any) {
  if (active && payload?.length) {
    return (
      <div className="bg-white border border-gray-100 rounded-xl p-3 shadow-lg text-xs">
        <p className="font-semibold text-gray-700 mb-2">{label}</p>
        {payload.map((p: any, i: number) => (
          <div key={i} className="flex items-center gap-2 mb-1">
            <div className="w-2 h-2 rounded-full" style={{ background: p.color }} />
            <span className="text-gray-500">{p.name}:</span>
            <span className="font-bold text-black">{fmt(p.value)}</span>
          </div>
        ))}
      </div>
    )
  }
  return null
}

// ─── Sale Modal ───────────────────────────────────────────────
function SaleModal({
  open, onClose, onSave, initial, title, clients, isAdmin
}: {
  open: boolean
  onClose: () => void
  onSave: (data: typeof EMPTY_FORM) => Promise<void>
  initial?: Partial<typeof EMPTY_FORM>
  title: string
  clients: Client[]
  isAdmin: boolean
}) {
  const [form, setForm] = useState({ ...EMPTY_FORM, ...initial })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setForm({ ...EMPTY_FORM, ...initial })
  }, [initial, open])

  const set = (k: string) => (e: React.ChangeEvent<any>) => {
    const val = ['quantity', 'unit_price', 'discount_percent'].includes(k)
      ? parseFloat(e.target.value) || 0
      : e.target.value
    setForm(f => ({ ...f, [k]: val }))
  }

  const finalAmount = calcFinal(form.quantity, form.unit_price, form.discount_percent)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.client_id)    return toast.error('Selecciona un cliente')
    if (!form.description)  return toast.error('La descripción es requerida')
    if (form.unit_price <= 0) return toast.error('El precio debe ser mayor a 0')
    setSaving(true)
    await onSave({ ...form })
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
            <p className="text-xs text-gray-400 mt-0.5">Completa los datos de la venta</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-xl bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition">
            <X size={15} className="text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">

          {/* Cliente */}
          <div>
            <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wide">
              Cliente <span className="text-red-400">*</span>
            </label>
            <select
              value={form.client_id}
              onChange={set('client_id')}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black transition bg-white"
            >
              <option value="">Seleccionar cliente...</option>
              {clients.map(c => <option key={c.id} value={c.id}>{c.company_name}</option>)}
            </select>
          </div>

          {/* Descripción */}
          <div>
            <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wide">
              Descripción <span className="text-red-400">*</span>
            </label>
            <input
              value={form.description}
              onChange={set('description')}
              placeholder="Producto o servicio vendido"
              className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black transition"
            />
          </div>

          {/* Precio row */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wide">Cantidad</label>
              <input
                type="number"
                min="1"
                value={form.quantity}
                onChange={set('quantity')}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black transition"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wide flex items-center gap-1.5">
                Precio Unitario
                {!isAdmin && <Lock size={10} className="text-gray-400" />}
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">$</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.unit_price}
                  onChange={set('unit_price')}
                  disabled={!isAdmin}
                  className={`w-full pl-7 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black transition ${
                    !isAdmin ? 'bg-gray-50 text-gray-400 cursor-not-allowed' : ''
                  }`}
                />
              </div>
              {!isAdmin && (
                <p className="text-[10px] text-gray-400 mt-1 flex items-center gap-1">
                  <Lock size={9} /> Solo el admin puede modificar precios
                </p>
              )}
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wide">Descuento %</label>
              <div className="relative">
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.5"
                  value={form.discount_percent}
                  onChange={set('discount_percent')}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black transition pr-8"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">%</span>
              </div>
            </div>
          </div>

          {/* Total Preview */}
          <div className={`rounded-xl p-4 border-2 ${finalAmount > 0 ? 'bg-black border-black' : 'bg-gray-50 border-gray-100'} transition-all duration-300`}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-xs font-medium ${finalAmount > 0 ? 'text-white/60' : 'text-gray-400'}`}>Total de la Venta</p>
                <p className={`text-2xl font-bold mt-0.5 tracking-tight ${finalAmount > 0 ? 'text-white' : 'text-gray-300'}`}>
                  {fmt(finalAmount)}
                </p>
              </div>
              {form.discount_percent > 0 && (
                <div className="text-right">
                  <p className={`text-xs ${finalAmount > 0 ? 'text-white/60' : 'text-gray-400'}`}>Sin descuento</p>
                  <p className={`text-sm font-semibold line-through ${finalAmount > 0 ? 'text-white/40' : 'text-gray-300'}`}>
                    {fmt(form.quantity * form.unit_price)}
                  </p>
                  <span className={`text-xs font-bold px-2 py-0.5 rounded-full mt-1 inline-block ${
                    finalAmount > 0 ? 'bg-white/20 text-white' : 'bg-gray-200 text-gray-500'
                  }`}>
                    -{form.discount_percent}% OFF
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Date & Status */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wide">Fecha</label>
              <input
                type="date"
                value={form.sale_date}
                onChange={set('sale_date')}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black transition"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wide">Estado</label>
              <select
                value={form.status}
                onChange={set('status')}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black transition bg-white"
              >
                <option value="pending">Pendiente</option>
                <option value="completed">Completada</option>
                <option value="cancelled">Cancelada</option>
                <option value="refunded">Reembolsada</option>
              </select>
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wide">Notas</label>
            <textarea
              value={form.notes}
              onChange={set('notes')}
              placeholder="Observaciones de la venta..."
              rows={2}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black transition resize-none"
            />
          </div>

          {/* Commission Preview */}
          <div className="flex items-center gap-3 bg-gray-50 rounded-xl p-3 border border-gray-100">
            <div className="w-8 h-8 bg-black rounded-xl flex items-center justify-center flex-shrink-0">
              <Award size={14} className="text-white" />
            </div>
            <div>
              <p className="text-xs font-semibold text-black">Comisión estimada (5%)</p>
              <p className="text-xs text-gray-500 mt-0.5">
                Si la venta se completa → <span className="font-bold text-black">{fmt(finalAmount * 0.05)}</span>
              </p>
            </div>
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
                : <><CheckCircle size={14} /> Guardar Venta</>
              }
            </button>
          </div>
        </form>
      </div>

      <style>{`
        .animate-modal {
          animation: modalIn 0.2s ease both;
        }
        @keyframes modalIn {
          from { opacity: 0; transform: scale(0.97) translateY(8px); }
          to   { opacity: 1; transform: scale(1) translateY(0); }
        }
      `}</style>
    </div>
  )
}

// ─── Detail Drawer ────────────────────────────────────────────
function SaleDrawer({
  sale, onClose, onEdit, onStatusChange, isAdmin
}: {
  sale: Sale | null
  onClose: () => void
  onEdit: () => void
  onStatusChange: (id: string, status: SaleStatus) => Promise<void>
  isAdmin: boolean
}) {
  const [changing, setChanging] = useState(false)

  if (!sale) return null
  const cfg = STATUS_CONFIG[sale.status]
  const commission = sale.commissions?.[0]

  const handleStatus = async (newStatus: SaleStatus) => {
    setChanging(true)
    await onStatusChange(sale.id, newStatus)
    setChanging(false)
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
            <div className="flex gap-2">
              <button onClick={onEdit}
                className="flex items-center gap-1.5 px-3 py-1.5 border border-gray-200 rounded-xl text-xs font-medium text-gray-600 hover:bg-gray-50 transition">
                <Edit2 size={12} /> Editar
              </button>
            </div>
          </div>

          {/* Main Info */}
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 bg-black rounded-2xl flex items-center justify-center flex-shrink-0">
              <ShoppingCart size={22} className="text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="font-bold text-black text-lg leading-tight truncate">{sale.description}</h2>
              <p className="text-sm text-gray-400 mt-0.5">{sale.clients?.company_name || 'Sin cliente'}</p>
              <div className="mt-2"><StatusBadge status={sale.status} /></div>
            </div>
          </div>
        </div>

        {/* Amount Hero */}
        <div className="mx-6 my-5 bg-black rounded-2xl p-5">
          <p className="text-white/50 text-xs font-medium uppercase tracking-wide mb-1">Monto Total</p>
          <p className="text-3xl font-bold text-white tracking-tight">{fmt(sale.final_amount || sale.total_amount)}</p>
          {(sale.discount_percent || 0) > 0 && (
            <div className="flex items-center gap-2 mt-2">
              <span className="text-white/40 text-sm line-through">{fmt(sale.total_amount)}</span>
              <span className="text-xs bg-white/20 text-white px-2 py-0.5 rounded-full font-medium">
                -{sale.discount_percent}% OFF
              </span>
            </div>
          )}
          <div className="grid grid-cols-3 gap-3 mt-4 pt-4 border-t border-white/10">
            {[
              { label: 'Cant.', value: sale.quantity },
              { label: 'P. Unit.', value: fmt(sale.unit_price) },
              { label: 'Descuento', value: `${sale.discount_percent || 0}%` },
            ].map(({ label, value }) => (
              <div key={label}>
                <p className="text-white/40 text-[10px] font-medium uppercase tracking-wide">{label}</p>
                <p className="text-white font-bold text-sm mt-0.5">{value}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Details */}
        <div className="px-6 space-y-5 flex-1">

          {/* Change Status */}
          <div>
            <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Cambiar Estado</h4>
            <div className="grid grid-cols-2 gap-2">
              {(Object.keys(STATUS_CONFIG) as SaleStatus[]).map(s => {
                const c = STATUS_CONFIG[s]
                const Icon = c.Icon
                const isCurrent = sale.status === s
                return (
                  <button
                    key={s}
                    onClick={() => !isCurrent && handleStatus(s)}
                    disabled={isCurrent || changing || (!isAdmin && s === 'refunded')}
                    className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-medium border transition ${
                      isCurrent
                        ? 'bg-black text-white border-black'
                        : 'bg-white text-gray-600 border-gray-200 hover:border-gray-400 hover:bg-gray-50'
                    } disabled:opacity-40 disabled:cursor-not-allowed`}
                  >
                    <Icon size={12} />
                    {c.label}
                    {isCurrent && <CheckCircle size={11} className="ml-auto text-white/70" />}
                  </button>
                )
              })}
            </div>
            {!isAdmin && (
              <p className="text-[10px] text-gray-400 flex items-center gap-1 mt-2">
                <Lock size={9} /> Reembolsos solo los puede hacer el administrador
              </p>
            )}
          </div>

          {/* Info grid */}
          <div>
            <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Información</h4>
            <div className="space-y-2">
              {[
                { label: 'Vendedor',  value: sale.users?.full_name, icon: Users },
                { label: 'Cliente',   value: sale.clients?.company_name, icon: Users },
                { label: 'Fecha',     value: new Date(sale.sale_date + 'T00:00:00').toLocaleDateString('es-MX', { year: 'numeric', month: 'long', day: 'numeric' }), icon: Clock },
              ].map(({ label, value, icon: Icon }) => value && (
                <div key={label} className="flex items-center justify-between py-2 border-b border-gray-50">
                  <div className="flex items-center gap-2">
                    <Icon size={12} className="text-gray-400" />
                    <span className="text-xs text-gray-400 font-medium">{label}</span>
                  </div>
                  <span className="text-xs font-semibold text-black">{value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Commission */}
          <div className={`rounded-xl p-4 border ${
            commission
              ? commission.status === 'paid'   ? 'bg-green-50 border-green-100'
              : commission.status === 'approved'? 'bg-blue-50 border-blue-100'
              :                                   'bg-amber-50 border-amber-100'
              : 'bg-gray-50 border-gray-100'
          }`}>
            <div className="flex items-center gap-2 mb-2">
              <Award size={14} className="text-gray-600" />
              <span className="text-xs font-bold text-gray-700 uppercase tracking-wide">Comisión</span>
            </div>
            {commission ? (
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-lg font-bold text-black">{fmt(commission.commission_amount)}</p>
                  <p className="text-xs text-gray-500">Tasa: {sale.users?.full_name}</p>
                </div>
                <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                  commission.status === 'paid'    ? 'bg-green-100 text-green-700' :
                  commission.status === 'approved'? 'bg-blue-100 text-blue-700'  :
                                                    'bg-amber-100 text-amber-700'
                }`}>
                  {commission.status === 'paid' ? 'Pagada' : commission.status === 'approved' ? 'Aprobada' : 'Pendiente'}
                </span>
              </div>
            ) : (
              <p className="text-xs text-gray-500">
                {sale.status === 'completed'
                  ? 'Se generará automáticamente'
                  : 'Se generará al completar la venta'}
              </p>
            )}
          </div>

          {/* Notes */}
          {sale.notes && (
            <div>
              <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Notas</h4>
              <p className="text-sm text-gray-600 bg-gray-50 rounded-xl p-4 leading-relaxed">{sale.notes}</p>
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
          to   { transform: translateX(0);    opacity: 1; }
        }
      `}</style>
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────
export default function SalesPage() {
  const { user, isAdmin } = useAuth()
  const supabase = createClient()

  const [sales, setSales]             = useState<Sale[]>([])
  const [clients, setClients]         = useState<Client[]>([])
  const [loading, setLoading]         = useState(true)
  const [search, setSearch]           = useState('')
  const [filterStatus, setFilterStatus] = useState<SaleStatus | 'all'>('all')
  const [showModal, setShowModal]     = useState(false)
  const [editingSale, setEditingSale] = useState<Sale | null>(null)
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null)
  const [menuOpen, setMenuOpen]       = useState<string | null>(null)
  const [chartData, setChartData]     = useState<any[]>([])

  // Stats
  const [stats, setStats] = useState({
    totalRevenue: 0, completedCount: 0,
    pendingCount: 0, totalCommission: 0, conversionRate: 0
  })

  useEffect(() => {
    loadSales()
    loadClients()
  }, [])

  const loadClients = async () => {
    const { data } = await supabase.from('clients').select('id, company_name').eq('status', 'active')
    setClients(data || [])
  }

  const loadSales = async () => {
    setLoading(true)
    const query = supabase
      .from('sales')
      .select(`
        *,
        clients:client_id(company_name),
        users:employee_id(full_name),
        commissions(commission_amount, status)
      `)
      .order('created_at', { ascending: false })

    if (!isAdmin()) query.eq('employee_id', user?.id)

    const { data, error } = await query
    if (!error && data) {
      setSales(data as Sale[])
      calcStats(data as Sale[])
      buildChart(data as Sale[])
    }
    setLoading(false)
  }

  const calcStats = (data: Sale[]) => {
    const completed = data.filter(s => s.status === 'completed')
    const pending   = data.filter(s => s.status === 'pending')
    const revenue   = completed.reduce((a, s) => a + (s.final_amount || s.total_amount || 0), 0)
    const commission = data.flatMap(s => s.commissions || []).reduce((a, c) => a + (c.commission_amount || 0), 0)
    const total = data.filter(s => s.status !== 'cancelled').length
    setStats({
      totalRevenue: revenue,
      completedCount: completed.length,
      pendingCount: pending.length,
      totalCommission: commission,
      conversionRate: total > 0 ? Math.round(completed.length / total * 100) : 0,
    })
  }

  const buildChart = (data: Sale[]) => {
    const months: Record<string, number> = {}
    data
      .filter(s => s.status === 'completed')
      .forEach(s => {
        const key = s.sale_date?.substring(0, 7) || ''
        months[key] = (months[key] || 0) + (s.final_amount || 0)
      })
    const labels = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic']
    setChartData(
      Object.entries(months)
        .sort(([a], [b]) => a.localeCompare(b))
        .slice(-6)
        .map(([m, v]) => ({
          mes: labels[parseInt(m.split('-')[1]) - 1],
          ventas: v
        }))
    )
  }

  const handleCreate = async (form: typeof EMPTY_FORM) => {
    const final = calcFinal(form.quantity, form.unit_price, form.discount_percent)
    const { error } = await supabase.from('sales').insert({
      ...form,
      employee_id: user?.id,
      final_amount: final,
    })
    if (error) { toast.error('Error al registrar venta'); return }
    toast.success('Venta registrada exitosamente')
    setShowModal(false)
    loadSales()
  }

  const handleUpdate = async (form: typeof EMPTY_FORM) => {
    if (!editingSale) return
    const final = calcFinal(form.quantity, form.unit_price, form.discount_percent)

    // Empleado no puede cambiar precio
    const updateData: any = { ...form, final_amount: final }
    if (!isAdmin()) { delete updateData.unit_price }

    const { error } = await supabase.from('sales').update(updateData).eq('id', editingSale.id)
    if (error) { toast.error('Error al actualizar'); return }
    toast.success('Venta actualizada')
    setEditingSale(null)
    setShowModal(false)
    setSelectedSale(null)
    loadSales()
  }

  const handleStatusChange = async (id: string, status: SaleStatus) => {
    const { error } = await supabase.from('sales').update({ status }).eq('id', id)
    if (error) { toast.error('Error al cambiar estado'); return }
    toast.success(`Venta marcada como ${STATUS_CONFIG[status].label}`)
    // Update in place
    setSales(prev => prev.map(s => s.id === id ? { ...s, status } : s))
    setSelectedSale(prev => prev?.id === id ? { ...prev, status } : prev)
    loadSales()
  }

  const openEdit = (sale: Sale) => {
    setEditingSale(sale)
    setShowModal(true)
    setMenuOpen(null)
  }

  const filtered = sales.filter(s => {
    const q = search.toLowerCase()
    const match = !q ||
      s.description?.toLowerCase().includes(q) ||
      s.clients?.company_name?.toLowerCase().includes(q) ||
      s.users?.full_name?.toLowerCase().includes(q)
    const matchStatus = filterStatus === 'all' || s.status === filterStatus
    return match && matchStatus
  })

  const demoChart = chartData.length > 0 ? chartData : [
    { mes: 'Oct', ventas: 51000 },
    { mes: 'Nov', ventas: 67000 },
    { mes: 'Dic', ventas: 89000 },
    { mes: 'Ene', ventas: 74000 },
    { mes: 'Feb', ventas: 93000 },
    { mes: 'Mar', ventas: 112000 },
  ]

  return (
    <div className="space-y-6">

      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-black tracking-tight">Ventas</h1>
          <p className="text-sm text-gray-400 mt-0.5">
            {isAdmin() ? 'Todas las ventas del equipo' : 'Mis ventas registradas'}
          </p>
        </div>
        <button
          onClick={() => { setEditingSale(null); setShowModal(true) }}
          className="flex items-center gap-2 bg-black text-white px-5 py-2.5 rounded-xl text-sm font-medium hover:bg-gray-800 transition shadow-sm"
        >
          <Plus size={16} /> Nueva Venta
        </button>
      </div>

      {/* ── Stats ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Ingresos Totales',  value: `$${(stats.totalRevenue/1000).toFixed(1)}K`, icon: DollarSign, sub: 'Ventas completadas',      color: true },
          { label: 'Ventas Cerradas',   value: stats.completedCount.toString(),             icon: CheckCircle, sub: `${stats.conversionRate}% tasa de cierre`, color: false },
          { label: 'En Proceso',        value: stats.pendingCount.toString(),               icon: Clock,       sub: 'Ventas pendientes',        color: false },
          { label: 'Mis Comisiones',    value: `$${(stats.totalCommission/1000).toFixed(1)}K`, icon: Award,   sub: 'Total generado',           color: false },
        ].map(({ label, value, icon: Icon, sub, color }, i) => (
          <div key={i} className={`p-5 rounded-2xl border transition-all duration-300 ${
            color ? 'bg-black border-black' : 'bg-white border-gray-100 hover:shadow-sm'
          }`}>
            <div className="flex items-center justify-between mb-3">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                color ? 'bg-white/10' : 'bg-gray-50'
              }`}>
                <Icon size={16} className={color ? 'text-white' : 'text-gray-500'} />
              </div>
              <ArrowUpRight size={14} className={color ? 'text-white/30' : 'text-gray-300'} />
            </div>
            <p className={`text-2xl font-bold tracking-tight ${color ? 'text-white' : 'text-black'}`}>{value}</p>
            <p className={`text-xs mt-1 font-medium ${color ? 'text-white/50' : 'text-gray-400'}`}>{label}</p>
            <p className={`text-[11px] mt-0.5 ${color ? 'text-white/30' : 'text-gray-300'}`}>{sub}</p>
          </div>
        ))}
      </div>

      {/* ── Chart ── */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h3 className="font-semibold text-black text-sm">Evolución de Ventas</h3>
            <p className="text-xs text-gray-400 mt-0.5">Últimos 6 meses — solo ventas completadas</p>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-green-600 font-medium bg-green-50 px-3 py-1.5 rounded-full">
            <TrendingUp size={12} />
            +18% vs período anterior
          </div>
        </div>
        <ResponsiveContainer width="100%" height={140}>
          <AreaChart data={demoChart} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor="#000" stopOpacity={0.12} />
                <stop offset="95%" stopColor="#000" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
            <XAxis dataKey="mes" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false}
              tickFormatter={v => `$${(v / 1000).toFixed(0)}k`} />
            <Tooltip content={<CustomTooltip />} />
            <Area type="monotone" dataKey="ventas" name="Ventas" stroke="#000" fill="url(#salesGrad)"
              strokeWidth={2} dot={false} activeDot={{ r: 4, fill: '#000' }} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* ── Toolbar ── */}
      <div className="bg-white border border-gray-100 rounded-2xl p-4 flex items-center gap-3 flex-wrap shadow-sm">
        <div className="flex-1 min-w-48 flex items-center gap-2 bg-gray-50 border border-gray-100 rounded-xl px-4 py-2.5">
          <Search size={14} className="text-gray-400 flex-shrink-0" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Buscar venta, cliente, vendedor..."
            className="bg-transparent text-sm text-gray-700 placeholder-gray-400 outline-none flex-1"
          />
          {search && (
            <button onClick={() => setSearch('')}>
              <X size={12} className="text-gray-400 hover:text-black transition" />
            </button>
          )}
        </div>

        {/* Status tabs */}
        <div className="flex items-center gap-1 bg-gray-50 border border-gray-100 rounded-xl p-1">
          {([
            { key: 'all',       label: 'Todas' },
            { key: 'pending',   label: 'Pendientes' },
            { key: 'completed', label: 'Completadas' },
            { key: 'cancelled', label: 'Canceladas' },
          ] as const).map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setFilterStatus(key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                filterStatus === key ? 'bg-black text-white shadow-sm' : 'text-gray-500 hover:text-black'
              }`}
            >
              {label}
              <span className={`ml-1.5 text-[10px] font-bold ${
                filterStatus === key ? 'text-white/60' : 'text-gray-400'
              }`}>
                {key === 'all'
                  ? sales.length
                  : sales.filter(s => s.status === key).length}
              </span>
            </button>
          ))}
        </div>

        <span className="text-xs text-gray-400 font-medium ml-auto">
          {filtered.length} resultado{filtered.length !== 1 ? 's' : ''}
        </span>
      </div>

      {/* ── Table ── */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="flex flex-col items-center gap-3">
            <div className="animate-spin rounded-full h-8 w-8 border-2 border-black border-t-transparent" />
            <p className="text-sm text-gray-400">Cargando ventas...</p>
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-gray-100">
          <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center mb-4">
            <ShoppingCart size={28} className="text-gray-300" />
          </div>
          <p className="font-semibold text-gray-400">
            {search || filterStatus !== 'all' ? 'Sin resultados' : 'No hay ventas aún'}
          </p>
          <p className="text-sm text-gray-300 mt-1">
            {search ? `No se encontró "${search}"` : 'Registra tu primera venta'}
          </p>
          {!search && (
            <button
              onClick={() => { setEditingSale(null); setShowModal(true) }}
              className="mt-4 flex items-center gap-2 bg-black text-white px-4 py-2 rounded-xl text-sm font-medium hover:bg-gray-800 transition"
            >
              <Plus size={14} /> Registrar venta
            </button>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-50">
                {['Descripción', 'Cliente', 'Fecha', 'Monto', 'Descuento', 'Estado', 'Comisión', ''].map(h => (
                  <th key={h} className="px-5 py-3.5 text-left text-xs font-bold text-gray-400 uppercase tracking-wide">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.map(sale => {
                const comm = sale.commissions?.[0]
                return (
                  <tr
                    key={sale.id}
                    className="hover:bg-gray-50/70 transition-colors group cursor-pointer"
                    onClick={() => setSelectedSale(sale)}
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-gray-100 rounded-xl flex items-center justify-center flex-shrink-0">
                          <ShoppingCart size={14} className="text-gray-500" />
                        </div>
                        <div>
                          <p className="font-semibold text-sm text-black group-hover:underline decoration-gray-300 underline-offset-2 max-w-[160px] truncate">
                            {sale.description}
                          </p>
                          {isAdmin() && sale.users?.full_name && (
                            <p className="text-xs text-gray-400 mt-0.5">{sale.users.full_name}</p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <span className="text-sm text-gray-600">{sale.clients?.company_name || '—'}</span>
                    </td>
                    <td className="px-5 py-4">
                      <span className="text-sm text-gray-500">
                        {new Date(sale.sale_date + 'T00:00:00').toLocaleDateString('es-MX', {
                          day: '2-digit', month: 'short', year: 'numeric'
                        })}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-bold text-sm text-black">{fmt(sale.final_amount || sale.total_amount)}</p>
                      {sale.quantity > 1 && (
                        <p className="text-xs text-gray-400 mt-0.5">{sale.quantity} × {fmt(sale.unit_price)}</p>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      {(sale.discount_percent || 0) > 0 ? (
                        <span className="px-2 py-1 bg-green-50 text-green-700 rounded-lg text-xs font-medium">
                          -{sale.discount_percent}%
                        </span>
                      ) : (
                        <span className="text-gray-300 text-sm">—</span>
                      )}
                    </td>
                    <td className="px-5 py-4"><StatusBadge status={sale.status} /></td>
                    <td className="px-5 py-4">
                      {comm ? (
                        <div>
                          <p className="text-sm font-semibold text-black">{fmt(comm.commission_amount)}</p>
                          <span className={`text-[10px] font-medium ${
                            comm.status === 'paid'    ? 'text-green-600' :
                            comm.status === 'approved'? 'text-blue-600'  :
                                                        'text-amber-600'
                          }`}>
                            {comm.status === 'paid' ? '✓ Pagada' : comm.status === 'approved' ? '✓ Aprobada' : '⏳ Pendiente'}
                          </span>
                        </div>
                      ) : (
                        <span className="text-gray-300 text-xs">Sin comisión</span>
                      )}
                    </td>
                    <td className="px-5 py-4" onClick={e => e.stopPropagation()}>
                      <div className="relative">
                        <button
                          onClick={() => setMenuOpen(menuOpen === sale.id ? null : sale.id)}
                          className="w-8 h-8 rounded-xl hover:bg-gray-100 flex items-center justify-center transition opacity-0 group-hover:opacity-100"
                        >
                          <MoreHorizontal size={15} className="text-gray-500" />
                        </button>
                        {menuOpen === sale.id && (
                          <div className="absolute right-0 top-9 bg-white border border-gray-100 rounded-xl shadow-lg z-20 py-1 w-40 animate-in">
                            <button onClick={() => { setSelectedSale(sale); setMenuOpen(null) }}
                              className="flex items-center gap-2.5 w-full px-4 py-2.5 text-xs text-gray-600 hover:bg-gray-50 transition">
                              <Eye size={13} /> Ver detalle
                            </button>
                            <button onClick={() => openEdit(sale)}
                              className="flex items-center gap-2.5 w-full px-4 py-2.5 text-xs text-gray-600 hover:bg-gray-50 transition">
                              <Edit2 size={13} /> Editar
                            </button>
                            <div className="border-t border-gray-50 my-1" />
                            {(['pending','completed','cancelled'] as SaleStatus[])
                              .filter(s => s !== sale.status)
                              .map(s => (
                                <button
                                  key={s}
                                  onClick={() => { handleStatusChange(sale.id, s); setMenuOpen(null) }}
                                  className="flex items-center gap-2.5 w-full px-4 py-2.5 text-xs text-gray-600 hover:bg-gray-50 transition"
                                >
                                  <STATUS_CONFIG[s].Icon size={13} />
                                  → {STATUS_CONFIG[s].label}
                                </button>
                              ))}
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>

          {/* Footer */}
          <div className="px-5 py-3 border-t border-gray-50 flex items-center justify-between bg-gray-50/50">
            <span className="text-xs text-gray-400">
              {filtered.length} venta{filtered.length !== 1 ? 's' : ''} · Total:{' '}
              <span className="font-bold text-black">
                {fmt(filtered.reduce((a, s) => a + (s.final_amount || s.total_amount || 0), 0))}
              </span>
            </span>
            <div className="flex items-center gap-1.5 text-xs text-gray-400">
              <AlertCircle size={11} />
              Los precios solo los puede modificar el administrador
            </div>
          </div>
        </div>
      )}

      {/* ── Modals ── */}
      <SaleModal
        open={showModal}
        onClose={() => { setShowModal(false); setEditingSale(null) }}
        onSave={editingSale ? handleUpdate : handleCreate}
        initial={editingSale ? {
          client_id:        editingSale.client_id,
          description:      editingSale.description,
          quantity:         editingSale.quantity,
          unit_price:       editingSale.unit_price,
          discount_percent: editingSale.discount_percent || 0,
          status:           editingSale.status,
          sale_date:        editingSale.sale_date,
          notes:            editingSale.notes,
        } : undefined}
        title={editingSale ? 'Editar Venta' : 'Nueva Venta'}
        clients={clients}
        isAdmin={isAdmin()}
      />

      <SaleDrawer
        sale={selectedSale}
        onClose={() => setSelectedSale(null)}
        onEdit={() => { openEdit(selectedSale!); setSelectedSale(null) }}
        onStatusChange={handleStatusChange}
        isAdmin={isAdmin()}
      />

      {menuOpen && <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(null)} />}

      <style>{`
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