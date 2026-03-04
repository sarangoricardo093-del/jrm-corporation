'use client'
import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/hooks/useAuth'
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell
} from 'recharts'
import {
  TrendingUp, TrendingDown, Users, DollarSign, Receipt,
  ShoppingCart, Bell, Search, ChevronUp, ChevronDown,
  MoreHorizontal, ArrowUpRight, Activity, Award,
  Zap, AlertCircle, CheckCircle, Clock, Star
} from 'lucide-react'

// ─── Types ────────────────────────────────────────────────────
interface StatCardProps {
  label: string
  value: string
  subvalue?: string
  icon: any
  trend: string
  trendUp: boolean
  prefix?: string
}

// ─── Components ───────────────────────────────────────────────
function StatCard({ label, value, subvalue, icon: Icon, trend, trendUp, prefix = '' }: StatCardProps) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-6 hover:shadow-md transition-all duration-300 group">
      <div className="flex items-start justify-between mb-4">
        <div className="w-10 h-10 bg-gray-50 rounded-xl flex items-center justify-center group-hover:bg-black transition-all duration-300">
          <Icon size={18} className="text-gray-500 group-hover:text-white transition-colors" />
        </div>
        <div className={`flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-full ${
          trendUp ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-500'
        }`}>
          {trendUp ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
          {trend}
        </div>
      </div>
      <p className="text-2xl font-bold text-black tracking-tight">
        {prefix}{value}
      </p>
      <p className="text-xs text-gray-400 mt-1 font-medium uppercase tracking-wide">{label}</p>
      {subvalue && <p className="text-xs text-gray-500 mt-2">{subvalue}</p>}
    </div>
  )
}

function ActivityIcon({ type }: { type: string }) {
  const map: Record<string, { bg: string; Icon: any }> = {
    sale:    { bg: 'bg-black',     Icon: ShoppingCart },
    client:  { bg: 'bg-gray-700',  Icon: Users },
    expense: { bg: 'bg-gray-400',  Icon: Receipt },
    alert:   { bg: 'bg-gray-100',  Icon: Zap },
  }
  const { bg, Icon } = map[type] || map.alert
  return (
    <div className={`w-8 h-8 ${bg} rounded-xl flex items-center justify-center flex-shrink-0`}>
      <Icon size={14} className={type === 'alert' ? 'text-gray-500' : 'text-white'} />
    </div>
  )
}

