'use client'
import { useState, useEffect, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/hooks/useAuth'
import {
  AreaChart, Area, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts'
import {
  Camera, Save, RefreshCw, User, Mail, Phone,
  Building2, Briefcase, Award, TrendingUp,
  ShoppingCart, DollarSign, Star, Edit3,
  CheckCircle, Lock, Eye, EyeOff, Shield,
  Calendar, ArrowUpRight, Zap, Trophy,
  Medal, Target
} from 'lucide-react'
import toast from 'react-hot-toast'

// ─── Types ────────────────────────────────────────────────────
interface UserProfile {
  id: string
  full_name: string
  email: string
  phone: string | null
  department: string | null
  position: string | null
  avatar_url: string | null
  commission_rate: number
  hire_date: string | null
  status: string
  created_at: string
  roles?: { name: string; level: number }
}

interface UserMetrics {
  totalSales: number
  totalRevenue: number
  totalCommissions: number
  completedSales: number
  pendingSales: number
  totalExpenses: number
  ranking: number
  totalEmployees: number
  avgSaleAmount: number
  bestMonth: string
  bestMonthAmount: number
}

// ─── Helpers ──────────────────────────────────────────────────
const fmt = (n: number) =>
  `$${n.toLocaleString('es-MX', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`

const getRoleBadge = (role: string) => {
  const map: Record<string, { label: string; bg: string; text: string }> = {
    admin:    { label: 'Administrador', bg: 'bg-black',    text: 'text-white' },
    manager:  { label: 'Gerente',       bg: 'bg-gray-700', text: 'text-white' },
    employee: { label: 'Empleado',      bg: 'bg-gray-100', text: 'text-gray-700' },
  }
  return map[role] || map.employee
}

// ─── Avatar Upload ────────────────────────────────────────────
function AvatarUpload({
  url, name, onUpload, loading
}: {
  url: string | null
  name: string
  onUpload: (file: File) => Promise<void>
  loading: boolean
}) {
  const ref = useRef<HTMLInputElement>(null)
  const [hover, setHover] = useState(false)
  const initials = name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)

  const handleChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type))
      return toast.error('Solo JPG, PNG o WEBP')
    if (file.size > 3 * 1024 * 1024)
      return toast.error('Máximo 3MB')
    await onUpload(file)
  }

  return (
    <div className="relative w-fit mx-auto">
      <div
        className="w-28 h-28 rounded-3xl overflow-hidden cursor-pointer relative group"
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        onClick={() => ref.current?.click()}
      >
        {url ? (
          <img src={url} alt={name}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110" />
        ) : (
          <div className="w-full h-full bg-black flex items-center justify-center">
            <span className="text-white text-3xl font-bold">{initials}</span>
          </div>
        )}
        {/* Overlay */}
        <div className={`absolute inset-0 bg-black/50 flex items-center justify-center transition-opacity duration-200 ${
          hover ? 'opacity-100' : 'opacity-0'
        }`}>
          {loading
            ? <RefreshCw size={20} className="text-white animate-spin" />
            : <Camera size={20} className="text-white" />
          }
        </div>
      </div>
      {/* Badge */}
      <button
        onClick={() => ref.current?.click()}
        className="absolute -bottom-2 -right-2 w-8 h-8 bg-black rounded-xl border-2 border-white flex items-center justify-center hover:bg-gray-800 transition shadow-md"
      >
        <Edit3 size={13} className="text-white" />
      </button>
      <input ref={ref} type="file" className="hidden"
        accept="image/jpeg,image/png,image/webp" onChange={handleChange} />
    </div>
  )
}

