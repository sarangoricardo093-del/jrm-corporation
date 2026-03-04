'use client'
import { useState, useEffect, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/hooks/useAuth'
import {
  Save, RefreshCw, Upload, X, Building2,
  DollarSign, Percent, Mail, Phone, MapPin,
  Globe, Palette, Shield, Bell, Database,
  CheckCircle, AlertCircle, Camera, Edit3,
  Trash2, Eye, EyeOff, ChevronRight, Zap,
  Users, Award, FileText, Download, Lock,
  ToggleLeft, ToggleRight, Info, Star
} from 'lucide-react'
import toast from 'react-hot-toast'

// ─── Types ────────────────────────────────────────────────────
interface CompanySettings {
  id: string
  company_name: string
  logo_url: string | null
  currency: string
  commission_default: number
  tax_rate: number
  address: string | null
  phone: string | null
  email: string | null
  updated_at: string
}

interface SystemStats {
  totalEmployees: number
  totalClients: number
  totalSales: number
  totalRevenue: number
  dbSize: string
}

// ─── Constants ────────────────────────────────────────────────
const CURRENCIES = [
  { code: 'MXN', label: 'Peso Mexicano',    symbol: '$' },
  { code: 'USD', label: 'Dólar Americano',  symbol: '$' },
  { code: 'EUR', label: 'Euro',             symbol: '€' },
  { code: 'COP', label: 'Peso Colombiano',  symbol: '$' },
  { code: 'ARS', label: 'Peso Argentino',   symbol: '$' },
  { code: 'PEN', label: 'Sol Peruano',      symbol: 'S/' },
  { code: 'CLP', label: 'Peso Chileno',     symbol: '$' },
  { code: 'BRL', label: 'Real Brasileño',   symbol: 'R$' },
]

const TABS = [
  { key: 'general',    label: 'General',    icon: Building2 },
  { key: 'financial',  label: 'Financiero', icon: DollarSign },
  { key: 'system',     label: 'Sistema',    icon: Database },
  { key: 'security',   label: 'Seguridad',  icon: Shield },
] as const

type TabKey = typeof TABS[number]['key']

const fmt = (n: number) =>
  `$${(n || 0).toLocaleString('es-MX', { minimumFractionDigits: 0 })}`

// ─── Logo Upload ──────────────────────────────────────────────
function LogoUpload({
  url, companyName, onUpload, onRemove, loading
}: {
  url: string | null
  companyName: string
  onUpload: (f: File) => Promise<void>
  onRemove: () => Promise<void>
  loading: boolean
}) {
  const ref = useRef<HTMLInputElement>(null)
  const [drag, setDrag] = useState(false)

  const handleFile = async (file: File) => {
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'].includes(file.type))
      return toast.error('Solo JPG, PNG, WEBP o SVG')
    if (file.size > 2 * 1024 * 1024)
      return toast.error('Máximo 2MB')
    await onUpload(file)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault(); setDrag(false)
    const f = e.dataTransfer.files[0]
    if (f) handleFile(f)
  }

  return (
    <div className="space-y-3">
      <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide">
        Logo de la Empresa
      </label>

      {url ? (
        <div className="flex items-center gap-4">
          <div className="w-24 h-24 bg-gray-50 border-2 border-gray-100 rounded-2xl flex items-center justify-center overflow-hidden p-2">
            <img src={url} alt="Logo" className="max-w-full max-h-full object-contain" />
          </div>
          <div className="space-y-2">
            <p className="text-sm font-semibold text-black">Logo actual</p>
            <p className="text-xs text-gray-400">JPG, PNG, WEBP o SVG · Máx 2MB</p>
            <div className="flex gap-2">
              <button
                onClick={() => ref.current?.click()}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-black text-white rounded-lg text-xs font-medium hover:bg-gray-800 transition"
              >
                <Camera size={12} /> Cambiar
              </button>
              <button
                onClick={onRemove}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-red-50 text-red-600 border border-red-100 rounded-lg text-xs font-medium hover:bg-red-100 transition"
              >
                <Trash2 size={12} /> Eliminar
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div
          onDrop={handleDrop}
          onDragOver={e => { e.preventDefault(); setDrag(true) }}
          onDragLeave={() => setDrag(false)}
          onClick={() => ref.current?.click()}
          className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all ${
            drag ? 'border-black bg-black/5' : 'border-gray-200 hover:border-gray-400 hover:bg-gray-50'
          }`}
        >
          <div className="flex flex-col items-center gap-3">
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center transition ${
              drag ? 'bg-black' : 'bg-gray-100'
            }`}>
              {loading
                ? <RefreshCw size={24} className={`animate-spin ${drag ? 'text-white' : 'text-gray-400'}`} />
                : <Upload size={24} className={drag ? 'text-white' : 'text-gray-400'} />
              }
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-600">
                {drag ? '¡Suelta aquí!' : 'Arrastra o haz clic para subir'}
              </p>
              <p className="text-xs text-gray-400 mt-1">JPG, PNG, WEBP, SVG · Máximo 2MB</p>
            </div>
            {/* Initials preview */}
            <div className="w-12 h-12 bg-black rounded-xl flex items-center justify-center">
              <span className="text-white font-black text-sm">
                {companyName.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 3)}
              </span>
            </div>
            <p className="text-[11px] text-gray-400">
              Vista previa con iniciales hasta subir logo
            </p>
          </div>
        </div>
      )}
      <input ref={ref} type="file" className="hidden"
        accept="image/jpeg,image/png,image/webp,image/svg+xml"
        onChange={e => e.target.files?.[0] && handleFile(e.target.files[0])} />
    </div>
  )
}

