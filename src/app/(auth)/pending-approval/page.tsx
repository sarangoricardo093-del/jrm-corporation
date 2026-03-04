import React from 'react'

export default function PendingApprovalPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="bg-white p-8 rounded-lg shadow-md max-w-md w-full text-center">
        <h1 className="text-2xl font-bold mb-4">Cuenta pendiente de aprobación</h1>
        <p className="mb-6 text-gray-600">
          Tu cuenta ha sido registrada correctamente, pero aún no ha sido aprobada por un administrador.
        </p>
        <p className="text-sm text-gray-400">
          Te notificaremos por correo electrónico cuando tu cuenta esté activa.
        </p>
      </div>
    </div>
  )
}
