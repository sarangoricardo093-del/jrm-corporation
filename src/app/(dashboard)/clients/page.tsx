'use client'
import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/hooks/useAuth'
import {
  Search, Plus, Filter, MoreHorizontal, Building2,
  Phone, Mail, MapPin, TrendingUp, Users, Star,
  ChevronDown, X, CheckCircle, Clock, XCircle,
  ArrowUpRight, Edit2, Trash2, Eye, RefreshCw
} from 'lucide-react'
import toast from 'react-hot-toast'

// ─── Types ────────────────────────────────────────────────────
type ClientStatus = 'active' | 'inactive' | 'prospect'

interface Client {
  id: string
  company_name: string
  contact_name: string
  email: string
  phone: string
  city: string
  country: string
  industry: string
  status: ClientStatus
  notes: string
  assigned_to: string
  created_at: string
  users?: { full_name: string }
}

// ─── Constants ───────────────────────────────────────────────
const INDUSTRIES = [
  'Tecnología', 'Manufactura', 'Comercio', 'Salud',
  'Educación', 'Finanzas', 'Logística', 'Consultoría',
  'Construcción', 'Otro'
]

const STATUS_CONFIG: Record<ClientStatus, {
  label: string; bg: string; text: string; dot: string; Icon: any
}> = {
  active:   { label: 'Activo',     bg: 'bg-green-50',  text: 'text-green-700', dot: 'bg-green-500',  Icon: CheckCircle },
  prospect: { label: 'Prospecto',  bg: 'bg-blue-50',   text: 'text-blue-700',  dot: 'bg-blue-400',   Icon: Clock },
  inactive: { label: 'Inactivo',   bg: 'bg-gray-100',  text: 'text-gray-500',  dot: 'bg-gray-400',   Icon: XCircle },
}

const EMPTY_FORM = {
  company_name: '', contact_name: '', email: '', phone: '',
  city: '', country: 'Mexico', industry: '', status: 'prospect' as ClientStatus, notes: ''
}

// ─── Sub-components ───────────────────────────────────────────

function StatusBadge({ status }: { status: ClientStatus }) {
  const cfg = STATUS_CONFIG[status]
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${cfg.bg} ${cfg.text}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  )
}

function Avatar({ name, size = 'md' }: { name: string; size?: 'sm' | 'md' | 'lg' }) {
  const initials = name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)
  const sizes = { sm: 'w-8 h-8 text-xs', md: 'w-10 h-10 text-sm', lg: 'w-12 h-12 text-base' }
  const colors = ['bg-black', 'bg-gray-700', 'bg-gray-500', 'bg-gray-800']
  const color  = colors[name.charCodeAt(0) % colors.length]
  return (
    <div className={`${sizes[size]} ${color} rounded-xl flex items-center justify-center text-white font-bold flex-shrink-0`}>
      {initials}
    </div>
  )
}

