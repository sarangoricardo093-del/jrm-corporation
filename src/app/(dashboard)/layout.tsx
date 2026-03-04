'use client'
import { useAuth } from '@/hooks/useAuth'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect } from 'react'
import {
  LayoutDashboard, Users, ShoppingCart,
  Receipt, UserCircle, Settings, LogOut, Award, BarChart2
} from 'lucide-react'

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, signOut, isAdmin } = useAuth()
  const pathname = usePathname()
  const router = useRouter()

  useEffect(() => {
    if (!loading && !user) router.push('/login')
  }, [user, loading])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center gap-3">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-black border-t-transparent" />
          <p className="text-xs text-gray-400">Cargando sistema...</p>
        </div>
      </div>
    )
  }

  const navItems = [
    { href: '/dashboard',  label: 'Dashboard',    icon: LayoutDashboard },
    { href: '/clients',    label: 'Clientes',      icon: Users },
    { href: '/sales',      label: 'Ventas',        icon: ShoppingCart },
    { href: '/expenses',   label: 'Gastos',        icon: Receipt },
    { href: '/reports',    label: 'Reportes',      icon: BarChart2 },
    { href: '/profile',    label: 'Mi Perfil',     icon: UserCircle },
    ...(isAdmin() ? [
      { href: '/employees', label: 'Empleados', icon: Award },
      { href: '/settings',  label: 'Ajustes',   icon: Settings },
    ] : []),
  ]

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-gray-100 flex flex-col flex-shrink-0">
        <div className="p-6 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-black rounded-xl flex items-center justify-center">
              <span className="text-white text-xs font-bold">JRM</span>
            </div>
            <div>
              <p className="font-bold text-sm text-black">JRM Corporation</p>
              <p className="text-xs text-gray-400">Sistema de Gestión</p>
            </div>
          </div>
        </div>
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {navItems.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || pathname.startsWith(href + '/')
            return (
              <Link key={href} href={href} className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
                active ? 'bg-black text-white' : 'text-gray-500 hover:bg-gray-50 hover:text-black'
              }`}>
                <Icon size={16} />
                {label}
              </Link>
            )
          })}
        </nav>
        <div className="p-4 border-t border-gray-100">
          <div className="flex items-center gap-3 px-3 py-2 mb-1">
            <div className="w-8 h-8 bg-black rounded-full flex items-center justify-center text-white text-xs font-bold">
              {user?.full_name?.charAt(0)?.toUpperCase() || '?'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-black truncate">{user?.full_name}</p>
              <p className="text-xs text-gray-400 capitalize">{(user?.roles as any)?.name || 'Usuario'}</p>
            </div>
            <div className="w-2 h-2 bg-green-400 rounded-full flex-shrink-0" />
          </div>
          <button onClick={signOut} className="flex items-center gap-3 w-full px-3 py-2 text-sm text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all">
            <LogOut size={15} />
            Cerrar Sesión
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <main className="flex-1 overflow-y-auto p-8">
          {children}
        </main>
      </div>
    </div>
  )
}