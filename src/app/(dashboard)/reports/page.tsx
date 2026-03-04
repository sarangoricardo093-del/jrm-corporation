'use client'
import { useState, useEffect, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/hooks/useAuth'
import {
  BarChart, Bar, AreaChart, Area, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts'
import {
  Download, FileText, FileSpreadsheet, RefreshCw,
  Calendar, Filter, X, ChevronDown, DollarSign,
  TrendingUp, Users, ShoppingCart, Award, Receipt,
  BarChart2, PieChart as PieIcon, ArrowUpRight,
  CheckCircle, Clock, XCircle, Printer, Mail,
  AlertCircle, Building2, Zap, Star
} from 'lucide-react'
import * as XLSX from 'xlsx'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import { format, subMonths, startOfMonth, endOfMonth, parseISO } from 'date-fns'
import { es } from 'date-fns/locale'
import toast from 'react-hot-toast'

// ─── Types ────────────────────────────────────────────────────
interface ReportFilters {
  dateFrom: string
  dateTo:   string
  type:     'sales' | 'expenses' | 'commissions' | 'employees' | 'clients'
  status:   string
  employee: string
}

interface SaleRow {
  id: string
  sale_date: string
  description: string
  client: string
  employee: string
  quantity: number
  unit_price: number
  discount_percent: number
  final_amount: number
  status: string
}

interface ExpenseRow {
  id: string
  expense_date: string
  category: string
  description: string
  employee: string
  amount: number
  status: string
}

interface CommissionRow {
  id: string
  created_at: string
  employee: string
  sale_description: string
  sale_amount: number
  rate: number
  commission_amount: number
  status: string
}

interface EmployeeRow {
  id: string
  full_name: string
  email: string
  department: string
  position: string
  role: string
  status: string
  commission_rate: number
  total_sales: number
  total_revenue: number
  total_commissions: number
  hire_date: string
}

interface ClientRow {
  id: string
  company_name: string
  contact_name: string
  email: string
  phone: string
  city: string
  industry: string
  status: string
  assigned_to: string
  created_at: string
}

// ─── Constants ────────────────────────────────────────────────
const fmt = (n: number) =>
  `$${(n || 0).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

const REPORT_TYPES = [
  { key: 'sales',       label: 'Ventas',      icon: ShoppingCart, color: '#000' },
  { key: 'expenses',    label: 'Gastos',      icon: Receipt,      color: '#374151' },
  { key: 'commissions', label: 'Comisiones',  icon: Award,        color: '#4B5563' },
  { key: 'employees',   label: 'Empleados',   icon: Users,        color: '#6B7280' },
  { key: 'clients',     label: 'Clientes',    icon: Building2,    color: '#9CA3AF' },
] as const

const MONTHS = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic']
const PIE_COLORS = ['#000','#374151','#6B7280','#9CA3AF','#D1D5DB','#4B5563']

// ─── Custom Tooltip ───────────────────────────────────────────
function ChartTip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white border border-gray-100 rounded-xl p-3 shadow-lg text-xs">
      <p className="font-bold text-gray-700 mb-2">{label}</p>
      {payload.map((p: any, i: number) => (
        <div key={i} className="flex items-center gap-2 mb-1">
          <div className="w-2 h-2 rounded-full" style={{ background: p.color }} />
          <span className="text-gray-500">{p.name}:</span>
          <span className="font-bold text-black">
            {typeof p.value === 'number' && p.value > 100 ? fmt(p.value) : p.value}
          </span>
        </div>
      ))}
    </div>
  )
}

// ─── Stat Card ────────────────────────────────────────────────
function StatCard({ label, value, sub, icon: Icon, dark }: {
  label: string; value: string; sub?: string; icon: any; dark?: boolean
}) {
  return (
    <div className={`p-5 rounded-2xl border ${dark ? 'bg-black border-black' : 'bg-white border-gray-100 hover:shadow-sm'} transition`}>
      <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 ${dark ? 'bg-white/10' : 'bg-gray-50'}`}>
        <Icon size={16} className={dark ? 'text-white' : 'text-gray-500'} />
      </div>
      <p className={`text-2xl font-bold tracking-tight ${dark ? 'text-white' : 'text-black'}`}>{value}</p>
      <p className={`text-xs font-medium mt-0.5 ${dark ? 'text-white/50' : 'text-gray-400'}`}>{label}</p>
      {sub && <p className={`text-[11px] mt-1 ${dark ? 'text-white/30' : 'text-gray-300'}`}>{sub}</p>}
    </div>
  )
}

// ─── Export Utilities ─────────────────────────────────────────
const buildExcelSales = (rows: SaleRow[], company: string, period: string) => {
  const wb = XLSX.utils.book_new()

  // Summary sheet
  const completed  = rows.filter(r => r.status === 'completed')
  const totalRev   = completed.reduce((a, r) => a + r.final_amount, 0)
  const avgTicket  = completed.length > 0 ? totalRev / completed.length : 0

  const summary = [
    ['REPORTE DE VENTAS', '', ''],
    [company, '', ''],
    ['Período:', period, ''],
    ['Generado:', new Date().toLocaleString('es-MX'), ''],
    ['', '', ''],
    ['RESUMEN', '', ''],
    ['Total ventas',      rows.length,         ''],
    ['Ventas completadas',completed.length,    ''],
    ['Ingresos totales',  totalRev,            ''],
    ['Ticket promedio',   avgTicket,           ''],
    ['Tasa de cierre',    `${rows.length > 0 ? Math.round(completed.length / rows.length * 100) : 0}%`, ''],
  ]
  const wsSummary = XLSX.utils.aoa_to_sheet(summary)
  wsSummary['!cols'] = [{ wch: 25 }, { wch: 20 }, { wch: 15 }]
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Resumen')

  // Detail sheet
  const headers = ['Fecha','Descripción','Cliente','Vendedor','Cantidad','P.Unitario','Descuento%','Total','Estado']
  const data = rows.map(r => [
    r.sale_date, r.description, r.client, r.employee,
    r.quantity, r.unit_price, `${r.discount_percent}%`, r.final_amount, r.status
  ])
  const wsDetail = XLSX.utils.aoa_to_sheet([headers, ...data])
  wsDetail['!cols'] = [
    { wch: 12 }, { wch: 30 }, { wch: 22 }, { wch: 22 },
    { wch: 10 }, { wch: 14 }, { wch: 12 }, { wch: 14 }, { wch: 12 }
  ]
  XLSX.utils.book_append_sheet(wb, wsDetail, 'Detalle Ventas')

  return wb
}