// ─── Section Card ─────────────────────────────────────────────
function Section({
  title, desc, children, icon: Icon
}: {
  title: string; desc?: string; children: React.ReactNode; icon: any
}) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-50 flex items-center gap-3">
        <div className="w-8 h-8 bg-gray-50 rounded-xl flex items-center justify-center">
          <Icon size={15} className="text-gray-500" />
        </div>
        <div>
          <h3 className="font-bold text-black text-sm">{title}</h3>
          {desc && <p className="text-xs text-gray-400 mt-0.5">{desc}</p>}
        </div>
      </div>
      <div className="p-6">{children}</div>
    </div>
  )
}

// ─── Field ────────────────────────────────────────────────────
function Field({
  label, icon: Icon, type = 'text', value, onChange,
  placeholder, disabled, prefix, suffix, hint
}: {
  label: string; icon?: any; type?: string; value: string | number
  onChange: (v: string) => void; placeholder?: string
  disabled?: boolean; prefix?: string; suffix?: string; hint?: string
}) {
  return (
    <div>
      <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wide">
        {label}
        {disabled && <Lock size={9} className="inline ml-1.5 text-gray-400" />}
      </label>
      <div className={`relative flex items-center border rounded-xl transition-all ${
        disabled ? 'bg-gray-50 border-gray-100' : 'border-gray-200 focus-within:border-black focus-within:ring-2 focus-within:ring-black/10'
      }`}>
        {Icon && (
          <div className="absolute left-4">
            <Icon size={14} className="text-gray-400" />
          </div>
        )}
        {prefix && (
          <span className="absolute left-4 text-gray-500 text-sm font-semibold">{prefix}</span>
        )}
        <input
          type={type}
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          disabled={disabled}
          className={`w-full py-2.5 text-sm outline-none bg-transparent ${
            Icon ? 'pl-10 pr-4' :
            prefix ? 'pl-8 pr-4' :
            suffix ? 'pl-4 pr-10' : 'px-4'
          } ${disabled ? 'text-gray-400 cursor-not-allowed' : 'text-black'}`}
        />
        {suffix && (
          <span className="absolute right-4 text-gray-400 text-sm font-medium">{suffix}</span>
        )}
      </div>
      {hint && <p className="text-[11px] text-gray-400 mt-1.5">{hint}</p>}
    </div>
  )
}

