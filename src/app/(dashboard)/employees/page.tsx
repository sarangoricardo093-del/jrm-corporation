'use client'
import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/hooks/useAuth'
import {
  Plus, Search, X, MoreHorizontal, RefreshCw,
  CheckCircle, Clock, XCircle, Shield, ShieldOff,
  User, Mail, Phone, Building2, Award, Edit2,
  Eye, Trash2, ArrowUpRight, TrendingUp, TrendingDown,
  DollarSign, ShoppingCart, Star, Crown, Lock,
  Unlock, UserCheck, UserX, Settings, ChevronDown,
  BarChart3, AlertCircle, Percent
} from 'lucide-react'
import toast from 'react-hot-toast'

// ─── Types ────────────────────────────────────────────────────
type UserStatus = 'pending' | 'active' | 'suspended'
type RoleName   = 'admin' | 'manager' | 'employee'

interface Employee {
  id: string
  email: string
  full_name: string
  phone: string | null
  avatar_url: string | null
  department: string | null
  position: string | null
  status: UserStatus
  commission_rate: number
  hire_date: string
  created_at: string
  role_id: string
  roles?: { id: string; name: RoleName; level: number }
  // Aggregated
  total_sales?: number
  total_revenue?: number
  total_commissions?: number
  sales_count?: number
}

interface Role {
  id: string
  name: RoleName
  description: string
  level: number
}

// ─── Constants ────────────────────────────────────────────────
const STATUS_CONFIG: Record<UserStatus, {
  label: string; bg: string; text: string; dot: string; Icon: any
}> = {
  pending:   { label: 'Pendiente',   bg: 'bg-amber-50',  text: 'text-amber-700',  dot: 'bg-amber-400',  Icon: Clock },
  active:    { label: 'Activo',      bg: 'bg-green-50',  text: 'text-green-700',  dot: 'bg-green-500',  Icon: CheckCircle },
  suspended: { label: 'Suspendido',  bg: 'bg-red-50',    text: 'text-red-600',    dot: 'bg-red-400',    Icon: XCircle },
}

const ROLE_CONFIG: Record<RoleName, { label: string; bg: string; text: string; Icon: any }> = {
  admin:    { label: 'Admin',    bg: 'bg-black',     text: 'text-white',      Icon: Crown },
  manager:  { label: 'Gerente',  bg: 'bg-gray-700',  text: 'text-white',      Icon: Shield },
  employee: { label: 'Empleado', bg: 'bg-gray-100',  text: 'text-gray-700',   Icon: User },
}

const DEPARTMENTS = [
  'Ventas', 'Marketing', 'Operaciones', 'Finanzas',
  'Recursos Humanos', 'Tecnología', 'Legal', 'Dirección'
]

const fmt = (n: number) =>
  `$${n.toLocaleString('es-MX', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`

// ─── Avatar ───────────────────────────────────────────────────
function Avatar({ name, size = 'md', url }: {
  name: string; size?: 'sm' | 'md' | 'lg' | 'xl'; url?: string | null
}) {
  const initials = name?.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2) || '??'
  const sizes    = {
    sm: 'w-8 h-8 text-xs', md: 'w-10 h-10 text-sm',
    lg: 'w-12 h-12 text-base', xl: 'w-16 h-16 text-xl'
  }
  const colors   = ['bg-black','bg-gray-700','bg-gray-600','bg-gray-800','bg-gray-500']
  const color    = colors[(name?.charCodeAt(0) || 0) % colors.length]
  if (url) return (
    <img src={url} alt={name}
      className={`${sizes[size]} rounded-xl object-cover flex-shrink-0 border border-gray-100`} />
  )
  return (
    <div className={`${sizes[size]} ${color} rounded-xl flex items-center justify-center text-white font-bold flex-shrink-0`}>
      {initials}
    </div>
  )
}

function StatusBadge({ status }: { status: UserStatus }) {
  const cfg = STATUS_CONFIG[status]
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${cfg.bg} ${cfg.text}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  )
}