const buildExcelExpenses = (rows: ExpenseRow[], company: string, period: string) => {
  const wb       = XLSX.utils.book_new()
  const approved = rows.filter(r => r.status === 'approved')
  const total    = approved.reduce((a, r) => a + r.amount, 0)

  const summary = [
    ['REPORTE DE GASTOS', '', ''],
    [company, '', ''],
    ['Período:', period, ''],
    ['', '', ''],
    ['RESUMEN', '', ''],
    ['Total registros',  rows.length,      ''],
    ['Aprobados',        approved.length,  ''],
    ['Monto total aprobado', total,        ''],
  ]
  const wsSummary = XLSX.utils.aoa_to_sheet(summary)
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Resumen')

  // By category
  const bycat: Record<string, number> = {}
  approved.forEach(r => { bycat[r.category] = (bycat[r.category] || 0) + r.amount })
  const catData = [['Categoría', 'Monto'], ...Object.entries(bycat).sort(([,a],[,b]) => b - a)]
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(catData), 'Por Categoría')

  const headers = ['Fecha','Categoría','Descripción','Empleado','Monto','Estado']
  const data = rows.map(r => [r.expense_date, r.category, r.description, r.employee, r.amount, r.status])
  const wsD = XLSX.utils.aoa_to_sheet([headers, ...data])
  wsD['!cols'] = [{ wch: 12 }, { wch: 22 }, { wch: 30 }, { wch: 22 }, { wch: 14 }, { wch: 12 }]
  XLSX.utils.book_append_sheet(wb, wsD, 'Detalle Gastos')
  return wb
}

const buildExcelCommissions = (rows: CommissionRow[], company: string, period: string) => {
  const wb    = XLSX.utils.book_new()
  const paid  = rows.filter(r => r.status === 'paid')
  const total = rows.reduce((a, r) => a + r.commission_amount, 0)

  const summary = [
    ['REPORTE DE COMISIONES', '', ''],
    [company, '', ''],
    ['Período:', period, ''],
    ['', '', ''],
    ['Total comisiones', rows.length,  ''],
    ['Pagadas',          paid.length,  ''],
    ['Monto total',      total,        ''],
  ]
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(summary), 'Resumen')

  const headers = ['Fecha','Empleado','Venta','Monto Venta','Tasa%','Comisión','Estado']
  const data = rows.map(r => [
    r.created_at, r.employee, r.sale_description,
    r.sale_amount, `${r.rate}%`, r.commission_amount, r.status
  ])
  const ws = XLSX.utils.aoa_to_sheet([headers, ...data])
  ws['!cols'] = [{ wch: 12 }, { wch: 22 }, { wch: 28 }, { wch: 14 }, { wch: 8 }, { wch: 14 }, { wch: 12 }]
  XLSX.utils.book_append_sheet(wb, ws, 'Detalle')
  return wb
}

const buildExcelEmployees = (rows: EmployeeRow[], company: string) => {
  const wb = XLSX.utils.book_new()
  const headers = ['Nombre','Email','Departamento','Cargo','Rol','Estado','Comisión%','Ventas','Ingresos','Comisiones','Ingreso']
  const data = rows.map(r => [
    r.full_name, r.email, r.department, r.position, r.role,
    r.status, `${r.commission_rate}%`, r.total_sales,
    r.total_revenue, r.total_commissions, r.hire_date
  ])
  const ws = XLSX.utils.aoa_to_sheet([
    [`REPORTE DE EMPLEADOS — ${company}`],
    [`Generado: ${new Date().toLocaleString('es-MX')}`],
    [],
    headers,
    ...data
  ])
  ws['!cols'] = [
    { wch: 22 }, { wch: 26 }, { wch: 18 }, { wch: 20 }, { wch: 12 },
    { wch: 12 }, { wch: 10 }, { wch: 8 }, { wch: 14 }, { wch: 14 }, { wch: 12 }
  ]
  XLSX.utils.book_append_sheet(wb, ws, 'Empleados')
  return wb
}

const buildExcelClients = (rows: ClientRow[], company: string) => {
  const wb = XLSX.utils.book_new()
  const headers = ['Empresa','Contacto','Email','Teléfono','Ciudad','Industria','Estado','Asignado a','Registrado']
  const data = rows.map(r => [
    r.company_name, r.contact_name, r.email, r.phone,
    r.city, r.industry, r.status, r.assigned_to,
    new Date(r.created_at).toLocaleDateString('es-MX')
  ])
  const ws = XLSX.utils.aoa_to_sheet([
    [`REPORTE DE CLIENTES — ${company}`],
    [`Generado: ${new Date().toLocaleString('es-MX')}`],
    [],
    headers, ...data
  ])
  ws['!cols'] = [
    { wch: 26 }, { wch: 22 }, { wch: 26 }, { wch: 16 },
    { wch: 16 }, { wch: 18 }, { wch: 12 }, { wch: 22 }, { wch: 14 }
  ]
  XLSX.utils.book_append_sheet(wb, ws, 'Clientes')
  return wb
}