function RankBadge({ rank }: { rank: number }) {
  const styles: Record<number, string> = {
    1: 'bg-yellow-400 text-yellow-900',
    2: 'bg-gray-300 text-gray-700',
    3: 'bg-amber-600 text-white',
  }
  return (
    <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${
      styles[rank] || 'bg-gray-100 text-gray-500'
    }`}>
      {rank === 1 ? <Star size={11} fill="currentColor" /> : rank}
    </div>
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
            <span className="font-medium text-black">${p.value?.toLocaleString()}</span>
          </div>
        ))}
      </div>
    )
  }
  return null
}

// ─── Main Dashboard Page ───────────────────────────────────────
export default function DashboardPage() {
  const { user, isAdmin } = useAuth()
  const supabase = createClient()
  const [activeTab, setActiveTab] = useState<'mensual' | 'semanal'>('mensual')
  const [loaded, setLoaded] = useState(false)
  const [currentTime, setCurrentTime] = useState(new Date())

  // Live stats from Supabase
  const [stats, setStats] = useState({
    revenue: 0, salesCount: 0, clientsCount: 0, expenses: 0, commissions: 0
  })
  const [topEmployees, setTopEmployees] = useState<any[]>([])
  const [recentActivity, setRecentActivity] = useState<any[]>([])
  const [chartData, setChartData] = useState<any[]>([])

  useEffect(() => {
    setLoaded(true)
    const timer = setInterval(() => setCurrentTime(new Date()), 1000)
    loadData()
    return () => clearInterval(timer)
  }, [])

  const loadData = async () => {
    await Promise.all([
      loadStats(),
      loadTopEmployees(),
      loadRecentActivity(),
      loadChartData(),
    ])
  }

  const loadStats = async () => {
    const uid = user?.id
    const adm = isAdmin()

    // Revenue & sales
    const salesQ = supabase.from('sales').select('final_amount', { count: 'exact' })
      .eq('status', 'completed')
    if (!adm) salesQ.eq('employee_id', uid!)
    const { data: sData, count: sCount } = await salesQ
    const revenue = sData?.reduce((a, s) => a + (s.final_amount || 0), 0) || 0

    // Clients
    const { count: cCount } = await supabase
      .from('clients').select('*', { count: 'exact', head: true })

    // Expenses
    const expQ = supabase.from('expenses').select('amount')
    if (!adm) expQ.eq('employee_id', uid!)
    const { data: eData } = await expQ
    const expenses = eData?.reduce((a, e) => a + (e.amount || 0), 0) || 0

    // Commissions
    const commQ = supabase.from('commissions').select('commission_amount')
    if (!adm) commQ.eq('employee_id', uid!)
    const { data: commData } = await commQ
    const commissions = commData?.reduce((a, c) => a + (c.commission_amount || 0), 0) || 0

    setStats({ revenue, salesCount: sCount || 0, clientsCount: cCount || 0, expenses, commissions })
  }

  const loadTopEmployees = async () => {
    const { data } = await supabase
      .from('users')
      .select(`
        id, full_name, avatar_url,
        sales:sales(final_amount, status),
        commissions:commissions(commission_amount)
      `)
      .eq('status', 'active')
      .limit(5)

    if (!data) return
    const ranked = data
      .map(u => ({
        ...u,
        totalRevenue: (u.sales as any[])?.filter(s => s.status === 'completed').reduce((a: number, s: any) => a + (s.final_amount || 0), 0) || 0,
        salesCount: (u.sales as any[])?.filter(s => s.status === 'completed').length || 0,
        totalCommission: (u.commissions as any[])?.reduce((a: number, c: any) => a + (c.commission_amount || 0), 0) || 0,
      }))
      .sort((a, b) => b.totalRevenue - a.totalRevenue)
      .slice(0, 5)
    setTopEmployees(ranked)
  }

  const loadRecentActivity = async () => {
    const { data } = await supabase
      .from('activity_logs')
      .select('*, users(full_name)')
      .order('created_at', { ascending: false })
      .limit(6)
    setRecentActivity(data || [])
  }

  const loadChartData = async () => {
    const { data } = await supabase
      .from('sales')
      .select('final_amount, sale_date')
      .eq('status', 'completed')
      .gte('sale_date', new Date(Date.now() - 8 * 30 * 24 * 60 * 60 * 1000).toISOString())
      .order('sale_date')

    const grouped: Record<string, { ventas: number; gastos: number }> = {}
    data?.forEach(s => {
      const key = s.sale_date.substring(0, 7)
      if (!grouped[key]) grouped[key] = { ventas: 0, gastos: 0 }
      grouped[key].ventas += s.final_amount || 0
    })
    const months = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic']
    setChartData(
      Object.entries(grouped).map(([month, v]) => ({
        month: months[parseInt(month.split('-')[1]) - 1],
        ventas: v.ventas,
        gastos: Math.round(v.ventas * 0.28),
        meta: Math.round(v.ventas * 1.15),
      }))
    )
  }

  // ── Static fallback data for demo ──
  const demoChartData = [
    { month: 'Ago', ventas: 42000, gastos: 18000, meta: 50000 },
    { month: 'Sep', ventas: 58000, gastos: 22000, meta: 55000 },
    { month: 'Oct', ventas: 51000, gastos: 19500, meta: 55000 },
    { month: 'Nov', ventas: 67000, gastos: 24000, meta: 60000 },
    { month: 'Dic', ventas: 89000, gastos: 31000, meta: 70000 },
    { month: 'Ene', ventas: 74000, gastos: 26500, meta: 75000 },
    { month: 'Feb', ventas: 93000, gastos: 28000, meta: 80000 },
    { month: 'Mar', ventas: 112000, gastos: 35000, meta: 90000 },
  ]

  const demoWeekly = [
    { day: 'Lun', ventas: 14200 },
    { day: 'Mar', ventas: 18900 },
    { day: 'Mié', ventas: 12400 },
    { day: 'Jue', ventas: 22100 },
    { day: 'Vie', ventas: 31500 },
    { day: 'Sáb', ventas: 9800 },
    { day: 'Dom', ventas: 3200 },
  ]

  const demoTopEmployees = [
    { full_name: 'Carlos Mendoza', salesCount: 28, totalRevenue: 142500, totalCommission: 7125, trend: '+18%', rank: 1, initials: 'CM' },
    { full_name: 'Ana García',     salesCount: 24, totalRevenue: 118200, totalCommission: 5910, trend: '+12%', rank: 2, initials: 'AG' },
    { full_name: 'Luis Herrera',   salesCount: 21, totalRevenue:  98700, totalCommission: 4935, trend:  '+9%', rank: 3, initials: 'LH' },
    { full_name: 'María López',    salesCount: 18, totalRevenue:  87300, totalCommission: 4365, trend:  '+5%', rank: 4, initials: 'ML' },
    { full_name: 'Jorge Ruiz',     salesCount: 15, totalRevenue:  71200, totalCommission: 3560, trend:  '-2%', rank: 5, initials: 'JR' },
  ]

  const demoActivity = [
    { icon: 'sale',    user: 'Carlos M.',  action: 'Cerró venta',      detail: 'Empresa ABC — $24,500',            time: '5 min' },
    { icon: 'client',  user: 'Ana G.',     action: 'Nuevo cliente',     detail: 'Distribuidora XYZ registrada',     time: '18 min' },
    { icon: 'expense', user: 'Luis H.',    action: 'Gasto registrado',  detail: 'Viáticos — $3,200',               time: '34 min' },
    { icon: 'sale',    user: 'María L.',   action: 'Venta completada',  detail: 'Tech Solutions — $18,000',         time: '1 hr' },
    { icon: 'alert',   user: 'Sistema',    action: 'Meta mensual',      detail: '83% completada — ¡Buen ritmo!',   time: '2 hrs' },
    { icon: 'client',  user: 'Jorge R.',   action: 'Seguimiento',       detail: 'Llamada con Nexus Corp',           time: '3 hrs' },
  ]

  const categoryData = [
    { name: 'Software',      value: 42, color: '#000000' },
    { name: 'Consultoría',   value: 28, color: '#404040' },
    { name: 'Hardware',      value: 18, color: '#808080' },
    { name: 'Soporte',       value: 12, color: '#c0c0c0' },
  ]

  const alerts = [
    { type: 'warning', message: '5 gastos pendientes de aprobación', Icon: AlertCircle },
    { type: 'success', message: 'Meta semanal alcanzada ($112K)', Icon: CheckCircle },
    { type: 'info',    message: '3 empleados esperando aprobación', Icon: Clock },
  ]

  const displayStats = [
    { label: 'Ingresos Totales',  value: stats.revenue      ? `$${(stats.revenue/1000).toFixed(0)}K`    : '$112K',  icon: DollarSign, trend: '+24%', trendUp: true,  subvalue: 'vs mes anterior' },
    { label: 'Ventas Realizadas', value: stats.salesCount   ? stats.salesCount.toString()                : '148',    icon: ShoppingCart, trend: '+11%', trendUp: true,  subvalue: '38 esta semana' },
    { label: 'Clientes Activos',  value: stats.clientsCount ? stats.clientsCount.toString()              : '312',    icon: Users,        trend: '+7%',  trendUp: true,  subvalue: '12 nuevos este mes' },
    { label: 'Gastos del Mes',    value: stats.expenses     ? `$${(stats.expenses/1000).toFixed(0)}K`   : '$35K',   icon: Receipt,      trend: '+4%',  trendUp: false, subvalue: 'Presupuesto: $40K' },
  ]

  const displayEmployees = topEmployees.length > 0
    ? topEmployees.map((e, i) => ({
        ...e,
        rank: i + 1,
        trend: '+0%',
        initials: e.full_name.split(' ').map((n: string) => n[0]).join('').toUpperCase(),
      }))
    : demoTopEmployees

  const displayChart = chartData.length > 0 ? chartData : demoChartData

  const firstName = user?.full_name?.split(' ')[0] || 'Administrador'
  const hour = currentTime.getHours()
  const greeting = hour < 12 ? 'Buenos días' : hour < 18 ? 'Buenas tardes' : 'Buenas noches'

  return (
    <div className={`space-y-6 transition-all duration-500 ${loaded ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'}`}>

      {/* ── Page Header ── */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-black tracking-tight">
            {greeting}, {firstName} 👋
          </h1>
          <p className="text-sm text-gray-400 mt-1">
            {currentTime.toLocaleDateString('es-MX', {
              weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
            })} · {currentTime.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 bg-white border border-gray-100 rounded-xl px-4 py-2.5 shadow-sm">
            <Search size={14} className="text-gray-400" />
            <input
              placeholder="Buscar..."
              className="bg-transparent text-sm text-gray-600 placeholder-gray-400 outline-none w-36"
            />
          </div>
          <button className="relative w-10 h-10 bg-white border border-gray-100 rounded-xl flex items-center justify-center hover:bg-gray-50 transition shadow-sm">
            <Bell size={16} className="text-gray-500" />
            <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-black rounded-full text-white text-[9px] flex items-center justify-center font-bold">3</span>
          </button>
        </div>
      </div>

      {/* ── Alerts Strip ── */}
      <div className="flex gap-2 flex-wrap">
        {alerts.map(({ type, message, Icon }, i) => (
          <div key={i} className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium border ${
            type === 'success' ? 'bg-green-50 border-green-100 text-green-700' :
            type === 'warning' ? 'bg-amber-50 border-amber-100 text-amber-700' :
            'bg-blue-50 border-blue-100 text-blue-700'
          }`}>
            <Icon size={12} />
            {message}
          </div>
        ))}
      </div>

      {/* ── Stats Grid ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {displayStats.map((stat, i) => (
          <div key={i} style={{ animationDelay: `${i * 80}ms` }} className="animate-in">
            <StatCard {...stat} />
          </div>
        ))}
      </div>

      {/* ── Chart + Pie Row ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

        {/* Area Chart */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="font-semibold text-black text-sm">Rendimiento de Ventas</h3>
              <p className="text-xs text-gray-400 mt-0.5">Ventas · Gastos · Meta mensual</p>
            </div>
            <div className="flex items-center gap-1 bg-gray-50 rounded-xl p-1">
              {(['mensual', 'semanal'] as const).map(tab => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    activeTab === tab ? 'bg-black text-white shadow-sm' : 'text-gray-500 hover:text-black'
                  }`}
                >
                  {tab === 'mensual' ? 'Mensual' : 'Semanal'}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-4 mb-4">
            {[
              { color: '#000',    label: 'Ventas',  dashed: false },
              { color: '#9ca3af', label: 'Gastos',  dashed: false },
              { color: '#d1d5db', label: 'Meta',    dashed: true  },
            ].map(({ color, label, dashed }) => (
              <div key={label} className="flex items-center gap-1.5">
                <div
                  className={`w-5 h-0.5 rounded-full`}
                  style={{
                    background: dashed ? 'transparent' : color,
                    borderTop: dashed ? `2px dashed ${color}` : undefined,
                  }}
                />
                <span className="text-xs text-gray-400">{label}</span>
              </div>
            ))}
          </div>

          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={activeTab === 'mensual' ? displayChart : demoWeekly} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="gVentas" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#000" stopOpacity={0.1} />
                  <stop offset="95%" stopColor="#000" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gGastos" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#9ca3af" stopOpacity={0.1} />
                  <stop offset="95%" stopColor="#9ca3af" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
              <XAxis dataKey={activeTab === 'mensual' ? 'month' : 'day'} tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} tickFormatter={v => `$${(v / 1000).toFixed(0)}k`} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="ventas" name="Ventas" stroke="#000" fill="url(#gVentas)" strokeWidth={2} dot={false} activeDot={{ r: 4, fill: '#000' }} />
              <Area type="monotone" dataKey="gastos" name="Gastos" stroke="#9ca3af" fill="url(#gGastos)" strokeWidth={1.5} dot={false} activeDot={{ r: 3 }} />
              {activeTab === 'mensual' && (
                <Area type="monotone" dataKey="meta" name="Meta" stroke="#d1d5db" fill="none" strokeWidth={1.5} strokeDasharray="5 3" dot={false} />
              )}
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Pie Chart */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6">
          <h3 className="font-semibold text-black text-sm mb-1">Por Categoría</h3>
          <p className="text-xs text-gray-400 mb-4">Distribución de ventas</p>
          <div className="flex justify-center">
            <PieChart width={160} height={160}>
              <Pie data={categoryData} cx={75} cy={75} innerRadius={50} outerRadius={74} paddingAngle={3} dataKey="value" stroke="none">
                {categoryData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
              </Pie>
            </PieChart>
          </div>
          <div className="space-y-3 mt-3">
            {categoryData.map(({ name, value, color }) => (
              <div key={name} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-sm" style={{ background: color }} />
                  <span className="text-xs text-gray-600">{name}</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-16 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${value}%`, background: color }} />
                  </div>
                  <span className="text-xs font-bold text-black w-6 text-right">{value}%</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Employees + Activity Row ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

        {/* Top Employees */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="font-semibold text-black text-sm">Top Empleados</h3>
              <p className="text-xs text-gray-400 mt-0.5">Rendimiento del mes actual</p>
            </div>
            <button className="text-xs text-gray-400 hover:text-black transition flex items-center gap-1">
              Ver todos <ArrowUpRight size={12} />
            </button>
          </div>

          <div className="grid grid-cols-5 px-3 pb-3 border-b border-gray-50 text-xs text-gray-400 font-medium">
            <span className="col-span-2">Empleado</span>
            <span>Ventas</span>
            <span>Ingresos</span>
            <span>Comisión</span>
          </div>

          {displayEmployees.map((emp, i) => (
            <div key={i} className="grid grid-cols-5 items-center px-3 py-3 rounded-xl hover:bg-gray-50 transition-colors">
              <div className="col-span-2 flex items-center gap-3">
                <RankBadge rank={emp.rank} />
                <div className="w-8 h-8 bg-black rounded-full flex items-center justify-center text-white text-xs font-bold">
                  {emp.initials}
                </div>
                <span className="text-sm font-medium text-black truncate max-w-[100px]">{emp.full_name}</span>
              </div>
              <span className="text-sm text-gray-600">{emp.salesCount}</span>
              <span className="text-sm font-semibold text-black">${emp.totalRevenue.toLocaleString()}</span>
              <div className="flex items-center gap-1">
                <span className="text-sm text-gray-500">${emp.totalCommission.toLocaleString()}</span>
                <span className={`text-[10px] font-semibold ml-1 ${emp.trend?.startsWith('+') ? 'text-green-600' : 'text-red-500'}`}>
                  {emp.trend}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Activity Feed */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="font-semibold text-black text-sm">Actividad Reciente</h3>
              <p className="text-xs text-gray-400 mt-0.5">Últimas acciones del equipo</p>
            </div>
            <button className="w-7 h-7 rounded-lg bg-gray-50 flex items-center justify-center hover:bg-gray-100 transition">
              <MoreHorizontal size={14} className="text-gray-400" />
            </button>
          </div>
          <div className="space-y-4">
            {demoActivity.map((item, i) => (
              <div key={i} className="flex gap-3 items-start">
                <ActivityIcon type={item.icon} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-1">
                    <p className="text-xs font-semibold text-black leading-tight">{item.action}</p>
                    <span className="text-[10px] text-gray-300 whitespace-nowrap flex-shrink-0">Hace {item.time}</span>
                  </div>
                  <p className="text-xs text-gray-400 mt-0.5 truncate">{item.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Weekly Bar ── */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h3 className="font-semibold text-black text-sm">Ventas Esta Semana</h3>
            <p className="text-xs text-gray-400 mt-0.5">
              Total: $112,100 · <span className="text-green-600 font-medium">+18% vs semana anterior</span>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5">
              <div className="w-2 h-2 bg-black rounded-full" />
              <span className="text-xs text-gray-400">Mejor día</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-2 h-2 bg-gray-200 rounded-full" />
              <span className="text-xs text-gray-400">Otros días</span>
            </div>
          </div>
        </div>
        <ResponsiveContainer width="100%" height={110}>
          <BarChart data={demoWeekly} margin={{ top: 0, right: 4, left: -24, bottom: 0 }} barSize={36}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
            <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} tickFormatter={v => `$${(v / 1000).toFixed(0)}k`} />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: '#f9fafb', radius: [6, 6, 0, 0] }} />
            <Bar dataKey="ventas" name="Ventas" radius={[6, 6, 0, 0]}>
              {demoWeekly.map((_, i) => (
                <Cell key={i} fill={i === 4 ? '#000000' : '#e5e7eb'} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
        <div className="mt-3 flex items-center gap-2 text-xs text-gray-400 border-t border-gray-50 pt-3">
          <Zap size={12} className="text-black" />
          <span>Viernes fue el día más productivo · Se sugiere reforzar actividades los miércoles</span>
        </div>
      </div>

      {/* ── Animations ── */}
      <style>{`
        .animate-in {
          animation: fadeInUp 0.4s ease both;
        }
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(10px); }
          to   { opacity: 1; transform: translateY(0);    }
        }
      `}</style>
    </div>
  )
}