// ─── Modal Component ──────────────────────────────────────────
function ClientModal({
  open, onClose, onSave, initial, title
}: {
  open: boolean
  onClose: () => void
  onSave: (data: typeof EMPTY_FORM) => Promise<void>
  initial?: Partial<typeof EMPTY_FORM>
  title: string
}) {
  const [form, setForm] = useState({ ...EMPTY_FORM, ...initial })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setForm({ ...EMPTY_FORM, ...initial })
  }, [initial, open])

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.company_name.trim()) return toast.error('El nombre de la empresa es requerido')
    setSaving(true)
    await onSave(form)
    setSaving(false)
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />

      {/* Modal */}
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto animate-modal">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between rounded-t-2xl z-10">
          <h2 className="font-bold text-black text-lg">{title}</h2>
          <button onClick={onClose} className="w-8 h-8 rounded-xl bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition">
            <X size={15} className="text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Row 1 */}
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">
                Empresa <span className="text-red-400">*</span>
              </label>
              <input
                value={form.company_name}
                onChange={set('company_name')}
                placeholder="Nombre de la empresa"
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent transition"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Contacto</label>
              <input
                value={form.contact_name}
                onChange={set('contact_name')}
                placeholder="Nombre del contacto"
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent transition"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Industria</label>
              <select
                value={form.industry}
                onChange={set('industry')}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black transition bg-white"
              >
                <option value="">Seleccionar...</option>
                {INDUSTRIES.map(i => <option key={i} value={i}>{i}</option>)}
              </select>
            </div>
          </div>

          {/* Row 2 */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Correo</label>
              <input
                type="email"
                value={form.email}
                onChange={set('email')}
                placeholder="empresa@correo.com"
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black transition"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Teléfono</label>
              <input
                value={form.phone}
                onChange={set('phone')}
                placeholder="+52 55 0000 0000"
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black transition"
              />
            </div>
          </div>

          {/* Row 3 */}
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Ciudad</label>
              <input
                value={form.city}
                onChange={set('city')}
                placeholder="Ciudad"
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black transition"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">País</label>
              <input
                value={form.country}
                onChange={set('country')}
                placeholder="México"
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black transition"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Estado</label>
              <select
                value={form.status}
                onChange={set('status')}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black transition bg-white"
              >
                <option value="prospect">Prospecto</option>
                <option value="active">Activo</option>
                <option value="inactive">Inactivo</option>
              </select>
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Notas</label>
            <textarea
              value={form.notes}
              onChange={set('notes')}
              placeholder="Información adicional..."
              rows={3}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black transition resize-none"
            />
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 border border-gray-200 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50 transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 py-2.5 bg-black text-white rounded-xl text-sm font-medium hover:bg-gray-800 disabled:opacity-50 transition flex items-center justify-center gap-2"
            >
              {saving ? (
                <><RefreshCw size={14} className="animate-spin" /> Guardando...</>
              ) : (
                <><CheckCircle size={14} /> Guardar Cliente</>
              )}
            </button>
          </div>
        </form>
      </div>

      <style>{`
        .animate-modal {
          animation: modalIn 0.2s ease both;
        }
        @keyframes modalIn {
          from { opacity: 0; transform: scale(0.96) translateY(8px); }
          to   { opacity: 1; transform: scale(1) translateY(0); }
        }
      `}</style>
    </div>
  )
}

