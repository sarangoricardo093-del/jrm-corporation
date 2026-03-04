import Link from 'next/link'
import { Clock, Mail, ArrowLeft, RefreshCw } from 'lucide-react'

export default function PendingApprovalPage() {
  return (
    <div className="min-h-screen bg-white flex items-center justify-center p-8">
      <div className="w-full max-w-sm text-center">

        {/* Icon */}
        <div className="relative w-20 h-20 mx-auto mb-6">
          <div className="w-20 h-20 bg-amber-50 rounded-3xl flex items-center justify-center">
            <Clock size={36} className="text-amber-500" />
          </div>
          <div className="absolute -top-1 -right-1 w-6 h-6 bg-amber-400 rounded-full flex items-center justify-center">
            <span className="text-white text-xs font-bold">!</span>
          </div>
        </div>

        <h1 className="text-2xl font-bold text-black">Cuenta pendiente</h1>
        <p className="text-gray-500 text-sm mt-2 leading-relaxed">
          Tu solicitud de acceso está siendo revisada por el administrador.
          Te notificaremos cuando sea aprobada.
        </p>

        {/* Info card */}
        <div className="bg-gray-50 rounded-2xl p-5 mt-6 text-left space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-amber-100 rounded-xl flex items-center justify-center">
              <Clock size={14} className="text-amber-600" />
            </div>
            <div>
              <p className="text-xs font-semibold text-black">Tiempo estimado</p>
              <p className="text-xs text-gray-400">1 a 24 horas hábiles</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-blue-50 rounded-xl flex items-center justify-center">
              <Mail size={14} className="text-blue-500" />
            </div>
            <div>
              <p className="text-xs font-semibold text-black">Notificación</p>
              <p className="text-xs text-gray-400">Recibirás un correo cuando se active</p>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="space-y-2 mt-6">
          <a href="/dashboard"
            className="flex items-center justify-center gap-2 w-full py-3 bg-gray-100 text-gray-600 rounded-xl text-sm font-medium hover:bg-gray-200 transition">
            <RefreshCw size={14} /> Verificar estado
          </a>
          <Link href="/login"
            className="flex items-center justify-center gap-2 w-full py-3 border border-gray-200 text-gray-500 rounded-xl text-sm font-medium hover:bg-gray-50 transition">
            <ArrowLeft size={14} /> Volver al login
          </Link>
        </div>

        <p className="text-xs text-gray-300 mt-6">
          JRM Corporation · Sistema de Gestión Empresarial
        </p>
      </div>
    </div>
  )
}