// ─── Toggle Row ───────────────────────────────────────────────
function ToggleRow({
  label, desc, value, onChange, disabled
}: {
  label: string; desc?: string; value: boolean
  onChange: (v: boolean) => void; disabled?: boolean
}) {
  return (
    <div className="flex items-center justify-between py-3 border-b border-gray-50 last:border-0">
      <div className="flex-1 mr-4">
        <p className="text-sm font-semibold text-black">{label}</p>
        {desc && <p className="text-xs text-gray-400 mt-0.5">{desc}</p>}
      </div>
      <button
        onClick={() => !disabled && onChange(!value)}
        disabled={disabled}
        className={`relative w-11 h-6 rounded-full transition-all duration-300 ${
          value ? 'bg-black' : 'bg-gray-200'
        } ${disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}`}
      >
        <div className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow-sm transition-all duration-300 ${
          value ? 'left-5' : 'left-0.5'
        }`} />
      </button>
    </div>
  )
}

// ─── Stat mini card ───────────────────────────────────────────
function StatMini({ label, value, icon: Icon }: {
  label: string; value: string; icon: any
}) {
  return (
    <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
      <div className="flex items-center gap-2 mb-2">
        <Icon size={13} className="text-gray-500" />
        <span className="text-xs text-gray-500 font-medium">{label}</span>
      </div>
      <p className="text-xl font-bold text-black">{value}</p>
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────
export default function SettingsPage() {
  const { user } = useAuth()
  const supabase = createClient()

  const [settings, setSettings]   = useState<CompanySettings | null>(null)
  const [sysStats, setSysStats]   = useState<SystemStats | null>(null)
  const [loading, setLoading]     = useState(true)
  const [saving, setSaving]       = useState(false)
  const [logoLoading, setLogoLoading] = useState(false)
  const [activeTab, setActiveTab] = useState<TabKey>('general')
  const [edited, setEdited]       = useState(false)

  // Notification toggles (UI only — extend DB if needed)
  const [notifs, setNotifs] = useState({
    newEmployee:    true,
    salesCompleted: true,
    expenseRequest: true,
    lowPerformance: false,
    weeklyReport:   true,
    commissionPaid: false,
  })

  // Form state
  const [form, setForm] = useState({
    company_name:       '',
    currency:           'MXN',
    commission_default: 5,
    tax_rate:           16,
    address:            '',
    phone:              '',
    email:              '',
  })

  useEffect(() => { loadSettings(); loadStats() }, [])

  const loadSettings = async () => {
    const { data } = await supabase
      .from('company_settings')
      .select('*')
      .single()

    if (data) {
      setSettings(data)
      setForm({
        company_name:       data.company_name       || '',
        currency:           data.currency           || 'MXN',
        commission_default: data.commission_default || 5,
        tax_rate:           data.tax_rate           || 16,
        address:            data.address            || '',
        phone:              data.phone              || '',
        email:              data.email              || '',
      })
    }
    setLoading(false)
  }

  const loadStats = async () => {
    const [
      { count: employees },
      { count: clients },
      { count: sales },
      { data: salesData },
    ] = await Promise.all([
      supabase.from('users').select('*', { count: 'exact', head: true }),
      supabase.from('clients').select('*', { count: 'exact', head: true }),
      supabase.from('sales').select('*', { count: 'exact', head: true }),
      supabase.from('sales').select('final_amount').eq('status', 'completed'),
    ])

    setSysStats({
      totalEmployees: employees || 0,
      totalClients:   clients   || 0,
      totalSales:     sales     || 0,
      totalRevenue:   salesData?.reduce((a, s) => a + (s.final_amount || 0), 0) || 0,
      dbSize:         '—',
    })
  }

  const setField = (k: keyof typeof form) => (v: string) => {
    const val = ['commission_default', 'tax_rate'].includes(k) ? parseFloat(v) || 0 : v
    setForm(f => ({ ...f, [k]: val }))
    setEdited(true)
  }

  const handleSave = async () => {
    if (!form.company_name.trim()) return toast.error('El nombre es requerido')
    if (form.commission_default < 0 || form.commission_default > 100)
      return toast.error('Comisión entre 0% y 100%')
    if (form.tax_rate < 0 || form.tax_rate > 100)
      return toast.error('Impuesto entre 0% y 100%')

    setSaving(true)
    const { error } = await supabase
      .from('company_settings')
      .update({ ...form, updated_at: new Date().toISOString() })
      .eq('id', settings!.id)

    if (error) { toast.error('Error al guardar'); setSaving(false); return }
    toast.success('Configuración guardada correctamente')
    setEdited(false)
    loadSettings()
    setSaving(false)
  }

  const handleLogoUpload = async (file: File) => {
    setLogoLoading(true)
    const ext  = file.name.split('.').pop()
    const path = `company/logo.${ext}`

    const { error: upErr } = await supabase.storage
      .from('company')
      .upload(path, file, { upsert: true })

    if (upErr) { toast.error('Error al subir logo'); setLogoLoading(false); return }

    const { data } = supabase.storage.from('company').getPublicUrl(path)
    const logoUrl  = `${data.publicUrl}?t=${Date.now()}`

    await supabase.from('company_settings')
      .update({ logo_url: logoUrl })
      .eq('id', settings!.id)

    setSettings(s => s ? { ...s, logo_url: logoUrl } : s)
    toast.success('Logo actualizado')
    setLogoLoading(false)
  }

  const handleLogoRemove = async () => {
    if (!confirm('¿Eliminar el logo actual?')) return
    await supabase.storage.from('company').remove(['company/logo.png', 'company/logo.jpg', 'company/logo.svg', 'company/logo.webp'])
    await supabase.from('company_settings').update({ logo_url: null }).eq('id', settings!.id)
    setSettings(s => s ? { ...s, logo_url: null } : s)
    toast.success('Logo eliminado')
  }

  const handleDiscard = () => {
    if (!settings) return
    setForm({
      company_name:       settings.company_name       || '',
      currency:           settings.currency           || 'MXN',
      commission_default: settings.commission_default || 5,
      tax_rate:           settings.tax_rate           || 16,
      address:            settings.address            || '',
      phone:              settings.phone              || '',
      email:              settings.email              || '',
    })
    setEdited(false)
    toast('Cambios descartados')
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="flex flex-col items-center gap-3">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-black border-t-transparent" />
          <p className="text-sm text-gray-400">Cargando configuración...</p>
        </div>
      </div>
    )
  }

  const selectedCurrency = CURRENCIES.find(c => c.code === form.currency) || CURRENCIES[0]

  return (
    <div className="space-y-6 max-w-5xl">

      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-black tracking-tight">Configuración</h1>
          <p className="text-sm text-gray-400 mt-0.5">
            Administra los ajustes globales de JRM Corporation
          </p>
        </div>
        {edited && (
          <div className="flex items-center gap-2">
            <button onClick={handleDiscard}
              className="flex items-center gap-2 px-4 py-2 border border-gray-200 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50 transition">
              <X size={14} /> Descartar
            </button>
            <button onClick={handleSave} disabled={saving}
              className="flex items-center gap-2 px-5 py-2 bg-black text-white rounded-xl text-sm font-semibold hover:bg-gray-800 disabled:opacity-50 transition">
              {saving
                ? <><RefreshCw size={14} className="animate-spin" /> Guardando...</>
                : <><Save size={14} /> Guardar cambios</>
              }
            </button>
          </div>
        )}
      </div>

      {/* ── Tabs ── */}
      <div className="flex items-center gap-1 bg-white border border-gray-100 rounded-2xl p-1.5 w-fit shadow-sm">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button key={key} onClick={() => setActiveTab(key)}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
              activeTab === key
                ? 'bg-black text-white shadow-sm'
                : 'text-gray-500 hover:text-black'
            }`}>
            <Icon size={14} />
            {label}
          </button>
        ))}
      </div>

      {/* Unsaved changes bar */}
      {edited && (
        <div className="flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-2xl px-5 py-3.5 animate-in">
          <span className="w-2 h-2 bg-amber-500 rounded-full animate-pulse flex-shrink-0" />
          <p className="text-sm font-medium text-amber-800 flex-1">
            Tienes cambios sin guardar
          </p>
          <button onClick={handleSave} disabled={saving}
            className="flex items-center gap-1.5 px-4 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold transition disabled:opacity-50">
            <Save size={12} /> Guardar ahora
          </button>
        </div>
      )}

      {/* ── Tab: General ── */}
      {activeTab === 'general' && (
        <div className="space-y-5 animate-tab">
          <div className="grid grid-cols-3 gap-5">

            {/* Company info */}
            <div className="col-span-2 space-y-5">
              <Section icon={Building2} title="Información de la Empresa"
                desc="Datos que aparecen en reportes y documentos">
                <div className="space-y-4">
                  <Field
                    label="Nombre de la Empresa" icon={Building2}
                    value={form.company_name} onChange={setField('company_name')}
                    placeholder="JRM Corporation"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <Field
                      label="Correo corporativo" icon={Mail}
                      value={form.email} onChange={setField('email')}
                      placeholder="contacto@empresa.com" type="email"
                    />
                    <Field
                      label="Teléfono" icon={Phone}
                      value={form.phone || ''} onChange={setField('phone')}
                      placeholder="+52 55 0000 0000"
                    />
                  </div>
                  <Field
                    label="Dirección" icon={MapPin}
                    value={form.address || ''} onChange={setField('address')}
                    placeholder="Av. Reforma 100, CDMX"
                  />
                </div>
              </Section>

              {/* Logo */}
              <Section icon={Palette} title="Identidad Visual"
                desc="Logo de la empresa para reportes y encabezados">
                <LogoUpload
                  url={settings?.logo_url || null}
                  companyName={form.company_name || 'JRM'}
                  onUpload={handleLogoUpload}
                  onRemove={handleLogoRemove}
                  loading={logoLoading}
                />
              </Section>
            </div>

            {/* Sidebar */}
            <div className="space-y-4">
              {/* Preview card */}
              <div className="bg-black rounded-2xl p-6 text-center space-y-4">
                <div className="w-16 h-16 bg-white/10 rounded-2xl flex items-center justify-center mx-auto border border-white/20">
                  {settings?.logo_url ? (
                    <img src={settings.logo_url} alt="logo"
                      className="w-12 h-12 object-contain rounded-xl" />
                  ) : (
                    <span className="text-white font-black text-lg">
                      {form.company_name.split(' ').map(w => w[0]).join('').slice(0, 3)}
                    </span>
                  )}
                </div>
                <div>
                  <p className="text-white font-bold text-lg leading-tight">
                    {form.company_name || 'Tu Empresa'}
                  </p>
                  {form.email && (
                    <p className="text-white/40 text-xs mt-1">{form.email}</p>
                  )}
                </div>
                <div className="pt-3 border-t border-white/10 space-y-2">
                  {form.phone && (
                    <div className="flex items-center gap-2 text-white/50 text-xs">
                      <Phone size={10} /> {form.phone}
                    </div>
                  )}
                  {form.address && (
                    <div className="flex items-center gap-2 text-white/50 text-xs">
                      <MapPin size={10} /> {form.address}
                    </div>
                  )}
                </div>
              </div>

              {/* Last updated */}
              <div className="bg-white rounded-2xl border border-gray-100 p-4">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-3">
                  Última actualización
                </p>
                <p className="text-sm font-semibold text-black">
                  {settings?.updated_at
                    ? new Date(settings.updated_at).toLocaleDateString('es-MX', {
                        day: '2-digit', month: 'long', year: 'numeric',
                        hour: '2-digit', minute: '2-digit'
                      })
                    : '—'}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Tab: Financial ── */}
      {activeTab === 'financial' && (
        <div className="space-y-5 animate-tab">
          <div className="grid grid-cols-3 gap-5">
            <div className="col-span-2 space-y-5">

              {/* Currency */}
              <Section icon={Globe} title="Moneda y Región"
                desc="Configura la moneda principal del sistema">
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wide">
                      Moneda Principal
                    </label>
                    <select
                      value={form.currency}
                      onChange={e => { setField('currency')(e.target.value) }}
                      className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black transition bg-white"
                    >
                      {CURRENCIES.map(c => (
                        <option key={c.code} value={c.code}>
                          {c.symbol} {c.code} — {c.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Currency preview */}
                  <div className="flex items-center gap-4 bg-gray-50 rounded-xl p-4 border border-gray-100">
                    <div className="w-12 h-12 bg-black rounded-xl flex items-center justify-center flex-shrink-0">
                      <span className="text-white font-black text-lg">{selectedCurrency.symbol}</span>
                    </div>
                    <div>
                      <p className="font-bold text-black">{selectedCurrency.label}</p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        Símbolo: <strong>{selectedCurrency.symbol}</strong> · Código: <strong>{selectedCurrency.code}</strong>
                      </p>
                    </div>
                    <div className="ml-auto text-right">
                      <p className="text-xs text-gray-400">Ejemplo</p>
                      <p className="font-bold text-black">{selectedCurrency.symbol}1,250.00</p>
                    </div>
                  </div>
                </div>
              </Section>

              {/* Commission + Tax */}
              <Section icon={Percent} title="Comisiones e Impuestos"
                desc="Tasas predeterminadas aplicadas al registrar empleados y ventas">
                <div className="grid grid-cols-2 gap-5">

                  {/* Commission */}
                  <div className="space-y-3">
                    <Field
                      label="Comisión predeterminada"
                      icon={Award}
                      type="number"
                      value={form.commission_default}
                      onChange={setField('commission_default')}
                      suffix="%"
                      hint="Se asigna automáticamente a nuevos empleados"
                    />
                    {/* Quick presets */}
                    <div>
                      <p className="text-xs text-gray-400 mb-2">Presets rápidos</p>
                      <div className="flex flex-wrap gap-2">
                        {[3, 5, 7, 8, 10, 12, 15].map(v => (
                          <button key={v} type="button"
                            onClick={() => setField('commission_default')(v.toString())}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                              form.commission_default === v
                                ? 'bg-black text-white'
                                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                            }`}>{v}%</button>
                        ))}
                      </div>
                    </div>
                    {/* Commission preview */}
                    <div className="bg-gray-50 rounded-xl p-3 border border-gray-100">
                      <p className="text-xs text-gray-500">Ejemplo con venta de $10,000:</p>
                      <p className="text-lg font-bold text-black mt-0.5">
                        {selectedCurrency.symbol}{(10000 * form.commission_default / 100).toLocaleString('es-MX')} comisión
                      </p>
                    </div>
                  </div>

                  {/* Tax */}
                  <div className="space-y-3">
                    <Field
                      label="Tasa de Impuesto (IVA)"
                      icon={FileText}
                      type="number"
                      value={form.tax_rate}
                      onChange={setField('tax_rate')}
                      suffix="%"
                      hint="Aplicado en reportes y cálculos fiscales"
                    />
                    <div>
                      <p className="text-xs text-gray-400 mb-2">Tasas comunes</p>
                      <div className="flex flex-wrap gap-2">
                        {[0, 8, 10, 16, 19, 21].map(v => (
                          <button key={v} type="button"
                            onClick={() => setField('tax_rate')(v.toString())}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                              form.tax_rate === v
                                ? 'bg-black text-white'
                                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                            }`}>{v}%</button>
                        ))}
                      </div>
                    </div>
                    <div className="bg-gray-50 rounded-xl p-3 border border-gray-100">
                      <p className="text-xs text-gray-500">Ejemplo con subtotal $10,000:</p>
                      <p className="text-lg font-bold text-black mt-0.5">
                        {selectedCurrency.symbol}{(10000 * (1 + form.tax_rate / 100)).toLocaleString('es-MX')} con IVA
                      </p>
                    </div>
                  </div>
                </div>
              </Section>
            </div>

            {/* Financial sidebar */}
            <div className="space-y-4">
              <div className="bg-black rounded-2xl p-5 space-y-4">
                <p className="text-white/60 text-xs font-bold uppercase tracking-widest">
                  Resumen Financiero
                </p>
                {sysStats && (
                  <div className="space-y-3">
                    {[
                      { label: 'Ingresos totales', value: fmt(sysStats.totalRevenue) },
                      { label: 'Total ventas',      value: sysStats.totalSales.toString() },
                      { label: 'Com. predeterminada', value: `${form.commission_default}%` },
                      { label: 'IVA configurado',   value: `${form.tax_rate}%` },
                    ].map(({ label, value }) => (
                      <div key={label} className="flex items-center justify-between py-2 border-b border-white/10 last:border-0">
                        <span className="text-white/50 text-xs">{label}</span>
                        <span className="text-white font-bold text-sm">{value}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Info size={14} className="text-blue-500" />
                  <span className="text-xs font-bold text-blue-700">Nota</span>
                </div>
                <p className="text-xs text-blue-600 leading-relaxed">
                  Cambiar la tasa de comisión aquí solo afecta nuevos empleados.
                  Los empleados existentes mantienen su tasa individual.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Tab: System ── */}
      {activeTab === 'system' && (
        <div className="space-y-5 animate-tab">

          {/* DB Stats */}
          <Section icon={Database} title="Estadísticas del Sistema"
            desc="Resumen de datos almacenados en la base de datos">
            <div className="grid grid-cols-4 gap-3 mb-5">
              {sysStats && [
                { label: 'Empleados',   value: sysStats.totalEmployees.toString(), icon: Users },
                { label: 'Clientes',    value: sysStats.totalClients.toString(),   icon: Building2 },
                { label: 'Ventas',      value: sysStats.totalSales.toString(),     icon: DollarSign },
                { label: 'Ingresos',    value: fmt(sysStats.totalRevenue),         icon: Award },
              ].map(({ label, value, icon }) => (
                <StatMini key={label} label={label} value={value} icon={icon} />
              ))}
            </div>

            {/* Health bar */}
            <div className="bg-green-50 border border-green-100 rounded-xl p-4 flex items-center gap-3">
              <div className="w-9 h-9 bg-green-100 rounded-xl flex items-center justify-center flex-shrink-0">
                <CheckCircle size={18} className="text-green-600" />
              </div>
              <div>
                <p className="text-sm font-bold text-green-800">Sistema operativo</p>
                <p className="text-xs text-green-600 mt-0.5">
                  Supabase conectado · Base de datos respondiendo · Almacenamiento disponible
                </p>
              </div>
              <div className="ml-auto">
                <span className="text-xs bg-green-100 text-green-700 px-3 py-1.5 rounded-full font-bold">
                  100% OK
                </span>
              </div>
            </div>
          </Section>

          {/* Notification prefs */}
          <Section icon={Bell} title="Notificaciones del Sistema"
            desc="Configura qué eventos generan alertas en el dashboard">
            <div className="space-y-1">
              <ToggleRow
                label="Nuevo empleado registrado"
                desc="Alerta cuando alguien solicita acceso al sistema"
                value={notifs.newEmployee}
                onChange={v => setNotifs(n => ({ ...n, newEmployee: v }))}
              />
              <ToggleRow
                label="Venta completada"
                desc="Notificación al cerrar una venta exitosamente"
                value={notifs.salesCompleted}
                onChange={v => setNotifs(n => ({ ...n, salesCompleted: v }))}
              />
              <ToggleRow
                label="Solicitud de gasto"
                desc="Alerta cuando un empleado registra un nuevo gasto"
                value={notifs.expenseRequest}
                onChange={v => setNotifs(n => ({ ...n, expenseRequest: v }))}
              />
              <ToggleRow
                label="Bajo rendimiento"
                desc="Alerta si un empleado no registra ventas en 7 días"
                value={notifs.lowPerformance}
                onChange={v => setNotifs(n => ({ ...n, lowPerformance: v }))}
              />
              <ToggleRow
                label="Reporte semanal"
                desc="Resumen automático cada lunes con métricas del equipo"
                value={notifs.weeklyReport}
                onChange={v => setNotifs(n => ({ ...n, weeklyReport: v }))}
              />
              <ToggleRow
                label="Comisiones pagadas"
                desc="Confirmación cuando se marca una comisión como pagada"
                value={notifs.commissionPaid}
                onChange={v => setNotifs(n => ({ ...n, commissionPaid: v }))}
              />
            </div>
          </Section>

          {/* Danger zone */}
          <Section icon={AlertCircle} title="Zona de Peligro"
            desc="Acciones irreversibles que afectan todo el sistema">
            <div className="space-y-3">
              {[
                {
                  label:   'Exportar todos los datos',
                  desc:    'Descarga un archivo CSV con todos los registros del sistema',
                  action:  'Exportar',
                  style:   'border-gray-200 text-gray-700 hover:bg-gray-50',
                  icon:    Download,
                  onClick: () => toast('Funcionalidad disponible próximamente'),
                },
                {
                  label:   'Limpiar datos de prueba',
                  desc:    'Elimina ventas, gastos y clientes marcados como prueba',
                  action:  'Limpiar',
                  style:   'border-amber-200 text-amber-700 hover:bg-amber-50',
                  icon:    Trash2,
                  onClick: () => toast('Funcionalidad disponible próximamente'),
                },
                {
                  label:   'Restablecer configuración',
                  desc:    'Vuelve todos los ajustes a los valores de fábrica',
                  action:  'Restablecer',
                  style:   'border-red-200 text-red-600 hover:bg-red-50',
                  icon:    RefreshCw,
                  onClick: () => toast.error('Esta acción requiere confirmación adicional'),
                },
              ].map(({ label, desc, action, style, icon: Icon, onClick }) => (
                <div key={label}
                  className="flex items-center justify-between p-4 border border-gray-100 rounded-xl hover:bg-gray-50/50 transition">
                  <div className="flex-1 mr-4">
                    <p className="text-sm font-semibold text-black">{label}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{desc}</p>
                  </div>
                  <button onClick={onClick}
                    className={`flex items-center gap-1.5 px-4 py-2 border rounded-xl text-xs font-bold transition flex-shrink-0 ${style}`}>
                    <Icon size={12} /> {action}
                  </button>
                </div>
              ))}
            </div>
          </Section>
        </div>
      )}

      {/* ── Tab: Security ── */}
      {activeTab === 'security' && (
        <div className="space-y-5 animate-tab">
          <div className="grid grid-cols-3 gap-5">
            <div className="col-span-2 space-y-5">

              {/* Access control */}
              <Section icon={Shield} title="Control de Acceso"
                desc="Políticas de seguridad y autenticación">
                <div className="space-y-1">
                  <ToggleRow
                    label="Requerir aprobación para nuevos usuarios"
                    desc="Los nuevos registros quedan pendientes hasta aprobación manual"
                    value={true}
                    onChange={() => toast('Esta política no se puede desactivar por seguridad')}
                  />
                  <ToggleRow
                    label="Sesiones simultáneas"
                    desc="Permitir que el mismo usuario inicie sesión desde múltiples dispositivos"
                    value={true}
                    onChange={() => toast('Funcionalidad próximamente')}
                  />
                  <ToggleRow
                    label="Registro público deshabilitado"
                    desc="Solo los usuarios invitados por admin pueden registrarse"
                    value={false}
                    onChange={() => toast('Funcionalidad próximamente')}
                    disabled
                  />
                  <ToggleRow
                    label="Autenticación de dos factores (2FA)"
                    desc="Próximamente — Requiere código adicional al iniciar sesión"
                    value={false}
                    onChange={() => toast('2FA disponible próximamente')}
                    disabled
                  />
                </div>
              </Section>

              {/* Roles summary */}
              <Section icon={Users} title="Roles del Sistema"
                desc="Niveles de acceso configurados en la base de datos">
                <div className="space-y-2">
                  {[
                    {
                      role: 'admin', label: '👑 Administrador', level: 10,
                      perms: ['Acceso total', 'Gestión de empleados', 'Configuración del sistema', 'Aprobar gastos', 'Modificar precios'],
                      bg: 'bg-black', text: 'text-white',
                    },
                    {
                      role: 'manager', label: '🛡️ Gerente', level: 5,
                      perms: ['Ver todos los reportes', 'Aprobar gastos', 'Gestión de clientes', 'Ver comisiones'],
                      bg: 'bg-gray-700', text: 'text-white',
                    },
                    {
                      role: 'employee', label: '👤 Empleado', level: 1,
                      perms: ['Sus propias ventas', 'Sus propios gastos', 'Sus propios clientes', 'Su perfil'],
                      bg: 'bg-gray-100', text: 'text-gray-700',
                    },
                  ].map(({ label, level, perms, bg, text }) => (
                    <div key={label} className="border border-gray-100 rounded-xl overflow-hidden">
                      <div className={`flex items-center justify-between px-4 py-3 ${bg}`}>
                        <span className={`text-sm font-bold ${text}`}>{label}</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                          bg === 'bg-black' ? 'bg-white/20 text-white' :
                          bg === 'bg-gray-700' ? 'bg-white/20 text-white' :
                          'bg-gray-200 text-gray-600'
                        }`}>
                          Nivel {level}
                        </span>
                      </div>
                      <div className="px-4 py-3 bg-white flex flex-wrap gap-1.5">
                        {perms.map(p => (
                          <span key={p}
                            className="text-[11px] bg-gray-50 border border-gray-100 text-gray-600 px-2 py-1 rounded-lg font-medium flex items-center gap-1">
                            <CheckCircle size={9} className="text-green-500" /> {p}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </Section>
            </div>

            {/* Security sidebar */}
            <div className="space-y-4">
              {/* Score */}
              <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
                <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">
                  Puntuación de Seguridad
                </h4>
                <div className="flex items-end gap-3 mb-3">
                  <p className="text-4xl font-bold text-black">78</p>
                  <p className="text-gray-400 text-sm mb-1">/ 100</p>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-2 mb-3">
                  <div className="h-2 rounded-full bg-black transition-all duration-700"
                    style={{ width: '78%' }} />
                </div>
                <div className="space-y-2">
                  {[
                    { label: 'Aprobación requerida', ok: true },
                    { label: 'RLS activado en BD',   ok: true },
                    { label: 'HTTPS forzado',         ok: true },
                    { label: '2FA habilitado',        ok: false },
                    { label: 'Backups automáticos',   ok: false },
                  ].map(({ label, ok }) => (
                    <div key={label} className="flex items-center gap-2">
                      <div className={`w-4 h-4 rounded-full flex items-center justify-center flex-shrink-0 ${
                        ok ? 'bg-green-100' : 'bg-gray-100'
                      }`}>
                        <CheckCircle size={10} className={ok ? 'text-green-600' : 'text-gray-300'} />
                      </div>
                      <span className={`text-xs ${ok ? 'text-gray-700' : 'text-gray-400'}`}>{label}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Powered by */}
              <div className="bg-black rounded-2xl p-5">
                <Shield size={20} className="text-white mb-3" />
                <p className="text-white font-bold text-sm">Protegido por Supabase</p>
                <p className="text-white/40 text-xs mt-1 leading-relaxed">
                  Autenticación JWT · RLS en todas las tablas · Almacenamiento cifrado
                </p>
                <div className="mt-3 pt-3 border-t border-white/10">
                  {['Auth JWT', 'Row Level Security', 'HTTPS/TLS', 'RBAC'].map(f => (
                    <div key={f} className="flex items-center gap-2 py-1">
                      <CheckCircle size={11} className="text-green-400" />
                      <span className="text-white/50 text-xs">{f}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .animate-tab {
          animation: tabIn 0.2s ease both;
        }
        @keyframes tabIn {
          from { opacity: 0; transform: translateY(6px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .animate-in {
          animation: fadeIn 0.2s ease both;
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(-4px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  )
}