// ─── PDF builder ──────────────────────────────────────────────
const buildPDF = (
  title: string,
  subtitle: string,
  company: string,
  headers: string[],
  rows: (string | number)[][],
  summaryLines?: string[]
) => {
  const doc = new jsPDF({ orientation: rows[0]?.length > 6 ? 'landscape' : 'portrait' })
  const pageW = doc.internal.pageSize.getWidth()

  // Header bar
  doc.setFillColor(0, 0, 0)
  doc.rect(0, 0, pageW, 28, 'F')

  // Logo text
  doc.setTextColor(255, 255, 255)
  doc.setFontSize(14)
  doc.setFont('helvetica', 'bold')
  doc.text(company, 14, 11)

  doc.setFontSize(9)
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(200, 200, 200)
  doc.text(`Generado: ${new Date().toLocaleString('es-MX')}`, 14, 20)

  // Title
  doc.setTextColor(0, 0, 0)
  doc.setFontSize(18)
  doc.setFont('helvetica', 'bold')
  doc.text(title, 14, 42)

  doc.setFontSize(10)
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(100, 100, 100)
  doc.text(subtitle, 14, 50)

  // Summary box
  if (summaryLines?.length) {
    doc.setFillColor(248, 248, 248)
    doc.roundedRect(14, 56, pageW - 28, 6 + summaryLines.length * 6, 3, 3, 'F')
    summaryLines.forEach((line, i) => {
      doc.setFontSize(9)
      doc.setFont('helvetica', i === 0 ? 'bold' : 'normal')
      doc.setTextColor(i === 0 ? 0 : 80, i === 0 ? 0 : 80, i === 0 ? 0 : 80)
      doc.text(line, 20, 63 + i * 6)
    })
  }

  const startY = summaryLines?.length ? 62 + summaryLines.length * 6 + 4 : 58

  // Table
  autoTable(doc, {
    head: [headers],
    body: rows,
    startY,
    theme: 'striped',
    headStyles: {
      fillColor: [0, 0, 0],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8,
    },
    bodyStyles:      { fontSize: 8, textColor: [40, 40, 40] },
    alternateRowStyles: { fillColor: [248, 248, 248] },
    styles:          { cellPadding: 3, overflow: 'linebreak' },
    margin:          { left: 14, right: 14 },
  })

  // Footer
  const pages = (doc as any).internal.getNumberOfPages()
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i)
    doc.setFontSize(8)
    doc.setTextColor(160, 160, 160)
    doc.text(
      `${company} · ${title} · Página ${i} de ${pages}`,
      14, doc.internal.pageSize.getHeight() - 8
    )
  }

  return doc
}

