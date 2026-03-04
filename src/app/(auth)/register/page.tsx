'use client'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'
import toast from 'react-hot-toast'
import {
  Eye, EyeOff, ArrowRight, ArrowLeft,
  Loader2, User, Mail, Lock, Phone,
  Building2, CheckCircle, Clock, Shield
} from 'lucide-react'

// ─── Step indicator ───────────────────────────────────────────
function Steps({ current }: { current: number }) {
  const steps = [
    { n: 1, label: 'Datos personales' },
    { n: 2, label: 'Acceso' },
    { n: 3, label: 'Confirmación' },
  ]
  return (
    <div className="flex items-center gap-0 mb-8">
      {steps.map(({ n, label }, i) => (
        <div key={n} className="flex items-center flex-1 last:flex-none">
          <div className="flex flex-col items-center">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300 ${
              current > n  ? 'bg-black text-white' :
              current === n ? 'bg-black text-white ring-4 ring-black/10' :
                              'bg-gray-100 text-gray-400'
            }`}>
              {current > n ? <CheckCircle size={14} /> : n}
            </div>
            <span className={`text-[10px] font-medium mt-1.5 whitespace-nowrap ${
              current >= n ? 'text-black' : 'text-gray-400'
            }`}>{label}</span>
          </div>
          {i < steps.length - 1 && (
            <div className={`flex-1 h-0.5 mx-2 mb-4 transition-all duration-300 ${
              current > n ? 'bg-black' : 'bg-gray-100'
            }`} />
          )}
        </div>
      ))}
    </div>
  )
}

// ─── Password strength ────────────────────────────────────────
function PasswordStrength({ password }: { password: string }) {
  const checks = [
    { label: 'Mínimo 8 caracteres', ok: password.length >= 8 },
    { label: 'Una letra mayúscula',  ok: /[A-Z]/.test(password) },
    { label: 'Un número',            ok: /\d/.test(password) },
    { label: 'Un caracter especial', ok: /[!@#$%^&*]/.test(password) },
  ]
  const score = checks.filter(c => c.ok).length
  const bars  = [
    { min: 1, color: 'bg-red-400' },
    { min: 2, color: 'bg-amber-400' },
    { min: 3, color: 'bg-blue-400' },
    { min: 4, color: 'bg-green-500' },
  ]
  const label = ['', 'Débil', 'Regular', 'Buena', 'Fuerte'][score]

  if (!password) return null

  return (
    <div className="mt-2 space-y-2">
      <div className="flex items-center gap-1.5">
        {bars.map((b, i) => (
          <div key={i} className={`h-1 flex-1 rounded-full transition-all duration-300 ${
            score > i ? b.color : 'bg-gray-100'
          }`} />
        ))}
        <span className={`text-[11px] font-medium ml-1 w-12 ${
          score >= 4 ? 'text-green-600' :
          score >= 3 ? 'text-blue-500'  :
          score >= 2 ? 'text-amber-500' : 'text-red-400'
        }`}>{label}</span>
      </div>
      <div className="grid grid-cols-2 gap-1">
        {checks.map(({ label, ok }) => (
          <div key={label} className={`flex items-center gap-1.5 text-[11px] ${ok ? 'text-green-600' : 'text-gray-400'}`}>
            <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${ok ? 'bg-green-500' : 'bg-gray-200'}`} />
            {label}
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── Input field ──────────────────────────────────────────────
function Field({
  label, icon: Icon, type = 'text', value, onChange,
  placeholder, autoComplete, required, hint, suffix,
  disabled
}: {
  label: string; icon: any; type?: string; value: string
  onChange: (v: string) => void; placeholder?: string
  autoComplete?: string; required?: boolean; hint?: string
  suffix?: React.ReactNode; disabled?: boolean
}) {
  const [focused, setFocused] = useState(false)
  return (
    <div>
      <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wide">
        {label} {required && <span className="text-red-400">*</span>}
      </label>
      <div className={`relative flex items-center border rounded-xl transition-all duration-200 ${
        focused ? 'border-black ring-2 ring-black/10' : 'border-gray-200'
      } ${disabled ? 'bg-gray-50' : 'bg-white'}`}>
        <div className="absolute left-4">
          <Icon size={15} className={focused ? 'text-black' : 'text-gray-400'} />
        </div>
        <input
          type={type} value={value}
          onChange={e => onChange(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          disabled={disabled}
          className="w-full pl-11 pr-4 py-3 bg-transparent text-sm text-black placeholder-gray-400 outline-none rounded-xl disabled:cursor-not-allowed disabled:text-gray-400"
        />
        {suffix && <div className="absolute right-4">{suffix}</div>}
      </div>
      {hint && <p className="text-[11px] text-gray-400 mt-1.5">{hint}</p>}
    </div>
  )
}

// ─── Main Component ───────────────────────────────────────────
export default function RegisterPage() {
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [done, setDone]       = useState(false)
  const [showPass, setShowPass]     = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)

  const [form, setForm] = useState({
    full_name:   '',
    phone:       '',
    department:  '',
    position:    '',
    email:       '',
    password:    '',
    confirm:     '',
  })

  const set = (k: keyof typeof form) => (v: string) =>
    setForm(f => ({ ...f, [k]: v }))

  const validateStep1 = () => {
    if (!form.full_name.trim()) { toast.error('El nombre es requerido'); return false }
    if (form.full_name.trim().split(' ').length < 2) {
      toast.error('Ingresa nombre y apellido'); return false
    }
    return true
  }

  const validateStep2 = () => {
    if (!form.email.includes('@')) { toast.error('Correo inválido'); return false }
    if (form.password.length < 8)  { toast.error('Mínimo 8 caracteres'); return false }
    if (form.password !== form.confirm) { toast.error('Las contraseñas no coinciden'); return false }
    return true
  }

  const handleNext = () => {
    if (step === 1 && !validateStep1()) return
    if (step === 2 && !validateStep2()) return
    setStep(s => s + 1)
  }

  const handleRegister = async () => {
    setLoading(true)
    const supabase = createClient()

    const { error } = await supabase.auth.signUp({
      email:    form.email,
      password: form.password,
      options: {
        data: { full_name: form.full_name },
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      }
    })

    if (error) {
      if (error.message.includes('already registered'))
        toast.error('Este correo ya está registrado')
      else
        toast.error('Error al crear la cuenta')
      setLoading(false)
      return
    }

    // Update extra fields
    const supabase2 = createClient()
    const { data: { user } } = await supabase2.auth.getUser()
    if (user) {
      await supabase2.from('users').update({
        phone:      form.phone,
        department: form.department,
        position:   form.position,
      }).eq('id', user.id)
    }

    setDone(true)
    setLoading(false)
  }

  // ── Success screen ──
  if (done) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center p-8">
        <div className="w-full max-w-md text-center space-y-6">
          <div className="w-20 h-20 bg-black rounded-3xl flex items-center justify-center mx-auto animate-bounce-once">
            <CheckCircle size={36} className="text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-black">¡Solicitud enviada!</h1>
            <p className="text-gray-500 mt-2 text-sm leading-relaxed">
              Tu cuenta fue creada exitosamente. Un administrador
              revisará tu solicitud y activará tu acceso.
            </p>
          </div>
          {/* Timeline */}
          <div className="bg-gray-50 rounded-2xl p-5 text-left space-y-4">
            {[
              { icon: CheckCircle, color: 'text-green-500 bg-green-50', label: 'Cuenta creada',          sub: 'Tu información fue guardada' },
              { icon: Clock,       color: 'text-amber-500 bg-amber-50', label: 'Pendiente de aprobación', sub: 'El admin revisará tu solicitud' },
              { icon: Shield,      color: 'text-blue-500 bg-blue-50',   label: 'Acceso activado',         sub: 'Recibirás notificación por correo' },
            ].map(({ icon: Icon, color, label, sub }, i) => (
              <div key={i} className="flex items-center gap-3">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${color.split(' ')[1]}`}>
                  <Icon size={16} className={color.split(' ')[0]} />
                </div>
                <div>
                  <p className="text-sm font-semibold text-black">{label}</p>
                  <p className="text-xs text-gray-400 mt-0.5">{sub}</p>
                </div>
              </div>
            ))}
          </div>
          <Link href="/login"
            className="flex items-center justify-center gap-2 w-full py-3.5 bg-black text-white rounded-xl text-sm font-semibold hover:bg-gray-800 transition">
            Volver al inicio de sesión
            <ArrowRight size={15} />
          </Link>
          <p className="text-xs text-gray-400">
            Registrado como <strong>{form.email}</strong>
          </p>
        </div>
        <style>{`
          @keyframes bounce-once {
            0%, 100% { transform: translateY(0); }
            30% { transform: translateY(-12px); }
            60% { transform: translateY(-5px); }
          }
          .animate-bounce-once { animation: bounce-once 0.7s ease; }
        `}</style>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-white flex">

      {/* ── Left Panel ── */}
      <div className="hidden lg:flex w-5/12 bg-black flex-col justify-between p-12 relative overflow-hidden">
        <div className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage: `linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)`,
            backgroundSize: '40px 40px'
          }}
        />
        <div className="relative z-10 flex items-center gap-3">
          <div className="w-9 h-9 bg-white rounded-xl flex items-center justify-center">
            <span className="text-black text-xs font-black">JRM</span>
          </div>
          <span className="text-white font-bold">JRM Corporation</span>
        </div>

        <div className="relative z-10 space-y-6">
          <div>
            <p className="text-white/40 text-xs font-medium uppercase tracking-widest mb-3">Únete al equipo</p>
            <h2 className="text-3xl font-bold text-white leading-snug">
              Solicita acceso<br />al sistema de<br />
              <span className="text-white/40">gestión.</span>
            </h2>
          </div>
          {/* Benefits */}
          <div className="space-y-3">
            {[
              { icon: '📊', text: 'Dashboard con métricas en tiempo real' },
              { icon: '💰', text: 'Registro de ventas y comisiones automáticas' },
              { icon: '👥', text: 'Gestión de clientes centralizada' },
              { icon: '🔒', text: 'Acceso seguro con roles y permisos' },
            ].map(({ icon, text }) => (
              <div key={text} className="flex items-center gap-3">
                <span className="text-lg">{icon}</span>
                <p className="text-white/50 text-sm">{text}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10">
          <p className="text-white/20 text-xs">
            Proceso de aprobación requerido · Acceso controlado por administradores
          </p>
        </div>
      </div>

      {/* ── Right Panel ── */}
      <div className="flex-1 flex items-center justify-center p-8 overflow-y-auto">
        <div className="w-full max-w-md py-8">

          {/* Mobile logo */}
          <div className="flex items-center gap-3 mb-8 lg:hidden">
            <div className="w-9 h-9 bg-black rounded-xl flex items-center justify-center">
              <span className="text-white text-xs font-black">JRM</span>
            </div>
            <span className="font-bold text-black">JRM Corporation</span>
          </div>

          {/* Header */}
          <div className="mb-6">
            <Link href="/login"
              className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-black transition mb-4 w-fit">
              <ArrowLeft size={13} /> Volver al login
            </Link>
            <h1 className="text-2xl font-bold text-black tracking-tight">Crear cuenta</h1>
            <p className="text-gray-400 mt-1 text-sm">
              Paso {step} de 3 · {step === 1 ? 'Cuéntanos quién eres' : step === 2 ? 'Configura tu acceso' : 'Revisa y confirma'}
            </p>
          </div>

          {/* Steps */}
          <Steps current={step} />

          {/* ── Step 1: Personal Info ── */}
          {step === 1 && (
            <div className="space-y-4 animate-step">
              <Field
                label="Nombre completo" icon={User} required
                value={form.full_name} onChange={set('full_name')}
                placeholder="Juan Ramírez García"
                hint="Ingresa tu nombre y apellido como aparece en documentos oficiales"
              />
              <Field
                label="Teléfono" icon={Phone}
                value={form.phone} onChange={set('phone')}
                placeholder="+52 55 0000 0000"
                hint="Opcional · Para contacto interno"
              />
              <div className="grid grid-cols-2 gap-3">
                <Field
                  label="Departamento" icon={Building2}
                  value={form.department} onChange={set('department')}
                  placeholder="Ventas"
                />
                <Field
                  label="Cargo" icon={User}
                  value={form.position} onChange={set('position')}
                  placeholder="Ejecutivo"
                />
              </div>
            </div>
          )}

          {/* ── Step 2: Access ── */}
          {step === 2 && (
            <div className="space-y-4 animate-step">
              <Field
                label="Correo corporativo" icon={Mail} required
                value={form.email} onChange={set('email')}
                type="email" placeholder="juan@empresa.com"
                autoComplete="email"
                hint="Usa tu correo corporativo. Este será tu usuario de acceso."
              />
              <div>
                <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wide">
                  Contraseña <span className="text-red-400">*</span>
                </label>
                <div className="relative flex items-center border border-gray-200 rounded-xl focus-within:border-black focus-within:ring-2 focus-within:ring-black/10 transition-all">
                  <div className="absolute left-4">
                    <Lock size={15} className="text-gray-400" />
                  </div>
                  <input
                    type={showPass ? 'text' : 'password'}
                    value={form.password}
                    onChange={e => set('password')(e.target.value)}
                    placeholder="Mínimo 8 caracteres"
                    className="w-full pl-11 pr-12 py-3 bg-transparent text-sm text-black placeholder-gray-400 outline-none"
                  />
                  <button type="button" onClick={() => setShowPass(s => !s)}
                    className="absolute right-4 text-gray-400 hover:text-black transition">
                    {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
                <PasswordStrength password={form.password} />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wide">
                  Confirmar contraseña <span className="text-red-400">*</span>
                </label>
                <div className={`relative flex items-center border rounded-xl transition-all ${
                  form.confirm && form.confirm !== form.password
                    ? 'border-red-300 ring-2 ring-red-100'
                    : form.confirm && form.confirm === form.password
                    ? 'border-green-400 ring-2 ring-green-50'
                    : 'border-gray-200'
                }`}>
                  <div className="absolute left-4">
                    <Lock size={15} className="text-gray-400" />
                  </div>
                  <input
                    type={showConfirm ? 'text' : 'password'}
                    value={form.confirm}
                    onChange={e => set('confirm')(e.target.value)}
                    placeholder="Repite tu contraseña"
                    className="w-full pl-11 pr-12 py-3 bg-transparent text-sm text-black placeholder-gray-400 outline-none"
                  />
                  <div className="absolute right-10">
                    {form.confirm && (
                      form.confirm === form.password
                        ? <CheckCircle size={14} className="text-green-500" />
                        : <div className="w-3.5 h-3.5 rounded-full bg-red-400" />
                    )}
                  </div>
                  <button type="button" onClick={() => setShowConfirm(s => !s)}
                    className="absolute right-4 text-gray-400 hover:text-black transition">
                    {showConfirm ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
                {form.confirm && form.confirm !== form.password && (
                  <p className="text-[11px] text-red-500 mt-1.5">Las contraseñas no coinciden</p>
                )}
              </div>
            </div>
          )}

          {/* ── Step 3: Review ── */}
          {step === 3 && (
            <div className="space-y-4 animate-step">
              <div className="bg-gray-50 rounded-2xl p-5 space-y-3">
                <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-3">Resumen de tu solicitud</h3>
                {[
                  { label: 'Nombre',       value: form.full_name },
                  { label: 'Correo',       value: form.email },
                  { label: 'Teléfono',     value: form.phone || '—' },
                  { label: 'Departamento', value: form.department || '—' },
                  { label: 'Cargo',        value: form.position || '—' },
                ].map(({ label, value }) => (
                  <div key={label} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                    <span className="text-xs text-gray-400 font-medium">{label}</span>
                    <span className="text-xs font-semibold text-black">{value}</span>
                  </div>
                ))}
              </div>

              <div className="flex items-start gap-3 bg-amber-50 border border-amber-100 rounded-xl p-4">
                <Clock size={15} className="text-amber-500 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-amber-800">Proceso de aprobación</p>
                  <p className="text-xs text-amber-600 mt-0.5 leading-relaxed">
                    Tu cuenta quedará pendiente hasta que un administrador
                    la apruebe. El proceso toma entre 1-24 horas hábiles.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 bg-gray-50 border border-gray-100 rounded-xl p-4">
                <Shield size={15} className="text-gray-500 flex-shrink-0 mt-0.5" />
                <p className="text-xs text-gray-500 leading-relaxed">
                  Al crear la cuenta aceptas el uso responsable del sistema
                  y la política de privacidad de JRM Corporation.
                </p>
              </div>
            </div>
          )}

          {/* ── Navigation ── */}
          <div className="flex gap-3 mt-6">
            {step > 1 && (
              <button onClick={() => setStep(s => s - 1)}
                className="flex items-center gap-2 px-5 py-3 border border-gray-200 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50 hover:border-gray-300 transition">
                <ArrowLeft size={15} /> Atrás
              </button>
            )}
            {step < 3 ? (
              <button onClick={handleNext}
                className="flex-1 flex items-center justify-center gap-2 bg-black text-white py-3 rounded-xl text-sm font-semibold hover:bg-gray-800 transition group">
                Continuar
                <ArrowRight size={15} className="group-hover:translate-x-0.5 transition-transform" />
              </button>
            ) : (
              <button onClick={handleRegister} disabled={loading}
                className="flex-1 flex items-center justify-center gap-2 bg-black text-white py-3 rounded-xl text-sm font-semibold hover:bg-gray-800 disabled:opacity-50 transition group">
                {loading ? (
                  <><Loader2 size={15} className="animate-spin" /> Creando cuenta...</>
                ) : (
                  <><CheckCircle size={15} /> Enviar solicitud</>
                )}
              </button>
            )}
          </div>

          {/* Login link */}
          <p className="text-center text-sm text-gray-400 mt-5">
            ¿Ya tienes cuenta?{' '}
            <Link href="/login" className="text-black font-semibold hover:underline">
              Iniciar sesión
            </Link>
          </p>
        </div>
      </div>

      <style>{`
        .animate-step {
          animation: stepIn 0.25s ease both;
        }
        @keyframes stepIn {
          from { opacity: 0; transform: translateX(12px); }
          to   { opacity: 1; transform: translateX(0); }
        }
      `}</style>
    </div>
  )
}