function RoleBadge({ role }: { role: RoleName }) {
  const cfg = ROLE_CONFIG[role]
  const Icon = cfg.Icon
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${cfg.bg} ${cfg.text}`}>
      <Icon size={10} />
      {cfg.label}
    </span>
  )
}

// ─── Rank Medal ───────────────────────────────────────────────
function RankMedal({ rank }: { rank: number }) {
  if (rank === 1) return <span className="text-base">🥇</span>
  if (rank === 2) return <span className="text-base">🥈</span>
  if (rank === 3) return <span className="text-base">🥉</span>
  return <span className="text-xs text-gray-400 font-bold w-5 text-center">#{rank}</span>
}

// ─── Employee Modal ───────────────────────────────────────────
function EmployeeModal({
  open, onClose, onSave, initial, title, roles
}: {
  open: boolean
  onClose: () => void
  onSave: (data: any) => Promise<void>
  initial?: Partial<Employee>
  title: string
  roles: Role[]
}) {
  const [form, setForm] = useState({
    full_name:       initial?.full_name       || '',
    email:           initial?.email           || '',
    phone:           initial?.phone           || '',
    department:      initial?.department      || '',
    position:        initial?.position        || '',
    role_id:         initial?.role_id         || '',
    status:          initial?.status          || 'active' as UserStatus,
    commission_rate: initial?.commission_rate ?? 5,
    hire_date:       initial?.hire_date       || new Date().toISOString().split('T')[0],
  })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setForm({
      full_name:       initial?.full_name       || '',
      email:           initial?.email           || '',
      phone:           initial?.phone           || '',
      department:      initial?.department      || '',
      position:        initial?.position        || '',
      role_id:         initial?.role_id         || '',
      status:          initial?.status          || 'active',
      commission_rate: initial?.commission_rate ?? 5,
      hire_date:       initial?.hire_date       || new Date().toISOString().split('T')[0],
    })
  }, [initial, open])

  const set = (k: string) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const val = k === 'commission_rate' ? parseFloat(e.target.value) || 0 : e.target.value
    setForm(f => ({ ...f, [k]: val }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.full_name.trim()) return toast.error('El nombre es requerido')
    if (!form.role_id)          return toast.error('Selecciona un rol')
    setSaving(true)
    await onSave(form)
    setSaving(false)
  }

  if (!open) return null

  const InputRow = ({ label, children }: { label: string; children: React.ReactNode }) => (
    <div>
      <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wide">{label}</label>
      {children}
    </div>
  )

  const inputCls = "w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent transition"

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto animate-modal">

        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between rounded-t-2xl z-10">
          <div>
            <h2 className="font-bold text-black text-lg">{title}</h2>
            <p className="text-xs text-gray-400 mt-0.5">Gestiona la información del empleado</p>
          </div>
          <button onClick={onClose}
            className="w-8 h-8 rounded-xl bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition">
            <X size={15} className="text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">

          {/* Personal */}
          <div>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Información personal</p>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <InputRow label="Nombre completo *">
                  <input value={form.full_name} onChange={set('full_name')}
                    placeholder="Juan Ramírez García" className={inputCls} />
                </InputRow>
              </div>
              <InputRow label="Correo electrónico">
                <input type="email" value={form.email} onChange={set('email')}
                  placeholder="juan@empresa.com" className={inputCls} />
              </InputRow>
              <InputRow label="Teléfono">
                <input value={form.phone} onChange={set('phone')}
                  placeholder="+52 55 0000 0000" className={inputCls} />
              </InputRow>
            </div>
          </div>

          <div className="h-px bg-gray-50" />

          {/* Work */}
          <div>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Información laboral</p>
            <div className="grid grid-cols-2 gap-3">
              <InputRow label="Departamento">
                <select value={form.department} onChange={set('department')} className={`${inputCls} bg-white`}>
                  <option value="">Seleccionar...</option>
                  {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </InputRow>
              <InputRow label="Cargo / Posición">
                <input value={form.position} onChange={set('position')}
                  placeholder="Ejecutivo de Ventas" className={inputCls} />
              </InputRow>
              <InputRow label="Fecha de ingreso">
                <input type="date" value={form.hire_date} onChange={set('hire_date')} className={inputCls} />
              </InputRow>
              <InputRow label="Tasa de comisión (%)">
                <div className="relative">
                  <input type="number" min="0" max="100" step="0.5"
                    value={form.commission_rate} onChange={set('commission_rate')}
                    className={`${inputCls} pr-8`} />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">%</span>
                </div>
              </InputRow>
            </div>
          </div>

          <div className="h-px bg-gray-50" />

          {/* Access */}
          <div>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Acceso y permisos</p>
            <div className="grid grid-cols-2 gap-3">
              <InputRow label="Rol *">
                <select value={form.role_id} onChange={set('role_id')} className={`${inputCls} bg-white`}>
                  <option value="">Seleccionar rol...</option>
                  {roles.map(r => (
                    <option key={r.id} value={r.id}>
                      {r.name === 'admin' ? '👑 Admin' : r.name === 'manager' ? '🛡 Gerente' : '👤 Empleado'}
                      {' — '}{r.description}
                    </option>
                  ))}
                </select>
              </InputRow>
              <InputRow label="Estado">
                <select value={form.status} onChange={set('status')} className={`${inputCls} bg-white`}>
                  <option value="pending">⏳ Pendiente</option>
                  <option value="active">✅ Activo</option>
                  <option value="suspended">🚫 Suspendido</option>
                </select>
              </InputRow>
            </div>

            {/* Role preview */}
            {form.role_id && (
              <div className="mt-3 flex items-center gap-3 bg-gray-50 rounded-xl p-3 border border-gray-100">
                <div className="w-8 h-8 bg-black rounded-xl flex items-center justify-center">
                  <Shield size={14} className="text-white" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-black">
                    {roles.find(r => r.id === form.role_id)?.name === 'admin'
                      ? 'Acceso total al sistema incluyendo configuración'
                      : roles.find(r => r.id === form.role_id)?.name === 'manager'
                      ? 'Acceso intermedio — puede aprobar gastos y ver reportes'
                      : 'Acceso estándar — ventas, clientes y gastos propios'}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Commission preview */}
          <div className="flex items-center gap-3 bg-black rounded-xl p-4">
            <div className="w-9 h-9 bg-white/10 rounded-xl flex items-center justify-center">
              <Award size={16} className="text-white" />
            </div>
            <div>
              <p className="text-white/60 text-xs font-medium">Comisión por venta de $100,000</p>
              <p className="text-white font-bold text-lg">
                {fmt(100000 * form.commission_rate / 100)}
                <span className="text-white/40 text-sm font-normal ml-1">({form.commission_rate}%)</span>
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
                : <><CheckCircle size={14} /> Guardar Empleado</>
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

// ─── Employee Drawer ──────────────────────────────────────────
function EmployeeDrawer({
  employee, onClose, onEdit, onStatusChange, onDelete, rank
}: {
  employee: Employee | null
  onClose: () => void
  onEdit: () => void
  onStatusChange: (id: string, status: UserStatus) => Promise<void>
  onDelete: (id: string) => Promise<void>
  rank: number
}) {
  const [acting, setActing] = useState(false)
  if (!employee) return null

  const roleName = employee.roles?.name || 'employee'
  const actions: { label: string; status: UserStatus; Icon: any; color: string }[] = [
    { label: 'Activar',    status: 'active',    Icon: UserCheck, color: 'text-green-600 hover:bg-green-50' },
    { label: 'Suspender',  status: 'suspended', Icon: UserX,     color: 'text-red-500   hover:bg-red-50' },
    { label: 'Pendiente',  status: 'pending',   Icon: Clock,     color: 'text-amber-600 hover:bg-amber-50' },
  ].filter(a => a.status !== employee.status)

  return (
    <div className="fixed inset-0 z-40 flex">
      <div className="flex-1 bg-black/20 backdrop-blur-sm" onClick={onClose} />
      <div className="w-[440px] bg-white shadow-2xl flex flex-col animate-drawer overflow-y-auto">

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
              <button onClick={() => onDelete(employee.id)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-red-50 border border-red-100 rounded-xl text-xs font-medium text-red-600 hover:bg-red-100 transition">
                <Trash2 size={12} /> Eliminar
              </button>
            </div>
          </div>

          {/* Profile */}
          <div className="flex items-start gap-4">
            <div className="relative">
              <Avatar name={employee.full_name} size="xl" url={employee.avatar_url} />
              <div className={`absolute -bottom-1 -right-1 w-5 h-5 rounded-full border-2 border-white flex items-center justify-center ${
                employee.status === 'active' ? 'bg-green-500' :
                employee.status === 'pending' ? 'bg-amber-400' : 'bg-red-400'
              }`} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-bold text-black text-xl leading-tight">{employee.full_name}</h2>
                {rank <= 3 && <RankMedal rank={rank} />}
              </div>
              <p className="text-sm text-gray-400 mt-0.5">{employee.position || 'Sin cargo asignado'}</p>
              <div className="flex items-center gap-2 mt-2 flex-wrap">
                <RoleBadge role={roleName} />
                <StatusBadge status={employee.status} />
              </div>
            </div>
          </div>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-3 gap-3 p-6 border-b border-gray-100">
          {[
            { label: 'Ventas',    value: employee.sales_count   || 0,                       suffix: '',  icon: ShoppingCart },
            { label: 'Ingresos',  value: employee.total_revenue || 0,    format: true,                   icon: DollarSign },
            { label: 'Comisión',  value: employee.total_commissions || 0, format: true,                  icon: Award },
          ].map(({ label, value, format, icon: Icon }) => (
            <div key={label} className="bg-gray-50 rounded-xl p-3 text-center">
              <Icon size={14} className="text-gray-400 mx-auto mb-1" />
              <p className="font-bold text-black text-sm">
                {format ? fmt(value as number) : value}
              </p>
              <p className="text-[10px] text-gray-400 font-medium uppercase tracking-wide mt-0.5">{label}</p>
            </div>
          ))}
        </div>

        <div className="p-6 space-y-5 flex-1">

          {/* Ranking */}
          {rank <= 10 && (
            <div className="flex items-center gap-3 bg-black rounded-xl p-4">
              <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center">
                <BarChart3 size={18} className="text-white" />
              </div>
              <div>
                <p className="text-white/50 text-xs font-medium uppercase tracking-wide">Ranking empresarial</p>
                <p className="text-white font-bold text-lg">
                  #{rank} <span className="text-white/40 text-sm font-normal">de la empresa</span>
                </p>
              </div>
              <RankMedal rank={rank} />
            </div>
          )}

          {/* Contact */}
          <div>
            <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Contacto</h4>
            <div className="space-y-2.5">
              {[
                { Icon: Mail,     value: employee.email,      href: `mailto:${employee.email}` },
                { Icon: Phone,    value: employee.phone,      href: `tel:${employee.phone}` },
                { Icon: Building2,value: employee.department, href: null },
              ].map(({ Icon, value, href }) => value && (
                <div key={value}
                  className={`flex items-center gap-3 ${href ? 'cursor-pointer group' : ''}`}
                  onClick={() => href && window.open(href)}>
                  <div className={`w-8 h-8 bg-gray-50 rounded-xl flex items-center justify-center flex-shrink-0 ${
                    href ? 'group-hover:bg-black transition-all' : ''
                  }`}>
                    <Icon size={14} className={`text-gray-500 ${href ? 'group-hover:text-white transition-colors' : ''}`} />
                  </div>
                  <span className={`text-sm text-gray-600 ${href ? 'group-hover:text-black transition' : ''}`}>
                    {value}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Details */}
          <div>
            <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Información laboral</h4>
            <div className="space-y-2">
              {[
                { label: 'Cargo',          value: employee.position },
                { label: 'Ingreso',        value: employee.hire_date ? new Date(employee.hire_date + 'T00:00:00').toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' }) : null },
                { label: 'Comisión',       value: `${employee.commission_rate}% por venta` },
                { label: 'Registrado',     value: new Date(employee.created_at).toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' }) },
              ].map(({ label, value }) => value && (
                <div key={label} className="flex items-center justify-between py-2 border-b border-gray-50">
                  <span className="text-xs text-gray-400 font-medium">{label}</span>
                  <span className="text-xs font-semibold text-black">{value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Status actions */}
          <div>
            <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Cambiar estado</h4>
            <div className="space-y-2">
              {actions.map(({ label, status, Icon, color }) => (
                <button key={status}
                  onClick={async () => { setActing(true); await onStatusChange(employee.id, status); setActing(false) }}
                  disabled={acting}
                  className={`flex items-center gap-3 w-full px-4 py-3 rounded-xl border border-gray-100 text-sm font-medium transition ${color} disabled:opacity-50`}>
                  {acting ? <RefreshCw size={14} className="animate-spin" /> : <Icon size={14} />}
                  {label} empleado
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
      <style>{`
        .animate-drawer {
          animation: drawerIn 0.25s ease both;
        }
        @keyframes drawerIn {
          from { transform: translateX(100%); }
          to   { transform: translateX(0); }
        }
      `}</style>
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────
export default function EmployeesPage() {
  const { user } = useAuth()
  const supabase  = createClient()

  const [employees, setEmployees]         = useState<Employee[]>([])
  const [roles, setRoles]                 = useState<Role[]>([])
  const [loading, setLoading]             = useState(true)
  const [search, setSearch]               = useState('')
  const [filterStatus, setFilterStatus]   = useState<UserStatus | 'all'>('all')
  const [filterRole, setFilterRole]       = useState<RoleName | 'all'>('all')
  const [filterDept, setFilterDept]       = useState('all')
  const [showModal, setShowModal]         = useState(false)
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null)
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null)
  const [menuOpen, setMenuOpen]           = useState<string | null>(null)
  const [viewMode, setViewMode]           = useState<'table' | 'grid'>('table')

  const [stats, setStats] = useState({
    total: 0, active: 0, pending: 0,
    suspended: 0, totalRevenue: 0
  })

  useEffect(() => {
    loadRoles()
    loadEmployees()
  }, [])

  const loadRoles = async () => {
    const { data } = await supabase.from('roles').select('*').order('level', { ascending: false })
    setRoles(data || [])
  }

  const loadEmployees = async () => {
    setLoading(true)

    // Load employees with their roles
    const { data: empData } = await supabase
      .from('users')
      .select('*, roles(id, name, level)')
      .order('created_at', { ascending: false })

    if (!empData) { setLoading(false); return }

    // Load sales aggregates
    const { data: salesData } = await supabase
      .from('sales')
      .select('employee_id, final_amount, status')

    // Load commissions aggregates
    const { data: commData } = await supabase
      .from('commissions')
      .select('employee_id, commission_amount')

    // Merge
    const enriched = empData.map(emp => {
      const empSales     = salesData?.filter(s => s.employee_id === emp.id) || []
      const completed    = empSales.filter(s => s.status === 'completed')
      const empComms     = commData?.filter(c => c.employee_id === emp.id) || []
      return {
        ...emp,
        sales_count:       completed.length,
        total_revenue:     completed.reduce((a, s) => a + (s.final_amount || 0), 0),
        total_commissions: empComms.reduce((a, c) => a + (c.commission_amount || 0), 0),
      }
    }) as Employee[]

    // Sort by revenue for ranking
    const sorted = [...enriched].sort((a, b) => (b.total_revenue || 0) - (a.total_revenue || 0))
    setEmployees(sorted)

    setStats({
      total:        enriched.length,
      active:       enriched.filter(e => e.status === 'active').length,
      pending:      enriched.filter(e => e.status === 'pending').length,
      suspended:    enriched.filter(e => e.status === 'suspended').length,
      totalRevenue: enriched.reduce((a, e) => a + (e.total_revenue || 0), 0),
    })

    setLoading(false)
  }

  const handleCreate = async (form: any) => {
    toast.error('Para crear empleados, el usuario debe registrarse primero y luego aprobarlo aquí.')
  }

  const handleUpdate = async (form: any) => {
    if (!editingEmployee) return
    const { error } = await supabase
      .from('users')
      .update({
        full_name:       form.full_name,
        phone:           form.phone,
        department:      form.department,
        position:        form.position,
        role_id:         form.role_id,
        status:          form.status,
        commission_rate: form.commission_rate,
        hire_date:       form.hire_date,
      })
      .eq('id', editingEmployee.id)

    if (error) { toast.error('Error al actualizar empleado'); return }
    toast.success('Empleado actualizado exitosamente')
    setEditingEmployee(null)
    setShowModal(false)
    setSelectedEmployee(null)
    loadEmployees()
  }

  const handleStatusChange = async (id: string, status: UserStatus) => {
    const { error } = await supabase.from('users').update({ status }).eq('id', id)
    if (error) { toast.error('Error al cambiar estado'); return }
    const label = STATUS_CONFIG[status].label
    toast.success(`Empleado marcado como ${label}`)
    setEmployees(prev => prev.map(e => e.id === id ? { ...e, status } : e))
    setSelectedEmployee(prev => prev?.id === id ? { ...prev, status } : prev)
    loadEmployees()
  }

  const handleApprove = async (id: string) => {
    await handleStatusChange(id, 'active')
  }

  const handleDelete = async (id: string) => {
    if (!confirm('¿Eliminar este empleado? Se eliminarán todos sus datos relacionados.')) return
    const { error } = await supabase.from('users').delete().eq('id', id)
    if (error) { toast.error('Error al eliminar'); return }
    toast.success('Empleado eliminado')
    setSelectedEmployee(null)
    setMenuOpen(null)
    loadEmployees()
  }

  const openEdit = (emp: Employee) => {
    setEditingEmployee(emp)
    setShowModal(true)
    setMenuOpen(null)
  }

  // Get rank of employee in sorted list
  const getRank = (id: string) => employees.findIndex(e => e.id === id) + 1

  const departments = [...new Set(employees.map(e => e.department).filter(Boolean) as string[])]

  const filtered = employees.filter(e => {
    const q = search.toLowerCase()
    const matchSearch = !q ||
      e.full_name?.toLowerCase().includes(q) ||
      e.email?.toLowerCase().includes(q) ||
      e.department?.toLowerCase().includes(q) ||
      e.position?.toLowerCase().includes(q)
    const matchStatus = filterStatus === 'all' || e.status === filterStatus
    const matchRole   = filterRole   === 'all' || e.roles?.name === filterRole
    const matchDept   = filterDept   === 'all' || e.department  === filterDept
    return matchSearch && matchStatus && matchRole && matchDept
  })

  const pendingEmployees = employees.filter(e => e.status === 'pending')

  return (
    <div className="space-y-6">

      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-black tracking-tight">Empleados</h1>
          <p className="text-sm text-gray-400 mt-0.5">
            Gestión de equipo · {stats.active} activos de {stats.total} registrados
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => { setEditingEmployee(null); setShowModal(true) }}
            className="flex items-center gap-2 bg-black text-white px-5 py-2.5 rounded-xl text-sm font-medium hover:bg-gray-800 transition shadow-sm"
          >
            <Settings size={15} /> Gestionar roles
          </button>
        </div>
      </div>

      {/* ── Pending Alert ── */}
      {pendingEmployees.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 bg-amber-400 rounded-xl flex items-center justify-center flex-shrink-0">
                <Clock size={18} className="text-white" />
              </div>
              <div>
                <p className="font-semibold text-amber-800 text-sm">
                  {pendingEmployees.length} empleado{pendingEmployees.length > 1 ? 's' : ''} esperando aprobación
                </p>
                <p className="text-xs text-amber-600 mt-0.5">
                  Aprueba su acceso para que puedan usar el sistema
                </p>
              </div>
            </div>
            <button onClick={() => setFilterStatus('pending')}
              className="text-xs font-semibold text-amber-700 bg-amber-100 hover:bg-amber-200 px-3 py-1.5 rounded-lg transition flex-shrink-0">
              Ver pendientes
            </button>
          </div>
          {/* Pending list */}
          <div className="mt-4 space-y-2">
            {pendingEmployees.slice(0, 3).map(emp => (
              <div key={emp.id}
                className="flex items-center justify-between bg-white/60 rounded-xl px-4 py-3">
                <div className="flex items-center gap-3">
                  <Avatar name={emp.full_name} size="sm" />
                  <div>
                    <p className="text-sm font-semibold text-black">{emp.full_name}</p>
                    <p className="text-xs text-gray-500">{emp.email}</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => handleApprove(emp.id)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded-lg text-xs font-medium transition">
                    <CheckCircle size={12} /> Aprobar
                  </button>
                  <button onClick={() => handleStatusChange(emp.id, 'suspended')}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 border border-red-100 rounded-lg text-xs font-medium transition">
                    <XCircle size={12} /> Rechazar
                  </button>
                </div>
              </div>
            ))}
            {pendingEmployees.length > 3 && (
              <p className="text-xs text-amber-600 text-center pt-1">
                +{pendingEmployees.length - 3} más en la lista
              </p>
            )}
          </div>
        </div>
      )}

      {/* ── Stats ── */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {[
          { label: 'Total',        value: stats.total,    icon: User,        onClick: () => setFilterStatus('all'),       active: filterStatus === 'all' },
          { label: 'Activos',      value: stats.active,   icon: CheckCircle, onClick: () => setFilterStatus(filterStatus === 'active'    ? 'all' : 'active'),    active: filterStatus === 'active' },
          { label: 'Pendientes',   value: stats.pending,  icon: Clock,       onClick: () => setFilterStatus(filterStatus === 'pending'   ? 'all' : 'pending'),   active: filterStatus === 'pending' },
          { label: 'Suspendidos',  value: stats.suspended,icon: XCircle,     onClick: () => setFilterStatus(filterStatus === 'suspended' ? 'all' : 'suspended'), active: filterStatus === 'suspended' },
          { label: 'Rev. Total',   value: fmt(stats.totalRevenue), icon: DollarSign, onClick: () => {}, active: false, isRevenue: true },
        ].map(({ label, value, icon: Icon, onClick, active, isRevenue }) => (
          <button key={label} onClick={onClick}
            className={`p-4 rounded-2xl border text-left transition-all duration-200 ${
              active ? 'bg-black border-black' : 'bg-white border-gray-100 hover:border-gray-300 hover:shadow-sm'
            } ${isRevenue ? 'cursor-default' : 'cursor-pointer'}`}>
            <div className="flex items-center justify-between mb-2">
              <Icon size={15} className={active ? 'text-white' : 'text-gray-400'} />
              {active && <span className="text-[9px] bg-white/20 px-1.5 py-0.5 rounded-full text-white font-medium">ON</span>}
            </div>
            <p className={`text-xl font-bold ${active ? 'text-white' : 'text-black'}`}>{value}</p>
            <p className={`text-[11px] font-medium mt-0.5 ${active ? 'text-white/60' : 'text-gray-400'}`}>{label}</p>
          </button>
        ))}
      </div>

      {/* ── Top 3 Ranking ── */}
      {employees.filter(e => e.status === 'active').length >= 3 && (
        <div className="grid grid-cols-3 gap-3">
          {employees.filter(e => e.status === 'active').slice(0, 3).map((emp, i) => {
            const podium = [
              { h: 'h-24', label: '1er Lugar', ring: 'ring-2 ring-yellow-400' },
              { h: 'h-16', label: '2do Lugar', ring: 'ring-2 ring-gray-300' },
              { h: 'h-12', label: '3er Lugar', ring: 'ring-2 ring-amber-600' },
            ]
            const p = podium[i]
            return (
              <div key={emp.id}
                onClick={() => setSelectedEmployee(emp)}
                className="bg-white border border-gray-100 rounded-2xl p-5 hover:shadow-md transition cursor-pointer group text-center">
                <div className="flex justify-center mb-3">
                  <div className={`relative ${p.ring} rounded-xl`}>
                    <Avatar name={emp.full_name} size="lg" url={emp.avatar_url} />
                    <div className="absolute -top-2 -right-2">
                      <RankMedal rank={i + 1} />
                    </div>
                  </div>
                </div>
                <p className="font-bold text-sm text-black truncate">{emp.full_name.split(' ')[0]}</p>
                <p className="text-xs text-gray-400 mt-0.5">{p.label}</p>
                <p className="font-bold text-black mt-2">{fmt(emp.total_revenue || 0)}</p>
                <p className="text-xs text-gray-400">{emp.sales_count} ventas</p>
              </div>
            )
          })}
        </div>
      )}

      {/* ── Toolbar ── */}
      <div className="bg-white border border-gray-100 rounded-2xl p-4 flex items-center gap-3 flex-wrap shadow-sm">
        {/* Search */}
        <div className="flex-1 min-w-48 flex items-center gap-2 bg-gray-50 border border-gray-100 rounded-xl px-4 py-2.5">
          <Search size={14} className="text-gray-400 flex-shrink-0" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Buscar nombre, correo, cargo..."
            className="bg-transparent text-sm text-gray-700 placeholder-gray-400 outline-none flex-1" />
          {search && <button onClick={() => setSearch('')}><X size={12} className="text-gray-400" /></button>}
        </div>

        {/* Status tabs */}
        <div className="flex items-center gap-1 bg-gray-50 border border-gray-100 rounded-xl p-1">
          {([
            { key: 'all',       label: 'Todos' },
            { key: 'active',    label: 'Activos' },
            { key: 'pending',   label: 'Pendientes' },
            { key: 'suspended', label: 'Suspendidos' },
          ] as const).map(({ key, label }) => (
            <button key={key} onClick={() => setFilterStatus(key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                filterStatus === key ? 'bg-black text-white shadow-sm' : 'text-gray-500 hover:text-black'
              }`}>
              {label}
              <span className={`ml-1 text-[10px] font-bold ${filterStatus === key ? 'text-white/60' : 'text-gray-400'}`}>
                {key === 'all' ? employees.length : employees.filter(e => e.status === key).length}
              </span>
            </button>
          ))}
        </div>

        {/* Role filter */}
        <select value={filterRole} onChange={e => setFilterRole(e.target.value as any)}
          className="px-3 py-2 border border-gray-200 rounded-xl text-xs text-gray-600 focus:outline-none focus:ring-2 focus:ring-black bg-white">
          <option value="all">Todos los roles</option>
          <option value="admin">👑 Admin</option>
          <option value="manager">🛡 Gerente</option>
          <option value="employee">👤 Empleado</option>
        </select>

        {/* Dept filter */}
        {departments.length > 0 && (
          <select value={filterDept} onChange={e => setFilterDept(e.target.value)}
            className="px-3 py-2 border border-gray-200 rounded-xl text-xs text-gray-600 focus:outline-none focus:ring-2 focus:ring-black bg-white">
            <option value="all">Todos los dptos.</option>
            {departments.map(d => <option key={d} value={d}>{d}</option>)}
          </select>
        )}

        {/* View mode */}
        <div className="flex items-center bg-gray-50 border border-gray-100 rounded-xl p-1 gap-0.5">
          {(['table', 'grid'] as const).map(mode => (
            <button key={mode} onClick={() => setViewMode(mode)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                viewMode === mode ? 'bg-black text-white shadow-sm' : 'text-gray-500 hover:text-black'
              }`}>
              {mode === 'table' ? '☰ Lista' : '⊞ Tarjetas'}
            </button>
          ))}
        </div>

        <span className="text-xs text-gray-400 font-medium ml-auto">
          {filtered.length} empleado{filtered.length !== 1 ? 's' : ''}
        </span>
      </div>

      {/* ── Content ── */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="flex flex-col items-center gap-3">
            <div className="animate-spin rounded-full h-8 w-8 border-2 border-black border-t-transparent" />
            <p className="text-sm text-gray-400">Cargando equipo...</p>
          </div>
        </div>

      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-gray-100">
          <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center mb-4">
            <User size={28} className="text-gray-300" />
          </div>
          <p className="font-semibold text-gray-400">
            {search ? `No se encontró "${search}"` : 'No hay empleados que coincidan'}
          </p>
        </div>

      ) : viewMode === 'table' ? (

        /* ── TABLE VIEW ── */
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-50">
                {['#', 'Empleado', 'Rol', 'Departamento', 'Comisión', 'Ventas', 'Ingresos', 'Estado', ''].map(h => (
                  <th key={h} className="px-4 py-3.5 text-left text-xs font-bold text-gray-400 uppercase tracking-wide">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.map(emp => {
                const rank = getRank(emp.id)
                const roleName = emp.roles?.name || 'employee'
                return (
                  <tr key={emp.id}
                    className="hover:bg-gray-50/70 transition-colors group cursor-pointer"
                    onClick={() => setSelectedEmployee(emp)}>

                    {/* Rank */}
                    <td className="px-4 py-4 w-10">
                      <RankMedal rank={rank} />
                    </td>

                    {/* Employee */}
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-3">
                        <Avatar name={emp.full_name} size="sm" url={emp.avatar_url} />
                        <div>
                          <p className="font-semibold text-sm text-black group-hover:underline decoration-gray-300 underline-offset-2">
                            {emp.full_name}
                          </p>
                          <p className="text-xs text-gray-400 mt-0.5">{emp.email}</p>
                        </div>
                      </div>
                    </td>

                    {/* Role */}
                    <td className="px-4 py-4">
                      <RoleBadge role={roleName} />
                    </td>

                    {/* Department */}
                    <td className="px-4 py-4">
                      <div>
                        <p className="text-sm text-gray-600">{emp.department || '—'}</p>
                        {emp.position && <p className="text-xs text-gray-400 mt-0.5">{emp.position}</p>}
                      </div>
                    </td>

                    {/* Commission rate */}
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-1.5">
                        <Percent size={12} className="text-gray-400" />
                        <span className="text-sm font-semibold text-black">{emp.commission_rate}%</span>
                      </div>
                    </td>

                    {/* Sales count */}
                    <td className="px-4 py-4">
                      <span className="text-sm text-gray-600">{emp.sales_count || 0}</span>
                    </td>

                    {/* Revenue */}
                    <td className="px-4 py-4">
                      <p className="font-bold text-sm text-black">{fmt(emp.total_revenue || 0)}</p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        Comisión: {fmt(emp.total_commissions || 0)}
                      </p>
                    </td>

                    {/* Status */}
                    <td className="px-4 py-4"><StatusBadge status={emp.status} /></td>

                    {/* Menu */}
                    <td className="px-4 py-4" onClick={e => e.stopPropagation()}>
                      <div className="relative">
                        <button
                          onClick={() => setMenuOpen(menuOpen === emp.id ? null : emp.id)}
                          className="w-8 h-8 rounded-xl hover:bg-gray-100 flex items-center justify-center transition opacity-0 group-hover:opacity-100">
                          <MoreHorizontal size={15} className="text-gray-500" />
                        </button>
                        {menuOpen === emp.id && (
                          <div className="absolute right-0 top-9 bg-white border border-gray-100 rounded-xl shadow-lg z-20 py-1 w-44 animate-in">
                            <button onClick={() => { setSelectedEmployee(emp); setMenuOpen(null) }}
                              className="flex items-center gap-2.5 w-full px-4 py-2.5 text-xs text-gray-600 hover:bg-gray-50 transition">
                              <Eye size={13} /> Ver perfil
                            </button>
                            <button onClick={() => openEdit(emp)}
                              className="flex items-center gap-2.5 w-full px-4 py-2.5 text-xs text-gray-600 hover:bg-gray-50 transition">
                              <Edit2 size={13} /> Editar
                            </button>
                            <div className="border-t border-gray-50 my-1" />
                            {emp.status !== 'active' && (
                              <button onClick={() => { handleApprove(emp.id); setMenuOpen(null) }}
                                className="flex items-center gap-2.5 w-full px-4 py-2.5 text-xs text-green-600 hover:bg-green-50 transition">
                                <UserCheck size={13} /> Activar
                              </button>
                            )}
                            {emp.status !== 'suspended' && (
                              <button onClick={() => { handleStatusChange(emp.id, 'suspended'); setMenuOpen(null) }}
                                className="flex items-center gap-2.5 w-full px-4 py-2.5 text-xs text-amber-600 hover:bg-amber-50 transition">
                                <UserX size={13} /> Suspender
                              </button>
                            )}
                            <div className="border-t border-gray-50 my-1" />
                            <button onClick={() => handleDelete(emp.id)}
                              className="flex items-center gap-2.5 w-full px-4 py-2.5 text-xs text-red-500 hover:bg-red-50 transition">
                              <Trash2 size={13} /> Eliminar
                            </button>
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
              {filtered.length} empleado{filtered.length !== 1 ? 's' : ''} · Revenue total:{' '}
              <span className="font-bold text-black">
                {fmt(filtered.reduce((a, e) => a + (e.total_revenue || 0), 0))}
              </span>
            </span>
            <span className="text-xs text-gray-300 flex items-center gap-1">
              <Lock size={10} />
              Módulo exclusivo de administradores
            </span>
          </div>
        </div>

      ) : (

        /* ── GRID VIEW ── */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(emp => {
            const rank = getRank(emp.id)
            const roleName = emp.roles?.name || 'employee'
            return (
              <div key={emp.id}
                onClick={() => setSelectedEmployee(emp)}
                className="bg-white border border-gray-100 rounded-2xl p-5 hover:shadow-md transition cursor-pointer group">
                {/* Top row */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <Avatar name={emp.full_name} size="md" url={emp.avatar_url} />
                      {rank <= 3 && (
                        <div className="absolute -top-1.5 -right-1.5">
                          <RankMedal rank={rank} />
                        </div>
                      )}
                    </div>
                    <div>
                      <p className="font-bold text-sm text-black group-hover:underline decoration-gray-300 underline-offset-2">
                        {emp.full_name}
                      </p>
                      <p className="text-xs text-gray-400">{emp.position || emp.department || emp.email}</p>
                    </div>
                  </div>
                  <StatusBadge status={emp.status} />
                </div>

                {/* Role */}
                <div className="flex items-center gap-2 mb-4">
                  <RoleBadge role={roleName} />
                  {emp.department && (
                    <span className="text-xs text-gray-400 bg-gray-50 px-2 py-1 rounded-lg">{emp.department}</span>
                  )}
                </div>

                {/* KPIs */}
                <div className="grid grid-cols-3 gap-2 pt-4 border-t border-gray-50">
                  {[
                    { label: 'Ventas',    value: emp.sales_count || 0 },
                    { label: 'Ingresos',  value: fmt(emp.total_revenue || 0) },
                    { label: 'Comisión',  value: `${emp.commission_rate}%` },
                  ].map(({ label, value }) => (
                    <div key={label} className="text-center">
                      <p className="font-bold text-xs text-black">{value}</p>
                      <p className="text-[10px] text-gray-400 mt-0.5">{label}</p>
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* ── Modals ── */}
      <EmployeeModal
        open={showModal}
        onClose={() => { setShowModal(false); setEditingEmployee(null) }}
        onSave={editingEmployee ? handleUpdate : handleCreate}
        initial={editingEmployee || undefined}
        title={editingEmployee ? 'Editar Empleado' : 'Nuevo Empleado'}
        roles={roles}
      />

      <EmployeeDrawer
        employee={selectedEmployee}
        onClose={() => setSelectedEmployee(null)}
        onEdit={() => { openEdit(selectedEmployee!); setSelectedEmployee(null) }}
        onStatusChange={handleStatusChange}
        onDelete={handleDelete}
        rank={selectedEmployee ? getRank(selectedEmployee.id) : 0}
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