// ─── Main Page ────────────────────────────────────────────────
export default function ReportsPage() {
  const { user, isAdmin } = useAuth()
  const supabase = createClient()

  const [filters, setFilters] = useState<ReportFilters>({
    dateFrom: format(startOfMonth(subMonths(new Date(), 2)), 'yyyy-MM-dd'),
    dateTo:   format(endOfMonth(new Date()), 'yyyy-MM-dd'),
    type:     'sales',
    status:   'all',
    employee: 'all',
  })

  const [loading,     setLoading]     = useState(false)
  const [generating,  setGenerating]  = useState<string | null>(null)
  const [company,     setCompany]     = useState('JRM Corporation')
  const [employees,   setEmployees]   = useState<{ id: string; full_name: string }[]>([])

  // Data
  const [salesData,       setSalesData]       = useState<SaleRow[]>([])
  const [expensesData,    setExpensesData]     = useState<ExpenseRow[]>([])
  const [commissionsData, setCommissionsData]  = useState<CommissionRow[]>([])
  const [employeesData,   setEmployeesData]    = useState<EmployeeRow[]>([])
  const [clientsData,     setClientsData]      = useState<ClientRow[]>([])

  // Chart data
  const [monthlyChart,  setMonthlyChart]   = useState<any[]>([])
  const [categoryChart, setCategoryChart]  = useState<any[]>([])
  const [statusChart,   setStatusChart]    = useState<any[]>([])

  // Summary stats
  const [summaryStats, setSummaryStats] = useState({
    totalRevenue: 0, totalExpenses: 0, totalCommissions: 0,
    totalSales: 0, completedSales: 0, conversionRate: 0
  })

  useEffect(() => { loadCompany(); loadEmployeeList() }, [])
  useEffect(() => { loadData() }, [filters])

  const loadCompany = async () => {
    const { data } = await supabase.from('company_settings').select('company_name').single()
    if (data) setCompany(data.company_name)
  }

  const loadEmployeeList = async () => {
    const { data } = await supabase.from('users').select('id, full_name').eq('status', 'active')
    setEmployees(data || [])
  }

  const setFilter = (k: keyof ReportFilters) => (v: string) =>
    setFilters(f => ({ ...f, [k]: v }))

  const loadData = async () => {
    setLoading(true)
    await Promise.all([
      loadSales(), loadExpenses(), loadCommissions(),
      loadEmployeesData(), loadClientsData()
    ])
    setLoading(false)
  }

  // ── Load Sales ──
  const loadSales = async () => {
    let q = supabase
      .from('sales')
      .select('*, clients:client_id(company_name), users:employee_id(full_name)')
      .gte('sale_date', filters.dateFrom)
      .lte('sale_date', filters.dateTo)
      .order('sale_date', { ascending: false })

    if (!isAdmin()) q = q.eq('employee_id', user?.id)
    if (filters.employee !== 'all') q = q.eq('employee_id', filters.employee)
    if (filters.status !== 'all' && filters.type === 'sales')
      q = q.eq('status', filters.status)

    const { data } = await q
    const rows: SaleRow[] = (data || []).map(s => ({
      id:               s.id,
      sale_date:        s.sale_date,
      description:      s.description,
      client:           (s.clients as any)?.company_name || '—',
      employee:         (s.users as any)?.full_name      || '—',
      quantity:         s.quantity,
      unit_price:       s.unit_price,
      discount_percent: s.discount_percent || 0,
      final_amount:     s.final_amount     || s.total_amount || 0,
      status:           s.status,
    }))
    setSalesData(rows)

    // Charts
    const byMonth: Record<string, { ventas: number; ingresos: number }> = {}
    rows.forEach(r => {
      const m = r.sale_date?.substring(0, 7) || ''
      if (!byMonth[m]) byMonth[m] = { ventas: 0, ingresos: 0 }
      byMonth[m].ventas++
      if (r.status === 'completed') byMonth[m].ingresos += r.final_amount
    })
    setMonthlyChart(
      Object.entries(byMonth).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => ({
        mes: MONTHS[parseInt(k.split('-')[1]) - 1] + ' ' + k.split('-')[0].slice(2),
        ...v
      }))
    )

    const completed  = rows.filter(r => r.status === 'completed')
    const totalRev   = completed.reduce((a, r) => a + r.final_amount, 0)
    setSummaryStats(s => ({
      ...s,
      totalRevenue:   totalRev,
      totalSales:     rows.length,
      completedSales: completed.length,
      conversionRate: rows.length > 0 ? Math.round(completed.length / rows.length * 100) : 0,
    }))

    const byStatus = [
      { name: 'Completadas', value: completed.length,                              fill: '#000' },
      { name: 'Pendientes',  value: rows.filter(r => r.status === 'pending').length, fill: '#6B7280' },
      { name: 'Canceladas',  value: rows.filter(r => r.status === 'cancelled').length,fill: '#D1D5DB' },
    ]
    setStatusChart(byStatus)
  }

  // ── Load Expenses ──
  const loadExpenses = async () => {
    let q = supabase
      .from('expenses')
      .select('*, users:employee_id(full_name)')
      .gte('expense_date', filters.dateFrom)
      .lte('expense_date', filters.dateTo)
      .order('expense_date', { ascending: false })

    if (!isAdmin()) q = q.eq('employee_id', user?.id)

    const { data } = await q
    const rows: ExpenseRow[] = (data || []).map(e => ({
      id:           e.id,
      expense_date: e.expense_date,
      category:     e.category,
      description:  e.description,
      employee:     (e.users as any)?.full_name || '—',
      amount:       e.amount,
      status:       e.status,
    }))
    setExpensesData(rows)

    const approved = rows.filter(r => r.status === 'approved')
    setSummaryStats(s => ({
      ...s,
      totalExpenses: approved.reduce((a, r) => a + r.amount, 0)
    }))

    const bycat: Record<string, number> = {}
    approved.forEach(r => { bycat[r.category] = (bycat[r.category] || 0) + r.amount })
    setCategoryChart(
      Object.entries(bycat).sort(([,a],[,b]) => b - a).slice(0, 6).map(([name, value]) => ({ name, value }))
    )
  }

  // ── Load Commissions ──
  const loadCommissions = async () => {
    let q = supabase
      .from('commissions')
      .select('*, users:employee_id(full_name), sales:sale_id(description, final_amount)')
      .order('created_at', { ascending: false })

    if (!isAdmin()) q = q.eq('employee_id', user?.id)

    const { data } = await q
    const rows: CommissionRow[] = (data || []).map(c => ({
      id:               c.id,
      created_at:       c.created_at?.substring(0, 10),
      employee:         (c.users as any)?.full_name          || '—',
      sale_description: (c.sales as any)?.description        || '—',
      sale_amount:      (c.sales as any)?.final_amount       || 0,
      rate:             c.commission_rate,
      commission_amount:c.commission_amount,
      status:           c.status,
    }))
    setCommissionsData(rows)
    setSummaryStats(s => ({
      ...s,
      totalCommissions: rows.reduce((a, r) => a + r.commission_amount, 0)
    }))
  }

  // ── Load Employees ──
  const loadEmployeesData = async () => {
    const { data } = await supabase
      .from('users')
      .select('*, roles(name)')
    if (!data) return

    const enriched = await Promise.all(data.map(async emp => {
      const [{ data: sales }, { data: comms }] = await Promise.all([
        supabase.from('sales').select('final_amount, status').eq('employee_id', emp.id),
        supabase.from('commissions').select('commission_amount').eq('employee_id', emp.id),
      ])
      const completed = sales?.filter(s => s.status === 'completed') || []
      return {
        id:               emp.id,
        full_name:        emp.full_name,
        email:            emp.email,
        department:       emp.department || '—',
        position:         emp.position   || '—',
        role:             (emp.roles as any)?.name || 'employee',
        status:           emp.status,
        commission_rate:  emp.commission_rate,
        hire_date:        emp.hire_date  || '—',
        total_sales:      sales?.length  || 0,
        total_revenue:    completed.reduce((a, s) => a + (s.final_amount || 0), 0),
        total_commissions:comms?.reduce((a, c) => a + (c.commission_amount || 0), 0) || 0,
      } as EmployeeRow
    }))
    setEmployeesData(enriched)
  }

  // ── Load Clients ──
  const loadClientsData = async () => {
    const { data } = await supabase
      .from('clients')
      .select('*, users:assigned_to(full_name)')
    const rows: ClientRow[] = (data || []).map(c => ({
      id:           c.id,
      company_name: c.company_name,
      contact_name: c.contact_name || '—',
      email:        c.email        || '—',
      phone:        c.phone        || '—',
      city:         c.city         || '—',
      industry:     c.industry     || '—',
      status:       c.status,
      assigned_to:  (c.users as any)?.full_name || '—',
      created_at:   c.created_at,
    }))
    setClientsData(rows)
  }

  // ── Period label ──
  const periodLabel = `${format(parseISO(filters.dateFrom), 'dd MMM yyyy', { locale: es })} — ${format(parseISO(filters.dateTo), 'dd MMM yyyy', { locale: es })}`

  // ── Export XLSX ──
  const exportXLSX = async () => {
    setGenerating('xlsx')
    try {
      let wb: XLSX.WorkBook
      const period = periodLabel

      if (filters.type === 'sales')
        wb = buildExcelSales(salesData, company, period)
      else if (filters.type === 'expenses')
        wb = buildExcelExpenses(expensesData, company, period)
      else if (filters.type === 'commissions')
        wb = buildExcelCommissions(commissionsData, company, period)
      else if (filters.type === 'employees')
        wb = buildExcelEmployees(employeesData, company)
      else
        wb = buildExcelClients(clientsData, company)

      const name  = REPORT_TYPES.find(r => r.key === filters.type)?.label || filters.type
      const fname = `JRM_${name}_${format(new Date(), 'yyyyMMdd_HHmm')}.xlsx`
      XLSX.writeFile(wb, fname)
      toast.success('Excel exportado correctamente')
    } catch (e) {
      toast.error('Error al generar Excel')
    }
    setGenerating(null)
  }

  // ── Export PDF ──
  const exportPDF = async () => {
    setGenerating('pdf')
    try {
      const name = REPORT_TYPES.find(r => r.key === filters.type)?.label || filters.type
      let doc: jsPDF

      if (filters.type === 'sales') {
        const completed = salesData.filter(r => r.status === 'completed')
        doc = buildPDF(
          `Reporte de Ventas`,
          `Período: ${periodLabel}`,
          company,
          ['Fecha','Descripción','Cliente','Vendedor','Cant.','P.Unit','Desc%','Total','Estado'],
          salesData.map(r => [
            r.sale_date, r.description.slice(0,30), r.client.slice(0,20),
            r.employee.slice(0,18), r.quantity,
            fmt(r.unit_price), `${r.discount_percent}%`, fmt(r.final_amount), r.status
          ]),
          [
            `Período: ${periodLabel}`,
            `Total ventas: ${salesData.length}   Completadas: ${completed.length}   Ingresos: ${fmt(completed.reduce((a,r) => a+r.final_amount,0))}   Tasa cierre: ${summaryStats.conversionRate}%`,
          ]
        )
      } else if (filters.type === 'expenses') {
        const approved = expensesData.filter(r => r.status === 'approved')
        doc = buildPDF(
          `Reporte de Gastos`,
          `Período: ${periodLabel}`,
          company,
          ['Fecha','Categoría','Descripción','Empleado','Monto','Estado'],
          expensesData.map(r => [r.expense_date, r.category, r.description.slice(0,30), r.employee.slice(0,20), fmt(r.amount), r.status]),
          [`Total registros: ${expensesData.length}   Aprobados: ${approved.length}   Monto total: ${fmt(approved.reduce((a,r) => a+r.amount,0))}`]
        )
      } else if (filters.type === 'commissions') {
        doc = buildPDF(
          `Reporte de Comisiones`,
          `Período: ${periodLabel}`,
          company,
          ['Fecha','Empleado','Venta','Monto Venta','Tasa','Comisión','Estado'],
          commissionsData.map(r => [r.created_at, r.employee.slice(0,18), r.sale_description.slice(0,25), fmt(r.sale_amount), `${r.rate}%`, fmt(r.commission_amount), r.status]),
          [`Total comisiones: ${commissionsData.length}   Monto total: ${fmt(commissionsData.reduce((a,r) => a+r.commission_amount,0))}`]
        )
      } else if (filters.type === 'employees') {
        doc = buildPDF(
          `Reporte de Empleados`,
          `Generado: ${new Date().toLocaleDateString('es-MX')}`,
          company,
          ['Nombre','Email','Depto','Cargo','Rol','Estado','Com%','Ventas','Ingresos'],
          employeesData.map(r => [r.full_name, r.email.slice(0,24), r.department.slice(0,14), r.position.slice(0,16), r.role, r.status, `${r.commission_rate}%`, r.total_sales, fmt(r.total_revenue)]),
          [`Total empleados: ${employeesData.length}   Activos: ${employeesData.filter(e => e.status === 'active').length}`]
        )
      } else {
        doc = buildPDF(
          `Reporte de Clientes`,
          `Generado: ${new Date().toLocaleDateString('es-MX')}`,
          company,
          ['Empresa','Contacto','Email','Ciudad','Industria','Estado','Asignado a'],
          clientsData.map(r => [r.company_name.slice(0,22), r.contact_name.slice(0,18), r.email.slice(0,22), r.city, r.industry.slice(0,14), r.status, r.assigned_to.slice(0,18)]),
          [`Total clientes: ${clientsData.length}   Activos: ${clientsData.filter(c => c.status === 'active').length}`]
        )
      }

      const fname = `JRM_${name}_${format(new Date(), 'yyyyMMdd_HHmm')}.pdf`
      doc.save(fname)
      toast.success('PDF exportado correctamente')
    } catch (e) {
      toast.error('Error al generar PDF')
    }
    setGenerating(null)
  }

  // ── Current data rows ──
  const currentRows = {
    sales:       salesData,
    expenses:    expensesData,
    commissions: commissionsData,
    employees:   employeesData,
    clients:     clientsData,
  }[filters.type]

  return (
    <div className="space-y-6">

      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-black tracking-tight">Reportes</h1>
          <p className="text-sm text-gray-400 mt-0.5">
            Exporta y analiza los datos de tu empresa
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={exportXLSX}
            disabled={generating !== null}
            className="flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 hover:border-gray-300 transition disabled:opacity-50"
          >
            {generating === 'xlsx'
              ? <RefreshCw size={15} className="animate-spin text-green-600" />
              : <FileSpreadsheet size={15} className="text-green-600" />
            }
            Excel
          </button>
          <button
            onClick={exportPDF}
            disabled={generating !== null}
            className="flex items-center gap-2 px-5 py-2.5 bg-black text-white rounded-xl text-sm font-semibold hover:bg-gray-800 transition disabled:opacity-50 shadow-sm"
          >
            {generating === 'pdf'
              ? <RefreshCw size={15} className="animate-spin" />
              : <FileText size={15} />
            }
            PDF
          </button>
        </div>
      </div>

      {/* ── Report Type Selector ── */}
      <div className="grid grid-cols-5 gap-3">
        {REPORT_TYPES.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setFilter('type')(key)}
            className={`p-4 rounded-2xl border text-left transition-all duration-200 ${
              filters.type === key
                ? 'bg-black border-black shadow-md'
                : 'bg-white border-gray-100 hover:border-gray-300 hover:shadow-sm'
            }`}
          >
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center mb-2 ${
              filters.type === key ? 'bg-white/10' : 'bg-gray-50'
            }`}>
              <Icon size={16} className={filters.type === key ? 'text-white' : 'text-gray-500'} />
            </div>
            <p className={`text-sm font-semibold ${filters.type === key ? 'text-white' : 'text-black'}`}>
              {label}
            </p>
            <p className={`text-[11px] mt-0.5 ${filters.type === key ? 'text-white/50' : 'text-gray-400'}`}>
              {key === 'sales'       ? `${salesData.length} registros` :
               key === 'expenses'    ? `${expensesData.length} registros` :
               key === 'commissions' ? `${commissionsData.length} registros` :
               key === 'employees'   ? `${employeesData.length} empleados` :
                                       `${clientsData.length} clientes`}
            </p>
          </button>
        ))}
      </div>

      {/* ── Filters ── */}
      <div className="bg-white border border-gray-100 rounded-2xl p-4 flex items-center gap-4 flex-wrap shadow-sm">
        {/* Date range */}
        <div className="flex items-center gap-2">
          <Calendar size={14} className="text-gray-400 flex-shrink-0" />
          <span className="text-xs font-bold text-gray-500 uppercase tracking-wide">Período:</span>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="date"
            value={filters.dateFrom}
            onChange={e => setFilter('dateFrom')(e.target.value)}
            className="px-3 py-2 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-black transition"
          />
          <span className="text-gray-400 text-xs">—</span>
          <input
            type="date"
            value={filters.dateTo}
            onChange={e => setFilter('dateTo')(e.target.value)}
            className="px-3 py-2 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-black transition"
          />
        </div>

        {/* Quick ranges */}
        <div className="flex gap-1.5">
          {[
            { label: 'Este mes',    from: format(startOfMonth(new Date()), 'yyyy-MM-dd'),          to: format(endOfMonth(new Date()), 'yyyy-MM-dd') },
            { label: 'Últ. 3 meses',from: format(startOfMonth(subMonths(new Date(), 2)), 'yyyy-MM-dd'), to: format(endOfMonth(new Date()), 'yyyy-MM-dd') },
            { label: 'Últ. 6 meses',from: format(startOfMonth(subMonths(new Date(), 5)), 'yyyy-MM-dd'), to: format(endOfMonth(new Date()), 'yyyy-MM-dd') },
            { label: 'Este año',    from: `${new Date().getFullYear()}-01-01`,                    to: `${new Date().getFullYear()}-12-31` },
          ].map(({ label, from, to }) => (
            <button
              key={label}
              onClick={() => setFilters(f => ({ ...f, dateFrom: from, dateTo: to }))}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                filters.dateFrom === from && filters.dateTo === to
                  ? 'bg-black text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Employee filter (admin) */}
        {isAdmin() && (filters.type === 'sales' || filters.type === 'commissions') && (
          <select
            value={filters.employee}
            onChange={e => setFilter('employee')(e.target.value)}
            className="ml-auto px-3 py-2 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-black bg-white"
          >
            <option value="all">Todos los empleados</option>
            {employees.map(e => <option key={e.id} value={e.id}>{e.full_name}</option>)}
          </select>
        )}

        {loading && (
          <div className="flex items-center gap-1.5 text-xs text-gray-400 ml-auto">
            <RefreshCw size={12} className="animate-spin" /> Cargando...
          </div>
        )}
      </div>

      {/* ── Summary Stats ── */}
      {filters.type === 'sales' && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Ingresos Totales"  value={fmt(summaryStats.totalRevenue)}         icon={DollarSign}  dark sub="Ventas completadas" />
          <StatCard label="Total Ventas"      value={summaryStats.totalSales.toString()}     icon={ShoppingCart} sub={`${summaryStats.completedSales} completadas`} />
          <StatCard label="Tasa de Cierre"    value={`${summaryStats.conversionRate}%`}      icon={TrendingUp}   sub="Completadas vs total" />
          <StatCard label="Ticket Promedio"   value={fmt(summaryStats.completedSales > 0 ? summaryStats.totalRevenue / summaryStats.completedSales : 0)} icon={Star} sub="Por venta" />
        </div>
      )}
      {filters.type === 'expenses' && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Total Aprobado"   value={fmt(summaryStats.totalExpenses)}               icon={Receipt}   dark />
          <StatCard label="Registros"        value={expensesData.length.toString()}                 icon={FileText}  sub="Total gastos" />
          <StatCard label="Aprobados"        value={expensesData.filter(e => e.status === 'approved').length.toString()} icon={CheckCircle} />
          <StatCard label="Pendientes"       value={expensesData.filter(e => e.status === 'pending').length.toString()}  icon={Clock} />
        </div>
      )}
      {filters.type === 'commissions' && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Total Comisiones" value={fmt(summaryStats.totalCommissions)}             icon={Award}    dark />
          <StatCard label="Registros"        value={commissionsData.length.toString()}               icon={FileText} />
          <StatCard label="Pagadas"          value={commissionsData.filter(c => c.status === 'paid').length.toString()}     icon={CheckCircle} />
          <StatCard label="Pendientes"       value={commissionsData.filter(c => c.status === 'pending').length.toString()}  icon={Clock} />
        </div>
      )}
      {filters.type === 'employees' && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Total Empleados"  value={employeesData.length.toString()}                                       icon={Users}     dark />
          <StatCard label="Activos"          value={employeesData.filter(e => e.status === 'active').length.toString()}    icon={CheckCircle} />
          <StatCard label="Pendientes"       value={employeesData.filter(e => e.status === 'pending').length.toString()}   icon={Clock} />
          <StatCard label="Ingresos Equipo"  value={fmt(employeesData.reduce((a,e) => a + (e.total_revenue || 0), 0))}    icon={DollarSign} />
        </div>
      )}
      {filters.type === 'clients' && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Total Clientes"   value={clientsData.length.toString()}                                         icon={Building2} dark />
          <StatCard label="Activos"          value={clientsData.filter(c => c.status === 'active').length.toString()}      icon={CheckCircle} />
          <StatCard label="Prospectos"       value={clientsData.filter(c => c.status === 'prospect').length.toString()}    icon={Star} />
          <StatCard label="Inactivos"        value={clientsData.filter(c => c.status === 'inactive').length.toString()}    icon={XCircle} />
        </div>
      )}

      {/* ── Charts ── */}
      {filters.type === 'sales' && monthlyChart.length > 0 && (
        <div className="grid grid-cols-3 gap-4">
          <div className="col-span-2 bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="font-bold text-black text-sm">Evolución Mensual</h3>
                <p className="text-xs text-gray-400 mt-0.5">Ventas e ingresos por mes</p>
              </div>
              <BarChart2 size={16} className="text-gray-300" />
            </div>
            <ResponsiveContainer width="100%" height={180}>
              <AreaChart data={monthlyChart} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="ingGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#000" stopOpacity={0.12} />
                    <stop offset="95%" stopColor="#000" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                <XAxis dataKey="mes" tick={{ fontSize: 10, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#9ca3af' }} axisLine={false} tickLine={false}
                  tickFormatter={v => `$${(v/1000).toFixed(0)}k`} />
                <Tooltip content={<ChartTip />} />
                <Area type="monotone" dataKey="ingresos" name="Ingresos" stroke="#000" fill="url(#ingGrad)" strokeWidth={2} dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="font-bold text-black text-sm">Por Estado</h3>
                <p className="text-xs text-gray-400 mt-0.5">Distribución de ventas</p>
              </div>
              <PieIcon size={16} className="text-gray-300" />
            </div>
            <ResponsiveContainer width="100%" height={140}>
              <PieChart>
                <Pie data={statusChart} cx="50%" cy="50%" innerRadius={40} outerRadius={65}
                  dataKey="value" paddingAngle={3}>
                  {statusChart.map((entry, i) => (
                    <Cell key={i} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip content={<ChartTip />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-1.5 mt-2">
              {statusChart.map(({ name, value, fill }) => (
                <div key={name} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full" style={{ background: fill }} />
                    <span className="text-xs text-gray-500">{name}</span>
                  </div>
                  <span className="text-xs font-bold text-black">{value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {filters.type === 'expenses' && categoryChart.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="font-bold text-black text-sm">Gastos por Categoría</h3>
              <p className="text-xs text-gray-400 mt-0.5">Top categorías aprobadas</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={categoryChart} margin={{ top: 0, right: 4, left: -16, bottom: 0 }} barSize={36}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: '#9ca3af' }} axisLine={false} tickLine={false}
                tickFormatter={v => `$${(v/1000).toFixed(0)}k`} />
              <Tooltip content={<ChartTip />} />
              <Bar dataKey="value" name="Monto" radius={[6,6,0,0]}>
                {categoryChart.map((_, i) => (
                  <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* ── Data Table Preview ── */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-50 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-black text-sm">
              Vista previa — {REPORT_TYPES.find(r => r.key === filters.type)?.label}
            </h3>
            <p className="text-xs text-gray-400 mt-0.5">
              {currentRows.length} registros · {periodLabel}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={exportXLSX} disabled={generating !== null}
              className="flex items-center gap-1.5 px-3 py-2 bg-green-50 border border-green-100 text-green-700 rounded-xl text-xs font-medium hover:bg-green-100 transition disabled:opacity-50">
              <FileSpreadsheet size={13} />
              .xlsx
            </button>
            <button onClick={exportPDF} disabled={generating !== null}
              className="flex items-center gap-1.5 px-3 py-2 bg-red-50 border border-red-100 text-red-600 rounded-xl text-xs font-medium hover:bg-red-100 transition disabled:opacity-50">
              <FileText size={13} />
              .pdf
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          {filters.type === 'sales' && (
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-50">
                  {['Fecha','Descripción','Cliente','Vendedor','Total','Estado'].map(h => (
                    <th key={h} className="px-5 py-3 text-left text-xs font-bold text-gray-400 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {salesData.slice(0, 8).map(r => (
                  <tr key={r.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-5 py-3 text-xs text-gray-500">{r.sale_date}</td>
                    <td className="px-5 py-3 text-xs font-medium text-black max-w-[180px] truncate">{r.description}</td>
                    <td className="px-5 py-3 text-xs text-gray-500">{r.client}</td>
                    <td className="px-5 py-3 text-xs text-gray-500">{r.employee}</td>
                    <td className="px-5 py-3 text-xs font-bold text-black">{fmt(r.final_amount)}</td>
                    <td className="px-5 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        r.status === 'completed' ? 'bg-green-50 text-green-700' :
                        r.status === 'pending'   ? 'bg-amber-50 text-amber-700' :
                                                   'bg-gray-100 text-gray-500'
                      }`}>{r.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {filters.type === 'expenses' && (
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-50">
                  {['Fecha','Categoría','Descripción','Empleado','Monto','Estado'].map(h => (
                    <th key={h} className="px-5 py-3 text-left text-xs font-bold text-gray-400 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {expensesData.slice(0, 8).map(r => (
                  <tr key={r.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-5 py-3 text-xs text-gray-500">{r.expense_date}</td>
                    <td className="px-5 py-3"><span className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded-lg text-[10px] font-medium">{r.category}</span></td>
                    <td className="px-5 py-3 text-xs text-black max-w-[180px] truncate">{r.description}</td>
                    <td className="px-5 py-3 text-xs text-gray-500">{r.employee}</td>
                    <td className="px-5 py-3 text-xs font-bold text-black">{fmt(r.amount)}</td>
                    <td className="px-5 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        r.status === 'approved' ? 'bg-green-50 text-green-700' :
                        r.status === 'pending'  ? 'bg-amber-50 text-amber-700' :
                                                  'bg-red-50 text-red-600'
                      }`}>{r.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {filters.type === 'commissions' && (
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-50">
                  {['Fecha','Empleado','Venta','Monto Venta','Tasa','Comisión','Estado'].map(h => (
                    <th key={h} className="px-5 py-3 text-left text-xs font-bold text-gray-400 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {commissionsData.slice(0, 8).map(r => (
                  <tr key={r.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-5 py-3 text-xs text-gray-500">{r.created_at}</td>
                    <td className="px-5 py-3 text-xs font-medium text-black">{r.employee}</td>
                    <td className="px-5 py-3 text-xs text-gray-500 max-w-[160px] truncate">{r.sale_description}</td>
                    <td className="px-5 py-3 text-xs text-gray-500">{fmt(r.sale_amount)}</td>
                    <td className="px-5 py-3 text-xs font-medium text-black">{r.rate}%</td>
                    <td className="px-5 py-3 text-xs font-bold text-black">{fmt(r.commission_amount)}</td>
                    <td className="px-5 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        r.status === 'paid'     ? 'bg-green-50 text-green-700' :
                        r.status === 'approved' ? 'bg-blue-50 text-blue-700'  :
                                                  'bg-amber-50 text-amber-700'
                      }`}>{r.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {filters.type === 'employees' && (
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-50">
                  {['Empleado','Departamento','Rol','Estado','Com%','Ventas','Ingresos','Comisiones'].map(h => (
                    <th key={h} className="px-5 py-3 text-left text-xs font-bold text-gray-400 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {employeesData.slice(0, 8).map(r => (
                  <tr key={r.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-5 py-3">
                      <p className="text-xs font-semibold text-black">{r.full_name}</p>
                      <p className="text-[10px] text-gray-400">{r.email}</p>
                    </td>
                    <td className="px-5 py-3 text-xs text-gray-500">{r.department}</td>
                    <td className="px-5 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        r.role === 'admin' ? 'bg-black text-white' :
                        r.role === 'manager' ? 'bg-gray-700 text-white' : 'bg-gray-100 text-gray-600'
                      }`}>{r.role}</span>
                    </td>
                    <td className="px-5 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        r.status === 'active' ? 'bg-green-50 text-green-700' :
                        r.status === 'pending' ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-600'
                      }`}>{r.status}</span>
                    </td>
                    <td className="px-5 py-3 text-xs font-medium text-black">{r.commission_rate}%</td>
                    <td className="px-5 py-3 text-xs text-gray-600">{r.total_sales}</td>
                    <td className="px-5 py-3 text-xs font-bold text-black">{fmt(r.total_revenue)}</td>
                    <td className="px-5 py-3 text-xs text-gray-600">{fmt(r.total_commissions)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {filters.type === 'clients' && (
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-50">
                  {['Empresa','Contacto','Ciudad','Industria','Estado','Asignado a','Registro'].map(h => (
                    <th key={h} className="px-5 py-3 text-left text-xs font-bold text-gray-400 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {clientsData.slice(0, 8).map(r => (
                  <tr key={r.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-5 py-3 text-xs font-semibold text-black">{r.company_name}</td>
                    <td className="px-5 py-3 text-xs text-gray-500">{r.contact_name}</td>
                    <td className="px-5 py-3 text-xs text-gray-500">{r.city}</td>
                    <td className="px-5 py-3"><span className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded-lg text-[10px] font-medium">{r.industry}</span></td>
                    <td className="px-5 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        r.status === 'active'   ? 'bg-green-50 text-green-700' :
                        r.status === 'prospect' ? 'bg-blue-50 text-blue-700'  :
                                                  'bg-gray-100 text-gray-500'
                      }`}>{r.status}</span>
                    </td>
                    <td className="px-5 py-3 text-xs text-gray-500">{r.assigned_to}</td>
                    <td className="px-5 py-3 text-xs text-gray-400">
                      {new Date(r.created_at).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: '2-digit' })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-gray-50/50 border-t border-gray-50 flex items-center justify-between">
          <p className="text-xs text-gray-400">
            Mostrando {Math.min(8, currentRows.length)} de {currentRows.length} registros en la vista previa
          </p>
          <p className="text-xs text-gray-400">
            El archivo exportado incluye <strong className="text-black">todos los registros</strong>
          </p>
        </div>
      </div>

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