// ─── Detail Drawer ────────────────────────────────────────────
function ClientDrawer({
  client, onClose, onEdit, onDelete, isAdmin
}: {
  client: Client | null
  onClose: () => void
  onEdit: () => void
  onDelete: () => void
  isAdmin: boolean
}) {
  if (!client) return null
  const cfg = STATUS_CONFIG[client.status]

  return (
    <div className="fixed inset-0 z-40 flex">
      <div className="flex-1 bg-black/20 backdrop-blur-sm" onClick={onClose} />
      <div className="w-96 bg-white shadow-2xl flex flex-col animate-drawer overflow-y-auto">
        {/* Header */}
        <div className="p-6 border-b border-gray-100">
          <div className="flex items-start justify-between mb-4">
            <button onClick={onClose} className="w-8 h-8 rounded-xl bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition">
              <X size={15} className="text-gray-500" />
            </button>
            <div className="flex gap-2">
              <button onClick={onEdit} className="flex items-center gap-1.5 px-3 py-1.5 border border-gray-200 rounded-xl text-xs font-medium text-gray-600 hover:bg-gray-50 transition">
                <Edit2 size={12} /> Editar
              </button>
              {isAdmin && (
                <button onClick={onDelete} className="flex items-center gap-1.5 px-3 py-1.5 bg-red-50 border border-red-100 rounded-xl text-xs font-medium text-red-600 hover:bg-red-100 transition">
                  <Trash2 size={12} /> Eliminar
                </button>
              )}
            </div>
          </div>
          <div className="flex items-center gap-4">
            <Avatar name={client.company_name} size="lg" />
            <div>
              <h2 className="font-bold text-black text-xl leading-tight">{client.company_name}</h2>
              {client.contact_name && <p className="text-sm text-gray-400 mt-0.5">{client.contact_name}</p>}
              <div className="mt-2"><StatusBadge status={client.status} /></div>
            </div>
          </div>
        </div>

        {/* Details */}
        <div className="p-6 space-y-5 flex-1">
          {/* Contact Info */}
          <div>
            <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Contacto</h4>
            <div className="space-y-2.5">
              {client.email && (
                <a href={`mailto:${client.email}`} className="flex items-center gap-3 group">
                  <div className="w-8 h-8 bg-gray-50 rounded-xl flex items-center justify-center group-hover:bg-black transition-all">
                    <Mail size={14} className="text-gray-500 group-hover:text-white transition-colors" />
                  </div>
                  <span className="text-sm text-gray-600 group-hover:text-black transition">{client.email}</span>
                </a>
              )}
              {client.phone && (
                <a href={`tel:${client.phone}`} className="flex items-center gap-3 group">
                  <div className="w-8 h-8 bg-gray-50 rounded-xl flex items-center justify-center group-hover:bg-black transition-all">
                    <Phone size={14} className="text-gray-500 group-hover:text-white transition-colors" />
                  </div>
                  <span className="text-sm text-gray-600 group-hover:text-black transition">{client.phone}</span>
                </a>
              )}
              {(client.city || client.country) && (
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-gray-50 rounded-xl flex items-center justify-center">
                    <MapPin size={14} className="text-gray-500" />
                  </div>
                  <span className="text-sm text-gray-600">{[client.city, client.country].filter(Boolean).join(', ')}</span>
                </div>
              )}
            </div>
          </div>

          {/* Metadata */}
          <div>
            <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Información</h4>
            <div className="space-y-2">
              {[
                { label: 'Industria',   value: client.industry },
                { label: 'Asignado a',  value: client.users?.full_name },
                { label: 'Registrado',  value: new Date(client.created_at).toLocaleDateString('es-MX', { year: 'numeric', month: 'long', day: 'numeric' }) },
              ].map(({ label, value }) => value && (
                <div key={label} className="flex items-center justify-between py-2 border-b border-gray-50">
                  <span className="text-xs text-gray-400 font-medium">{label}</span>
                  <span className="text-xs text-black font-semibold">{value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Notes */}
          {client.notes && (
            <div>
              <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Notas</h4>
              <p className="text-sm text-gray-600 bg-gray-50 rounded-xl p-4 leading-relaxed">{client.notes}</p>
            </div>
          )}
        </div>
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
export default function ClientsPage() {
  const { user, isAdmin } = useAuth()
  const supabase = createClient()

  const [clients, setClients]           = useState<Client[]>([])
  const [loading, setLoading]           = useState(true)
  const [search, setSearch]             = useState('')
  const [filterStatus, setFilterStatus] = useState<ClientStatus | 'all'>('all')
  const [filterIndustry, setFilterIndustry] = useState('all')
  const [viewMode, setViewMode]         = useState<'table' | 'grid'>('table')
  const [showFilters, setShowFilters]   = useState(false)
  const [selectedClient, setSelectedClient] = useState<Client | null>(null)
  const [showModal, setShowModal]       = useState(false)
  const [editingClient, setEditingClient]   = useState<Client | null>(null)
  const [menuOpen, setMenuOpen]         = useState<string | null>(null)

  // Stats
  const [stats, setStats] = useState({ total: 0, active: 0, prospects: 0, inactive: 0 })

  useEffect(() => { loadClients() }, [])

  const loadClients = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('clients')
      .select('*, users:assigned_to(full_name)')
      .order('created_at', { ascending: false })

    if (!error && data) {
      setClients(data as Client[])
      setStats({
        total:     data.length,
        active:    data.filter(c => c.status === 'active').length,
        prospects: data.filter(c => c.status === 'prospect').length,
        inactive:  data.filter(c => c.status === 'inactive').length,
      })
    }
    setLoading(false)
  }

  const handleCreate = async (form: typeof EMPTY_FORM) => {
    const { error } = await supabase.from('clients').insert({
      ...form,
      created_by: user?.id,
      assigned_to: user?.id,
    })
    if (error) { toast.error('Error al crear cliente'); return }
    toast.success('Cliente creado exitosamente')
    setShowModal(false)
    loadClients()
  }

  const handleUpdate = async (form: typeof EMPTY_FORM) => {
    if (!editingClient) return
    const { error } = await supabase.from('clients').update(form).eq('id', editingClient.id)
    if (error) { toast.error('Error al actualizar'); return }
    toast.success('Cliente actualizado')
    setEditingClient(null)
    setShowModal(false)
    setSelectedClient(null)
    loadClients()
  }

  const handleDelete = async (id: string) => {
    if (!confirm('¿Eliminar este cliente? Esta acción no se puede deshacer.')) return
    const { error } = await supabase.from('clients').delete().eq('id', id)
    if (error) { toast.error('Error al eliminar'); return }
    toast.success('Cliente eliminado')
    setSelectedClient(null)
    loadClients()
  }

  const openEdit = (client: Client) => {
    setEditingClient(client)
    setShowModal(true)
    setMenuOpen(null)
  }

  // Filtered clients
  const filtered = clients.filter(c => {
    const q = search.toLowerCase()
    const matchSearch = !q ||
      c.company_name?.toLowerCase().includes(q) ||
      c.contact_name?.toLowerCase().includes(q) ||
      c.email?.toLowerCase().includes(q) ||
      c.city?.toLowerCase().includes(q) ||
      c.industry?.toLowerCase().includes(q)
    const matchStatus   = filterStatus   === 'all' || c.status   === filterStatus
    const matchIndustry = filterIndustry === 'all' || c.industry === filterIndustry
    return matchSearch && matchStatus && matchIndustry
  })

  const industries = [...new Set(clients.map(c => c.industry).filter(Boolean))]

  return (
    <div className="space-y-6">

      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-black tracking-tight">Clientes</h1>
          <p className="text-sm text-gray-400 mt-0.5">{stats.total} clientes registrados</p>
        </div>
        <button
          onClick={() => { setEditingClient(null); setShowModal(true) }}
          className="flex items-center gap-2 bg-black text-white px-5 py-2.5 rounded-xl text-sm font-medium hover:bg-gray-800 transition-all shadow-sm"
        >
          <Plus size={16} />
          Nuevo Cliente
        </button>
      </div>

      {/* ── Stats ── */}
      <div className="grid grid-cols-4 gap-3">
        {[
          { label: 'Total',      value: stats.total,     icon: Users,      active: filterStatus === 'all',      onClick: () => setFilterStatus('all') },
          { label: 'Activos',    value: stats.active,    icon: CheckCircle, active: filterStatus === 'active',   onClick: () => setFilterStatus(filterStatus === 'active' ? 'all' : 'active') },
          { label: 'Prospectos', value: stats.prospects, icon: Star,        active: filterStatus === 'prospect', onClick: () => setFilterStatus(filterStatus === 'prospect' ? 'all' : 'prospect') },
          { label: 'Inactivos',  value: stats.inactive,  icon: XCircle,     active: filterStatus === 'inactive', onClick: () => setFilterStatus(filterStatus === 'inactive' ? 'all' : 'inactive') },
        ].map(({ label, value, icon: Icon, active, onClick }) => (
          <button
            key={label}
            onClick={onClick}
            className={`p-4 rounded-2xl border text-left transition-all duration-200 ${
              active ? 'bg-black border-black text-white shadow-md' : 'bg-white border-gray-100 hover:border-gray-300 hover:shadow-sm'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <Icon size={16} className={active ? 'text-white' : 'text-gray-400'} />
              {active && <span className="text-[10px] bg-white/20 px-2 py-0.5 rounded-full text-white font-medium">Filtrado</span>}
            </div>
            <p className={`text-2xl font-bold ${active ? 'text-white' : 'text-black'}`}>{value}</p>
            <p className={`text-xs mt-0.5 font-medium ${active ? 'text-white/70' : 'text-gray-400'}`}>{label}</p>
          </button>
        ))}
      </div>

      {/* ── Toolbar ── */}
      <div className="bg-white border border-gray-100 rounded-2xl p-4 flex items-center gap-3 flex-wrap shadow-sm">
        {/* Search */}
        <div className="flex-1 min-w-48 flex items-center gap-2 bg-gray-50 border border-gray-100 rounded-xl px-4 py-2.5">
          <Search size={14} className="text-gray-400 flex-shrink-0" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Buscar empresa, contacto, ciudad..."
            className="bg-transparent text-sm text-gray-700 placeholder-gray-400 outline-none flex-1 min-w-0"
          />
          {search && (
            <button onClick={() => setSearch('')} className="hover:text-black transition">
              <X size={12} className="text-gray-400" />
            </button>
          )}
        </div>

        {/* Filter toggle */}
        <button
          onClick={() => setShowFilters(f => !f)}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium border transition ${
            showFilters || filterStatus !== 'all' || filterIndustry !== 'all'
              ? 'bg-black text-white border-black'
              : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
          }`}
        >
          <Filter size={14} />
          Filtros
          {(filterStatus !== 'all' || filterIndustry !== 'all') && (
            <span className="w-4 h-4 bg-white/30 rounded-full text-[10px] flex items-center justify-center font-bold">
              {[filterStatus !== 'all', filterIndustry !== 'all'].filter(Boolean).length}
            </span>
          )}
        </button>

        {/* View mode */}
        <div className="flex items-center bg-gray-50 border border-gray-100 rounded-xl p-1 gap-0.5">
          {(['table', 'grid'] as const).map(mode => (
            <button
              key={mode}
              onClick={() => setViewMode(mode)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                viewMode === mode ? 'bg-black text-white shadow-sm' : 'text-gray-500 hover:text-black'
              }`}
            >
              {mode === 'table' ? '☰ Lista' : '⊞ Tarjetas'}
            </button>
          ))}
        </div>

        {/* Count */}
        <span className="text-xs text-gray-400 font-medium ml-auto">
          {filtered.length} de {clients.length}
        </span>
      </div>

      {/* ── Filter Panel ── */}
      {showFilters && (
        <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm flex items-center gap-6 flex-wrap animate-in">
          <div className="flex items-center gap-3">
            <span className="text-xs font-bold text-gray-500 uppercase tracking-wide">Estado:</span>
            <div className="flex gap-1.5">
              {(['all', 'active', 'prospect', 'inactive'] as const).map(s => (
                <button
                  key={s}
                  onClick={() => setFilterStatus(s)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                    filterStatus === s ? 'bg-black text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {s === 'all' ? 'Todos' : STATUS_CONFIG[s].label}
                </button>
              ))}
            </div>
          </div>
          {industries.length > 0 && (
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold text-gray-500 uppercase tracking-wide">Industria:</span>
              <select
                value={filterIndustry}
                onChange={e => setFilterIndustry(e.target.value)}
                className="px-3 py-1.5 border border-gray-200 rounded-lg text-xs text-gray-700 focus:outline-none focus:ring-2 focus:ring-black bg-white"
              >
                <option value="all">Todas</option>
                {industries.map(i => <option key={i} value={i}>{i}</option>)}
              </select>
            </div>
          )}
          <button
            onClick={() => { setFilterStatus('all'); setFilterIndustry('all'); setShowFilters(false) }}
            className="text-xs text-gray-400 hover:text-red-500 transition flex items-center gap-1 ml-auto"
          >
            <X size={12} /> Limpiar filtros
          </button>
        </div>
      )}

      {/* ── Content ── */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="flex flex-col items-center gap-3">
            <div className="animate-spin rounded-full h-8 w-8 border-2 border-black border-t-transparent" />
            <p className="text-sm text-gray-400">Cargando clientes...</p>
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-gray-100">
          <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center mb-4">
            <Building2 size={28} className="text-gray-300" />
          </div>
          <p className="font-semibold text-gray-400">
            {search || filterStatus !== 'all' ? 'Sin resultados' : 'No hay clientes aún'}
          </p>
          <p className="text-sm text-gray-300 mt-1">
            {search ? `No se encontró "${search}"` : 'Crea el primer cliente para comenzar'}
          </p>
          {!search && (
            <button
              onClick={() => { setEditingClient(null); setShowModal(true) }}
              className="mt-4 flex items-center gap-2 bg-black text-white px-4 py-2 rounded-xl text-sm font-medium hover:bg-gray-800 transition"
            >
              <Plus size={14} /> Crear primer cliente
            </button>
          )}
        </div>
      ) : viewMode === 'table' ? (

        /* ── TABLE VIEW ── */
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-50">
                {['Empresa', 'Contacto', 'Industria', 'Ubicación', 'Estado', 'Asignado', ''].map(h => (
                  <th key={h} className="px-5 py-3.5 text-left text-xs font-bold text-gray-400 uppercase tracking-wide">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.map(client => (
                <tr
                  key={client.id}
                  className="hover:bg-gray-50/70 transition-colors group cursor-pointer"
                  onClick={() => setSelectedClient(client)}
                >
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <Avatar name={client.company_name} size="sm" />
                      <span className="font-semibold text-sm text-black group-hover:underline decoration-gray-300 underline-offset-2">
                        {client.company_name}
                      </span>
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <span className="text-sm text-gray-600">{client.contact_name || '—'}</span>
                    {client.email && (
                      <p className="text-xs text-gray-400 mt-0.5 truncate max-w-[140px]">{client.email}</p>
                    )}
                  </td>
                  <td className="px-5 py-4">
                    {client.industry ? (
                      <span className="px-2.5 py-1 bg-gray-100 rounded-lg text-xs text-gray-600 font-medium">
                        {client.industry}
                      </span>
                    ) : <span className="text-gray-300 text-sm">—</span>}
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-1.5 text-sm text-gray-500">
                      {(client.city || client.country) ? (
                        <><MapPin size={12} className="text-gray-400" />
                          {[client.city, client.country].filter(Boolean).join(', ')}</>
                      ) : '—'}
                    </div>
                  </td>
                  <td className="px-5 py-4"><StatusBadge status={client.status} /></td>
                  <td className="px-5 py-4">
                    <span className="text-sm text-gray-500">{client.users?.full_name || '—'}</span>
                  </td>
                  <td className="px-5 py-4" onClick={e => e.stopPropagation()}>
                    <div className="relative">
                      <button
                        onClick={() => setMenuOpen(menuOpen === client.id ? null : client.id)}
                        className="w-8 h-8 rounded-xl hover:bg-gray-100 flex items-center justify-center transition opacity-0 group-hover:opacity-100"
                      >
                        <MoreHorizontal size={15} className="text-gray-500" />
                      </button>
                      {menuOpen === client.id && (
                        <div className="absolute right-0 top-9 bg-white border border-gray-100 rounded-xl shadow-lg z-20 py-1 w-36 animate-in">
                          <button
                            onClick={() => { setSelectedClient(client); setMenuOpen(null) }}
                            className="flex items-center gap-2.5 w-full px-4 py-2.5 text-xs text-gray-600 hover:bg-gray-50 transition"
                          >
                            <Eye size={13} /> Ver detalle
                          </button>
                          <button
                            onClick={() => openEdit(client)}
                            className="flex items-center gap-2.5 w-full px-4 py-2.5 text-xs text-gray-600 hover:bg-gray-50 transition"
                          >
                            <Edit2 size={13} /> Editar
                          </button>
                          {isAdmin() && (
                            <button
                              onClick={() => { handleDelete(client.id); setMenuOpen(null) }}
                              className="flex items-center gap-2.5 w-full px-4 py-2.5 text-xs text-red-500 hover:bg-red-50 transition"
                            >
                              <Trash2 size={13} /> Eliminar
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="px-5 py-3 border-t border-gray-50 flex items-center justify-between">
            <span className="text-xs text-gray-400">
              Mostrando {filtered.length} cliente{filtered.length !== 1 ? 's' : ''}
            </span>
            <span className="text-xs text-gray-300">
              Última actualización: {new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>
        </div>

      ) : (

        /* ── GRID VIEW ── */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(client => (
            <div
              key={client.id}
              onClick={() => setSelectedClient(client)}
              className="bg-white border border-gray-100 rounded-2xl p-5 hover:shadow-md hover:border-gray-200 transition-all cursor-pointer group"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <Avatar name={client.company_name} />
                  <div>
                    <h3 className="font-semibold text-black text-sm group-hover:underline decoration-gray-300 underline-offset-2">
                      {client.company_name}
                    </h3>
                    {client.industry && (
                      <span className="text-xs text-gray-400">{client.industry}</span>
                    )}
                  </div>
                </div>
                <StatusBadge status={client.status} />
              </div>
              <div className="space-y-2">
                {client.contact_name && (
                  <div className="flex items-center gap-2 text-xs text-gray-500">
                    <Users size={11} className="text-gray-400" />
                    {client.contact_name}
                  </div>
                )}
                {client.email && (
                  <div className="flex items-center gap-2 text-xs text-gray-500 truncate">
                    <Mail size={11} className="text-gray-400 flex-shrink-0" />
                    <span className="truncate">{client.email}</span>
                  </div>
                )}
                {client.phone && (
                  <div className="flex items-center gap-2 text-xs text-gray-500">
                    <Phone size={11} className="text-gray-400" />
                    {client.phone}
                  </div>
                )}
                {(client.city || client.country) && (
                  <div className="flex items-center gap-2 text-xs text-gray-500">
                    <MapPin size={11} className="text-gray-400" />
                    {[client.city, client.country].filter(Boolean).join(', ')}
                  </div>
                )}
              </div>
              <div className="mt-4 pt-4 border-t border-gray-50 flex items-center justify-between">
                <span className="text-xs text-gray-400">
                  {new Date(client.created_at).toLocaleDateString('es-MX', { month: 'short', day: 'numeric', year: 'numeric' })}
                </span>
                <ArrowUpRight size={14} className="text-gray-300 group-hover:text-black transition-colors" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Modals & Drawers ── */}
      <ClientModal
        open={showModal}
        onClose={() => { setShowModal(false); setEditingClient(null) }}
        onSave={editingClient ? handleUpdate : handleCreate}
        initial={editingClient ? {
          company_name: editingClient.company_name,
          contact_name: editingClient.contact_name,
          email: editingClient.email,
          phone: editingClient.phone,
          city: editingClient.city,
          country: editingClient.country,
          industry: editingClient.industry,
          status: editingClient.status,
          notes: editingClient.notes,
        } : undefined}
        title={editingClient ? 'Editar Cliente' : 'Nuevo Cliente'}
      />

      <ClientDrawer
        client={selectedClient}
        onClose={() => setSelectedClient(null)}
        onEdit={() => { openEdit(selectedClient!); setSelectedClient(null) }}
        onDelete={() => handleDelete(selectedClient!.id)}
        isAdmin={isAdmin()}
      />

      {/* Close menu on outside click */}
      {menuOpen && (
        <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(null)} />
      )}

      <style>{`
        .animate-in {
          animation: fadeIn 0.2s ease both;
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(6px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  )
}