// ─── Metric Card ──────────────────────────────────────────────
function MetricCard({
  label, value, sub, icon: Icon, dark = false, trend
}: {
  label: string; value: string; sub?: string
  icon: any; dark?: boolean; trend?: string
}) {
  return (
    <div className={`p-5 rounded-2xl border transition-all duration-200 hover:shadow-sm ${
      dark ? 'bg-black border-black' : 'bg-white border-gray-100'
    }`}>
      <div className="flex items-start justify-between mb-3">
        <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
          dark ? 'bg-white/10' : 'bg-gray-50'
        }`}>
          <Icon size={16} className={dark ? 'text-white' : 'text-gray-500'} />
        </div>
        {trend && (
          <span className={`text-[11px] font-semibold flex items-center gap-0.5 ${
            trend.startsWith('+') ? 'text-green-500' : 'text-red-400'
          }`}>
            <TrendingUp size={10} /> {trend}
          </span>
        )}
      </div>
      <p className={`text-2xl font-bold tracking-tight ${dark ? 'text-white' : 'text-black'}`}>
        {value}
      </p>
      <p className={`text-xs font-medium mt-0.5 ${dark ? 'text-white/50' : 'text-gray-400'}`}>
        {label}
      </p>
      {sub && (
        <p className={`text-[11px] mt-1 ${dark ? 'text-white/30' : 'text-gray-300'}`}>{sub}</p>
      )}
    </div>
  )
}

// ─── Password Change Modal ────────────────────────────────────
function PasswordModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [form, setForm]       = useState({ current: '', next: '', confirm: '' })
  const [show, setShow]       = useState({ current: false, next: false, confirm: false })
  const [loading, setLoading] = useState(false)
  const supabase = createClient()

  const toggle = (k: keyof typeof show) => setShow(s => ({ ...s, [k]: !s[k] }))
  const set    = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }))

  const handleChange = async (e: React.FormEvent) => {
    e.preventDefault()
    if (form.next.length < 8)           return toast.error('Mínimo 8 caracteres')
    if (form.next !== form.confirm)     return toast.error('Las contraseñas no coinciden')
    setLoading(true)
    const { error } = await supabase.auth.updateUser({ password: form.next })
    if (error) { toast.error('Error al cambiar contraseña'); setLoading(false); return }
    toast.success('Contraseña actualizada correctamente')
    setForm({ current: '', next: '', confirm: '' })
    onClose()
    setLoading(false)
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md animate-modal">
        <div className="p-6 border-b border-gray-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-black rounded-xl flex items-center justify-center">
              <Shield size={16} className="text-white" />
            </div>
            <div>
              <h3 className="font-bold text-black">Cambiar contraseña</h3>
              <p className="text-xs text-gray-400 mt-0.5">Actualiza tu acceso</p>
            </div>
          </div>
          <button onClick={onClose}
            className="w-8 h-8 bg-gray-100 rounded-xl hover:bg-gray-200 flex items-center justify-center transition">
            ✕
          </button>
        </div>
        <form onSubmit={handleChange} className="p-6 space-y-4">
          {[
            { key: 'next',    label: 'Nueva contraseña',    ph: 'Mínimo 8 caracteres' },
            { key: 'confirm', label: 'Confirmar contraseña', ph: 'Repite la nueva contraseña' },
          ].map(({ key, label, ph }) => (
            <div key={key}>
              <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wide">
                {label}
              </label>
              <div className="relative border border-gray-200 rounded-xl focus-within:border-black focus-within:ring-2 focus-within:ring-black/10 transition-all">
                <Lock size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type={show[key as keyof typeof show] ? 'text' : 'password'}
                  value={form[key as keyof typeof form]}
                  onChange={set(key as keyof typeof form)}
                  placeholder={ph}
                  className="w-full pl-10 pr-10 py-3 text-sm outline-none bg-transparent"
                />
                <button type="button"
                  onClick={() => toggle(key as keyof typeof show)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-black transition">
                  {show[key as keyof typeof show] ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
              {key === 'confirm' && form.confirm && (
                <p className={`text-[11px] mt-1 flex items-center gap-1 ${
                  form.next === form.confirm ? 'text-green-600' : 'text-red-500'
                }`}>
                  {form.next === form.confirm
                    ? <><CheckCircle size={10} /> Las contraseñas coinciden</>
                    : '✕ No coinciden'}
                </p>
              )}
            </div>
          ))}
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose}
              className="flex-1 py-2.5 border border-gray-200 rounded-xl text-sm font-medium hover:bg-gray-50 transition">
              Cancelar
            </button>
            <button type="submit" disabled={loading}
              className="flex-1 py-2.5 bg-black text-white rounded-xl text-sm font-semibold hover:bg-gray-800 disabled:opacity-50 transition flex items-center justify-center gap-2">
              {loading
                ? <><RefreshCw size={14} className="animate-spin" /> Guardando...</>
                : <><Shield size={14} /> Actualizar</>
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

// ─── Custom Tooltip ───────────────────────────────────────────
function ChartTooltip({ active, payload, label }: any) {
  if (active && payload?.length) {
    return (
      <div className="bg-white border border-gray-100 rounded-xl p-3 shadow-lg text-xs">
        <p className="font-semibold text-gray-600 mb-1">{label}</p>
        <p className="font-bold text-black">{fmt(payload[0].value)}</p>
      </div>
    )
  }
  return null
}

// ─── Main Page ────────────────────────────────────────────────
export default function ProfilePage() {
  const { user, isAdmin } = useAuth()
  const supabase = createClient()

  const [profile, setProfile]     = useState<UserProfile | null>(null)
  const [metrics, setMetrics]     = useState<UserMetrics | null>(null)
  const [chartData, setChartData] = useState<any[]>([])
  const [loading, setLoading]     = useState(true)
  const [saving, setSaving]       = useState(false)
  const [uploadingAvatar, setUploadingAvatar] = useState(false)
  const [activeTab, setActiveTab] = useState<'info' | 'metrics' | 'security'>('info')
  const [showPassModal, setShowPassModal] = useState(false)
  const [edited, setEdited]       = useState(false)

  const [form, setForm] = useState({
    full_name: '', phone: '', department: '', position: ''
  })

  useEffect(() => {
    if (user?.id) {
      loadProfile()
      loadMetrics()
    }
  }, [user])

  const loadProfile = async () => {
    const { data } = await supabase
      .from('users')
      .select('*, roles(name, level)')
      .eq('id', user!.id)
      .single()

    if (data) {
      setProfile(data as UserProfile)
      setForm({
        full_name:  data.full_name  || '',
        phone:      data.phone      || '',
        department: data.department || '',
        position:   data.position   || '',
      })
    }
    setLoading(false)
  }

  const loadMetrics = async () => {
    // My sales
    const { data: sales } = await supabase
      .from('sales')
      .select('final_amount, total_amount, status, sale_date')
      .eq('employee_id', user!.id)

    // My commissions
    const { data: comms } = await supabase
      .from('commissions')
      .select('commission_amount')
      .eq('employee_id', user!.id)

    // My expenses
    const { data: exps } = await supabase
      .from('expenses')
      .select('amount')
      .eq('employee_id', user!.id)
      .eq('status', 'approved')

    // Ranking — compare my revenue vs others
    const { data: allEmployees } = await supabase
      .from('users')
      .select('id')
      .eq('status', 'active')

    const rankData = await Promise.all(
      (allEmployees || []).map(async (emp) => {
        const { data: empSales } = await supabase
          .from('sales')
          .select('final_amount')
          .eq('employee_id', emp.id)
          .eq('status', 'completed')
        const rev = empSales?.reduce((a, s) => a + (s.final_amount || 0), 0) || 0
        return { id: emp.id, revenue: rev }
      })
    )
    rankData.sort((a, b) => b.revenue - a.revenue)
    const ranking = rankData.findIndex(r => r.id === user!.id) + 1

    const completed = sales?.filter(s => s.status === 'completed') || []
    const totalRevenue = completed.reduce((a, s) => a + (s.final_amount || 0), 0)

    // Best month
    const byMonth: Record<string, number> = {}
    completed.forEach(s => {
      const m = s.sale_date?.substring(0, 7) || ''
      byMonth[m] = (byMonth[m] || 0) + (s.final_amount || 0)
    })
    const bestEntry = Object.entries(byMonth).sort(([, a], [, b]) => b - a)[0]
    const monthNames = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic']
    const bestMonth = bestEntry
      ? monthNames[parseInt(bestEntry[0].split('-')[1]) - 1] + ' ' + bestEntry[0].split('-')[0]
      : '—'

    setMetrics({
      totalSales:       sales?.length || 0,
      totalRevenue,
      totalCommissions: comms?.reduce((a, c) => a + (c.commission_amount || 0), 0) || 0,
      completedSales:   completed.length,
      pendingSales:     sales?.filter(s => s.status === 'pending').length || 0,
      totalExpenses:    exps?.reduce((a, e) => a + (e.amount || 0), 0) || 0,
      ranking,
      totalEmployees:   allEmployees?.length || 1,
      avgSaleAmount:    completed.length > 0 ? totalRevenue / completed.length : 0,
      bestMonth,
      bestMonthAmount:  bestEntry?.[1] || 0,
    })

    // Chart: last 6 months
    const last6: any[] = []
    for (let i = 5; i >= 0; i--) {
      const d = new Date()
      d.setMonth(d.getMonth() - i)
      const key   = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      const label = monthNames[d.getMonth()]
      const total = completed
        .filter(s => s.sale_date?.startsWith(key))
        .reduce((a, s) => a + (s.final_amount || 0), 0)
      last6.push({ mes: label, ventas: total })
    }
    setChartData(last6)
  }

  const handleSave = async () => {
    if (!form.full_name.trim()) return toast.error('El nombre es requerido')
    setSaving(true)
    const { error } = await supabase
      .from('users')
      .update({
        full_name:  form.full_name.trim(),
        phone:      form.phone.trim(),
        department: form.department.trim(),
        position:   form.position.trim(),
      })
      .eq('id', user!.id)

    if (error) { toast.error('Error al guardar'); setSaving(false); return }
    toast.success('Perfil actualizado correctamente')
    setEdited(false)
    loadProfile()
    setSaving(false)
  }

  const handleAvatarUpload = async (file: File) => {
    setUploadingAvatar(true)
    const ext  = file.name.split('.').pop()
    const path = `${user!.id}/avatar.${ext}`

    const { error: upErr } = await supabase.storage
      .from('avatars')
      .upload(path, file, { upsert: true })

    if (upErr) { toast.error('Error al subir imagen'); setUploadingAvatar(false); return }

    const { data } = supabase.storage.from('avatars').getPublicUrl(path)
    const avatarUrl = `${data.publicUrl}?t=${Date.now()}`

    await supabase.from('users').update({ avatar_url: avatarUrl }).eq('id', user!.id)
    setProfile(p => p ? { ...p, avatar_url: avatarUrl } : p)
    toast.success('Foto actualizada')
    setUploadingAvatar(false)
  }

  const setField = (k: keyof typeof form) => (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    setForm(f => ({ ...f, [k]: e.target.value }))
    setEdited(true)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="flex flex-col items-center gap-3">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-black border-t-transparent" />
          <p className="text-sm text-gray-400">Cargando perfil...</p>
        </div>
      </div>
    )
  }

  const roleCfg = getRoleBadge((profile?.roles as any)?.name || 'employee')

  return (
    <div className="space-y-6 max-w-5xl">

      {/* ── Hero Card ── */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {/* Banner */}
        <div className="h-32 bg-black relative overflow-hidden">
          <div className="absolute inset-0 opacity-[0.06]"
            style={{
              backgroundImage: `linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)`,
              backgroundSize: '32px 32px'
            }}
          />
          <div className="absolute -bottom-8 -right-8 w-40 h-40 bg-white/5 rounded-full" />
          <div className="absolute -top-8 right-32 w-24 h-24 bg-white/5 rounded-full" />
        </div>

        {/* Profile info */}
        <div className="px-8 pb-6">
          <div className="flex items-end justify-between -mt-12 mb-4">
            <AvatarUpload
              url={profile?.avatar_url || null}
              name={profile?.full_name || 'U'}
              onUpload={handleAvatarUpload}
              loading={uploadingAvatar}
            />
            <div className="flex items-center gap-2 pb-2">
              {edited && (
                <button onClick={handleSave} disabled={saving}
                  className="flex items-center gap-1.5 px-4 py-2 bg-black text-white rounded-xl text-xs font-semibold hover:bg-gray-800 disabled:opacity-50 transition">
                  {saving
                    ? <><RefreshCw size={12} className="animate-spin" /> Guardando...</>
                    : <><Save size={12} /> Guardar cambios</>
                  }
                </button>
              )}
              <button onClick={() => setShowPassModal(true)}
                className="flex items-center gap-1.5 px-3 py-2 border border-gray-200 rounded-xl text-xs font-medium text-gray-600 hover:bg-gray-50 transition">
                <Shield size={12} /> Contraseña
              </button>
            </div>
          </div>

          <div className="flex items-start justify-between flex-wrap gap-4">
            <div>
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-2xl font-bold text-black">{profile?.full_name}</h1>
                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${roleCfg.bg} ${roleCfg.text}`}>
                  {roleCfg.label}
                </span>
                <span className="flex items-center gap-1 px-2.5 py-1 bg-green-50 text-green-700 rounded-full text-xs font-medium">
                  <span className="w-1.5 h-1.5 bg-green-500 rounded-full" />
                  Activo
                </span>
              </div>
              <p className="text-gray-500 text-sm mt-1">
                {[profile?.position, profile?.department].filter(Boolean).join(' · ') || 'Sin cargo asignado'}
              </p>
              <p className="text-gray-400 text-xs mt-1">{profile?.email}</p>
            </div>

            {/* Ranking badge */}
            {metrics && metrics.ranking > 0 && (
              <div className={`flex items-center gap-3 px-5 py-3 rounded-2xl ${
                metrics.ranking === 1 ? 'bg-yellow-50 border border-yellow-200' :
                metrics.ranking === 2 ? 'bg-gray-50 border border-gray-200' :
                metrics.ranking === 3 ? 'bg-amber-50 border border-amber-200' :
                'bg-gray-50 border border-gray-100'
              }`}>
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                  metrics.ranking === 1 ? 'bg-yellow-400' :
                  metrics.ranking === 2 ? 'bg-gray-300' :
                  metrics.ranking === 3 ? 'bg-amber-500' : 'bg-gray-200'
                }`}>
                  {metrics.ranking <= 3
                    ? <Trophy size={18} className="text-white" />
                    : <Medal size={18} className="text-gray-500" />
                  }
                </div>
                <div>
                  <p className="text-xs text-gray-500 font-medium">Ranking</p>
                  <p className="text-xl font-bold text-black">
                    #{metrics.ranking}
                    <span className="text-sm text-gray-400 font-normal"> / {metrics.totalEmployees}</span>
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Quick stats strip */}
        {metrics && (
          <div className="grid grid-cols-4 border-t border-gray-50 divide-x divide-gray-50">
            {[
              { label: 'Ventas totales', value: metrics.totalSales.toString() },
              { label: 'Ingresos generados', value: fmt(metrics.totalRevenue) },
              { label: 'Comisiones', value: fmt(metrics.totalCommissions) },
              { label: 'Tasa comisión', value: `${profile?.commission_rate || 0}%` },
            ].map(({ label, value }) => (
              <div key={label} className="px-6 py-4 text-center">
                <p className="text-lg font-bold text-black">{value}</p>
                <p className="text-xs text-gray-400 mt-0.5">{label}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── Tabs ── */}
      <div className="flex items-center gap-1 bg-white border border-gray-100 rounded-2xl p-1.5 w-fit shadow-sm">
        {([
          { key: 'info',     label: 'Información',  icon: User },
          { key: 'metrics',  label: 'Mis Métricas', icon: TrendingUp },
          { key: 'security', label: 'Seguridad',    icon: Shield },
        ] as const).map(({ key, label, icon: Icon }) => (
          <button key={key} onClick={() => setActiveTab(key)}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
              activeTab === key
                ? 'bg-black text-white shadow-sm'
                : 'text-gray-500 hover:text-black'
            }`}>
            <Icon size={15} />
            {label}
          </button>
        ))}
      </div>

      {/* ── Tab: Info ── */}
      {activeTab === 'info' && (
        <div className="grid grid-cols-3 gap-4 animate-tab">

          {/* Form */}
          <div className="col-span-2 bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="font-bold text-black">Información Personal</h3>
                <p className="text-xs text-gray-400 mt-0.5">Actualiza tus datos de contacto</p>
              </div>
              {edited && (
                <span className="text-xs text-amber-600 bg-amber-50 border border-amber-100 px-3 py-1.5 rounded-full font-medium flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 bg-amber-500 rounded-full animate-pulse" />
                  Cambios sin guardar
                </span>
              )}
            </div>

            <div className="space-y-4">
              {/* Name */}
              <div>
                <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wide">
                  Nombre Completo <span className="text-red-400">*</span>
                </label>
                <div className="relative border border-gray-200 rounded-xl focus-within:border-black focus-within:ring-2 focus-within:ring-black/10 transition-all">
                  <User size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input value={form.full_name} onChange={setField('full_name')}
                    placeholder="Tu nombre completo"
                    className="w-full pl-10 pr-4 py-2.5 text-sm outline-none bg-transparent" />
                </div>
              </div>

              {/* Phone */}
              <div>
                <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wide">Teléfono</label>
                <div className="relative border border-gray-200 rounded-xl focus-within:border-black focus-within:ring-2 focus-within:ring-black/10 transition-all">
                  <Phone size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input value={form.phone} onChange={setField('phone')}
                    placeholder="+52 55 0000 0000"
                    className="w-full pl-10 pr-4 py-2.5 text-sm outline-none bg-transparent" />
                </div>
              </div>

              {/* Department + Position */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wide">Departamento</label>
                  <div className="relative border border-gray-200 rounded-xl focus-within:border-black focus-within:ring-2 focus-within:ring-black/10 transition-all">
                    <Building2 size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input value={form.department} onChange={setField('department')}
                      placeholder="Ventas"
                      className="w-full pl-10 pr-4 py-2.5 text-sm outline-none bg-transparent" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wide">Cargo</label>
                  <div className="relative border border-gray-200 rounded-xl focus-within:border-black focus-within:ring-2 focus-within:ring-black/10 transition-all">
                    <Briefcase size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input value={form.position} onChange={setField('position')}
                      placeholder="Ejecutivo de ventas"
                      className="w-full pl-10 pr-4 py-2.5 text-sm outline-none bg-transparent" />
                  </div>
                </div>
              </div>

              {/* Read-only fields */}
              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-gray-50">
                {[
                  { label: 'Correo electrónico', value: profile?.email, icon: Mail },
                  { label: 'Rol en el sistema',  value: roleCfg.label, icon: Shield },
                  { label: 'Fecha de ingreso',   value: profile?.hire_date
                    ? new Date(profile.hire_date + 'T00:00:00').toLocaleDateString('es-MX', { year: 'numeric', month: 'long', day: 'numeric' })
                    : 'No especificada', icon: Calendar },
                  { label: 'Tasa de comisión',   value: `${profile?.commission_rate || 0}%`, icon: Award },
                ].map(({ label, value, icon: Icon }) => (
                  <div key={label}>
                    <label className="block text-xs font-bold text-gray-400 mb-1.5 uppercase tracking-wide flex items-center gap-1">
                      <Lock size={9} /> {label}
                    </label>
                    <div className="flex items-center gap-2.5 px-4 py-2.5 bg-gray-50 rounded-xl border border-gray-100">
                      <Icon size={14} className="text-gray-400 flex-shrink-0" />
                      <span className="text-sm text-gray-500 truncate">{value}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {edited && (
              <div className="flex gap-3 mt-6 pt-4 border-t border-gray-50">
                <button
                  onClick={() => {
                    setForm({
                      full_name: profile?.full_name || '',
                      phone: profile?.phone || '',
                      department: profile?.department || '',
                      position: profile?.position || '',
                    })
                    setEdited(false)
                  }}
                  className="flex-1 py-2.5 border border-gray-200 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50 transition"
                >
                  Descartar
                </button>
                <button onClick={handleSave} disabled={saving}
                  className="flex-1 py-2.5 bg-black text-white rounded-xl text-sm font-semibold hover:bg-gray-800 disabled:opacity-50 transition flex items-center justify-center gap-2">
                  {saving
                    ? <><RefreshCw size={14} className="animate-spin" /> Guardando...</>
                    : <><Save size={14} /> Guardar cambios</>
                  }
                </button>
              </div>
            )}
          </div>

          {/* Sidebar info */}
          <div className="space-y-4">
            {/* Member since */}
            <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
              <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">Cuenta</h4>
              <div className="space-y-3">
                {[
                  { label: 'Miembro desde', value: profile?.created_at
                    ? new Date(profile.created_at).toLocaleDateString('es-MX', { month: 'long', year: 'numeric' })
                    : '—' },
                  { label: 'Estado', value: 'Activo' },
                  { label: 'Último acceso', value: 'Hoy' },
                ].map(({ label, value }) => (
                  <div key={label} className="flex items-center justify-between py-1.5 border-b border-gray-50 last:border-0">
                    <span className="text-xs text-gray-400">{label}</span>
                    <span className="text-xs font-semibold text-black">{value}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Commission rate */}
            <div className="bg-black rounded-2xl p-5">
              <div className="flex items-center gap-2 mb-3">
                <Award size={16} className="text-white" />
                <span className="text-white/70 text-xs font-bold uppercase tracking-wide">Tasa de Comisión</span>
              </div>
              <p className="text-4xl font-bold text-white">{profile?.commission_rate || 0}%</p>
              <p className="text-white/40 text-xs mt-1">Por cada venta completada</p>
              <div className="mt-3 pt-3 border-t border-white/10">
                <p className="text-white/50 text-xs">Comisiones acumuladas</p>
                <p className="text-white font-bold text-lg mt-0.5">
                  {metrics ? fmt(metrics.totalCommissions) : '$0'}
                </p>
              </div>
            </div>

            {/* Tips */}
            <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <Zap size={14} className="text-blue-500" />
                <span className="text-xs font-bold text-blue-700">Consejo</span>
              </div>
              <p className="text-xs text-blue-600 leading-relaxed">
                Mantén tu perfil actualizado para que el equipo pueda contactarte fácilmente.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ── Tab: Metrics ── */}
      {activeTab === 'metrics' && metrics && (
        <div className="space-y-4 animate-tab">

          {/* Metric cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <MetricCard
              label="Ingresos Generados" value={fmt(metrics.totalRevenue)}
              icon={DollarSign} dark sub={`${metrics.completedSales} ventas cerradas`}
            />
            <MetricCard
              label="Ventas Totales" value={metrics.totalSales.toString()}
              icon={ShoppingCart} sub={`${metrics.pendingSales} pendientes`}
            />
            <MetricCard
              label="Comisiones Ganadas" value={fmt(metrics.totalCommissions)}
              icon={Award} sub={`${profile?.commission_rate}% por venta`}
            />
            <MetricCard
              label="Ticket Promedio" value={fmt(metrics.avgSaleAmount)}
              icon={Target} sub="Por venta completada"
            />
          </div>

          {/* Chart */}
          <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="font-bold text-black text-sm">Mi Rendimiento</h3>
                <p className="text-xs text-gray-400 mt-0.5">Ventas completadas — últimos 6 meses</p>
              </div>
              {metrics.bestMonth !== '—' && (
                <div className="flex items-center gap-2 bg-yellow-50 border border-yellow-200 px-4 py-2 rounded-xl">
                  <Star size={13} className="text-yellow-500 fill-yellow-500" />
                  <div>
                    <p className="text-[10px] text-yellow-600 font-medium">Mejor mes</p>
                    <p className="text-xs font-bold text-yellow-700">
                      {metrics.bestMonth} — {fmt(metrics.bestMonthAmount)}
                    </p>
                  </div>
                </div>
              )}
            </div>
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={chartData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="profileGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#000" stopOpacity={0.12} />
                    <stop offset="95%" stopColor="#000" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                <XAxis dataKey="mes" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false}
                  tickFormatter={v => v > 0 ? `$${(v / 1000).toFixed(0)}k` : '$0'} />
                <Tooltip content={<ChartTooltip />} />
                <Area type="monotone" dataKey="ventas" name="Ventas" stroke="#000"
                  fill="url(#profileGrad)" strokeWidth={2} dot={{ r: 3, fill: '#000', strokeWidth: 0 }}
                  activeDot={{ r: 5, fill: '#000' }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Bottom row */}
          <div className="grid grid-cols-3 gap-4">

            {/* Ranking card */}
            <div className={`rounded-2xl p-5 border ${
              metrics.ranking === 1 ? 'bg-yellow-50 border-yellow-200' :
              metrics.ranking === 2 ? 'bg-gray-50 border-gray-200' :
              metrics.ranking === 3 ? 'bg-amber-50 border-amber-200' :
              'bg-white border-gray-100'
            }`}>
              <div className="flex items-center gap-2 mb-3">
                <Trophy size={16} className={
                  metrics.ranking <= 3 ? 'text-yellow-500' : 'text-gray-400'
                } />
                <span className="text-xs font-bold text-gray-500 uppercase tracking-wide">Ranking</span>
              </div>
              <p className="text-4xl font-bold text-black">
                #{metrics.ranking}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                de {metrics.totalEmployees} empleados
              </p>
              <div className="mt-3 w-full bg-gray-200 rounded-full h-1.5">
                <div
                  className="h-1.5 rounded-full bg-black transition-all duration-700"
                  style={{ width: `${Math.max(5, 100 - ((metrics.ranking - 1) / metrics.totalEmployees * 100))}%` }}
                />
              </div>
              <p className="text-[11px] text-gray-400 mt-1.5">
                {metrics.ranking === 1 ? '🏆 ¡Eres el #1 del equipo!'
                  : metrics.ranking <= 3 ? '🎯 ¡Estás en el top 3!'
                  : `A ${metrics.ranking - 1} lugar${metrics.ranking - 1 > 1 ? 'es' : ''} del top 3`}
              </p>
            </div>

            {/* Sales breakdown */}
            <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
              <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">
                Estado de Ventas
              </h4>
              <div className="space-y-3">
                {[
                  { label: 'Completadas', value: metrics.completedSales, color: 'bg-green-500' },
                  { label: 'Pendientes',  value: metrics.pendingSales,   color: 'bg-amber-400' },
                  { label: 'Canceladas',  value: metrics.totalSales - metrics.completedSales - metrics.pendingSales, color: 'bg-gray-300' },
                ].map(({ label, value, color }) => (
                  <div key={label}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs text-gray-500">{label}</span>
                      <span className="text-xs font-bold text-black">{value}</span>
                    </div>
                    <div className="w-full bg-gray-100 rounded-full h-1.5">
                      <div className={`h-1.5 rounded-full ${color} transition-all duration-700`}
                        style={{ width: metrics.totalSales > 0 ? `${(value / metrics.totalSales) * 100}%` : '0%' }} />
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-4 pt-3 border-t border-gray-50">
                <p className="text-xs text-gray-400">Tasa de cierre</p>
                <p className="text-xl font-bold text-black mt-0.5">
                  {metrics.totalSales > 0
                    ? Math.round(metrics.completedSales / metrics.totalSales * 100)
                    : 0}%
                </p>
              </div>
            </div>

            {/* Expense summary */}
            <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
              <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">
                Mis Gastos
              </h4>
              <p className="text-2xl font-bold text-black">{fmt(metrics.totalExpenses)}</p>
              <p className="text-xs text-gray-400 mt-0.5">Gastos aprobados</p>
              <div className="mt-4 pt-4 border-t border-gray-50 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-500">Ratio gasto/ingreso</span>
                  <span className="text-xs font-bold text-black">
                    {metrics.totalRevenue > 0
                      ? `${Math.round(metrics.totalExpenses / metrics.totalRevenue * 100)}%`
                      : '—'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-500">Ingreso neto est.</span>
                  <span className="text-xs font-bold text-green-600">
                    {fmt(Math.max(0, metrics.totalRevenue - metrics.totalExpenses))}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Tab: Security ── */}
      {activeTab === 'security' && (
        <div className="grid grid-cols-3 gap-4 animate-tab">
          <div className="col-span-2 space-y-4">

            {/* Password section */}
            <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-black rounded-xl flex items-center justify-center">
                    <Lock size={18} className="text-white" />
                  </div>
                  <div>
                    <h3 className="font-bold text-black">Contraseña</h3>
                    <p className="text-xs text-gray-400 mt-0.5">Última modificación desconocida</p>
                  </div>
                </div>
                <button onClick={() => setShowPassModal(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-black text-white rounded-xl text-xs font-semibold hover:bg-gray-800 transition">
                  <Edit3 size={12} /> Cambiar
                </button>
              </div>
              <div className="mt-4 pt-4 border-t border-gray-50">
                <div className="flex items-center gap-2">
                  {Array(8).fill(0).map((_, i) => (
                    <div key={i} className="w-2 h-2 bg-gray-800 rounded-full" />
                  ))}
                  <span className="text-xs text-gray-400 ml-1">••••••••</span>
                </div>
                <p className="text-xs text-gray-400 mt-2">
                  Usa una contraseña de al menos 8 caracteres con mayúsculas, números y símbolos.
                </p>
              </div>
            </div>

            {/* Session info */}
            <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
              <h3 className="font-bold text-black mb-4">Sesión Activa</h3>
              <div className="flex items-center gap-4 p-4 bg-green-50 border border-green-100 rounded-xl">
                <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center flex-shrink-0">
                  <CheckCircle size={18} className="text-green-600" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-semibold text-black">Navegador Web</p>
                  <p className="text-xs text-gray-400 mt-0.5">Sesión actual · Activa ahora</p>
                </div>
                <span className="text-xs bg-green-100 text-green-700 px-2.5 py-1 rounded-full font-medium">
                  Activa
                </span>
              </div>
            </div>
          </div>

          {/* Security tips */}
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
              <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">
                Buenas Prácticas
              </h4>
              <div className="space-y-3">
                {[
                  { ok: true,  text: 'Contraseña establecida' },
                  { ok: true,  text: 'Cuenta verificada' },
                  { ok: false, text: 'Autenticación 2FA (próximamente)' },
                  { ok: true,  text: 'Sesión en dispositivo seguro' },
                ].map(({ ok, text }) => (
                  <div key={text} className="flex items-center gap-2.5">
                    <div className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 ${
                      ok ? 'bg-green-100' : 'bg-gray-100'
                    }`}>
                      <CheckCircle size={11} className={ok ? 'text-green-600' : 'text-gray-300'} />
                    </div>
                    <span className={`text-xs ${ok ? 'text-gray-700' : 'text-gray-400'}`}>{text}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-black rounded-2xl p-5">
              <Shield size={20} className="text-white mb-3" />
              <p className="text-white font-semibold text-sm">Cuenta protegida</p>
              <p className="text-white/40 text-xs mt-1 leading-relaxed">
                Tu información está cifrada y protegida en todo momento.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ── Password Modal ── */}
      <PasswordModal open={showPassModal} onClose={() => setShowPassModal(false)} />

      <style>{`
        .animate-tab {
          animation: tabIn 0.2s ease both;
        }
        @keyframes tabIn {
          from { opacity: 0; transform: translateY(6px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  )
}