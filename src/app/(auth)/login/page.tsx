'use client'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import toast from 'react-hot-toast'
import { Eye, EyeOff, ArrowRight, Loader2, Lock, Mail } from 'lucide-react'

export default function LoginPage() {
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading]   = useState(false)
  const [focused, setFocused]   = useState<string | null>(null)
  const router  = useRouter()
  const supabase = createClient()

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email || !password) return toast.error('Completa todos los campos')
    setLoading(true)

    const { data, error } = await supabase.auth.signInWithPassword({ email, password })

    if (error) {
      if (error.message.includes('Invalid login')) toast.error('Correo o contraseña incorrectos')
      else toast.error('Error al iniciar sesión')
      setLoading(false)
      return
    }

    // Verificar estado del usuario
    const { data: userData } = await supabase
      .from('users')
      .select('status, roles(name)')
      .eq('id', data.user.id)
      .single()

    if (userData?.status === 'pending') {
      await supabase.auth.signOut()
      toast('Tu cuenta está pendiente de aprobación', { icon: '⏳' })
      setLoading(false)
      return
    }
    if (userData?.status === 'suspended') {
      await supabase.auth.signOut()
      toast.error('Tu cuenta ha sido suspendida. Contacta al administrador.')
      setLoading(false)
      return
    }

    toast.success('¡Bienvenido de vuelta!')
    router.push('/dashboard')
    router.refresh()
  }

  return (
    <div className="min-h-screen bg-white flex">

      {/* ── Left Panel — Branding ── */}
      <div className="hidden lg:flex w-1/2 bg-black flex-col justify-between p-12 relative overflow-hidden">
        {/* Grid pattern */}
        <div className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage: `linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)`,
            backgroundSize: '40px 40px'
          }}
        />
        {/* Gradient orb */}
        <div className="absolute -bottom-32 -left-32 w-96 h-96 bg-white opacity-[0.03] rounded-full blur-3xl" />
        <div className="absolute -top-32 -right-32 w-96 h-96 bg-white opacity-[0.03] rounded-full blur-3xl" />

        {/* Logo */}
        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center">
              <span className="text-black text-sm font-black">JRM</span>
            </div>
            <span className="text-white font-bold text-lg">JRM Corporation</span>
          </div>
        </div>

        {/* Center content */}
        <div className="relative z-10 space-y-6">
          <div className="space-y-2">
            <p className="text-white/40 text-sm font-medium uppercase tracking-widest">Sistema Empresarial</p>
            <h2 className="text-4xl font-bold text-white leading-tight">
              Gestiona tu<br />empresa con<br />
              <span className="text-white/40">inteligencia.</span>
            </h2>
          </div>
          <p className="text-white/50 text-sm leading-relaxed max-w-sm">
            Plataforma ERP/CRM diseñada para equipos modernos.
            Ventas, clientes, gastos y comisiones en un solo lugar.
          </p>
          {/* Feature pills */}
          <div className="flex flex-wrap gap-2">
            {['Ventas', 'Clientes', 'Gastos', 'Comisiones', 'Reportes'].map(f => (
              <span key={f}
                className="px-3 py-1.5 bg-white/5 border border-white/10 text-white/50 text-xs rounded-full font-medium">
                {f}
              </span>
            ))}
          </div>
        </div>

        {/* Bottom */}
        <div className="relative z-10">
          <div className="flex items-center gap-3 p-4 bg-white/5 border border-white/10 rounded-2xl">
            <div className="flex -space-x-2">
              {['CM', 'AG', 'LH'].map(i => (
                <div key={i}
                  className="w-8 h-8 bg-white/20 rounded-full border-2 border-black flex items-center justify-center text-white text-[10px] font-bold">
                  {i}
                </div>
              ))}
            </div>
            <div>
              <p className="text-white text-xs font-semibold">+24 empleados activos</p>
              <p className="text-white/40 text-[11px]">usando el sistema hoy</p>
            </div>
          </div>
        </div>
      </div>

      {/* ── Right Panel — Form ── */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md">

          {/* Mobile logo */}
          <div className="flex items-center gap-3 mb-10 lg:hidden">
            <div className="w-9 h-9 bg-black rounded-xl flex items-center justify-center">
              <span className="text-white text-xs font-black">JRM</span>
            </div>
            <span className="font-bold text-black">JRM Corporation</span>
          </div>

          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-black tracking-tight">Iniciar sesión</h1>
            <p className="text-gray-400 mt-2 text-sm">
              Ingresa tus credenciales para acceder al sistema
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleLogin} className="space-y-4">

            {/* Email */}
            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wide">
                Correo electrónico
              </label>
              <div className={`relative flex items-center border rounded-xl transition-all duration-200 ${
                focused === 'email' ? 'border-black ring-2 ring-black/10' : 'border-gray-200'
              }`}>
                <div className="absolute left-4">
                  <Mail size={15} className={focused === 'email' ? 'text-black' : 'text-gray-400'} />
                </div>
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  onFocus={() => setFocused('email')}
                  onBlur={() => setFocused(null)}
                  placeholder="tu@empresa.com"
                  autoComplete="email"
                  className="w-full pl-11 pr-4 py-3 bg-transparent text-sm text-black placeholder-gray-400 outline-none rounded-xl"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">
                  Contraseña
                </label>
                <button type="button"
                  className="text-xs text-gray-400 hover:text-black transition font-medium">
                  ¿Olvidaste tu contraseña?
                </button>
              </div>
              <div className={`relative flex items-center border rounded-xl transition-all duration-200 ${
                focused === 'password' ? 'border-black ring-2 ring-black/10' : 'border-gray-200'
              }`}>
                <div className="absolute left-4">
                  <Lock size={15} className={focused === 'password' ? 'text-black' : 'text-gray-400'} />
                </div>
                <input
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  onFocus={() => setFocused('password')}
                  onBlur={() => setFocused(null)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  className="w-full pl-11 pr-12 py-3 bg-transparent text-sm text-black placeholder-gray-400 outline-none rounded-xl"
                />
                <button type="button" onClick={() => setShowPass(s => !s)}
                  className="absolute right-4 text-gray-400 hover:text-black transition">
                  {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading || !email || !password}
              className="w-full bg-black text-white py-3.5 rounded-xl text-sm font-semibold hover:bg-gray-800 disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2 group mt-2"
            >
              {loading ? (
                <><Loader2 size={16} className="animate-spin" /> Ingresando...</>
              ) : (
                <>
                  Ingresar al sistema
                  <ArrowRight size={16} className="group-hover:translate-x-0.5 transition-transform" />
                </>
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="flex items-center gap-3 my-6">
            <div className="flex-1 h-px bg-gray-100" />
            <span className="text-xs text-gray-400 font-medium">¿Primera vez?</span>
            <div className="flex-1 h-px bg-gray-100" />
          </div>

          {/* Register link */}
          <Link href="/register"
            className="flex items-center justify-center gap-2 w-full py-3.5 border-2 border-gray-100 rounded-xl text-sm font-semibold text-gray-700 hover:border-black hover:text-black transition-all duration-200 group">
            Solicitar acceso al sistema
            <ArrowRight size={15} className="text-gray-400 group-hover:text-black group-hover:translate-x-0.5 transition-all" />
          </Link>

          {/* Footer */}
          <p className="text-center text-xs text-gray-300 mt-8">
            JRM Corporation © {new Date().getFullYear()} · Sistema de Gestión Empresarial
          </p>
        </div>
      </div>
    </div>
  )
}