'use client'

import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

/**
 * Composant de redirection temporaire
 * Redirige vers le nouvel historique des congés
 * @deprecated Utiliser HistoriqueCongesRecent à la place
 */
export default function HistoriqueConges() {
  const router = useRouter()

  useEffect(() => {
    // Rediriger immédiatement vers la nouvelle page
    router.push('/conges/historique')
  }, [router])

  return (
    <div className="bg-white rounded-lg shadow-md border border-gray-200 p-6">
      <div className="text-center">
        <p className="text-gray-600">Redirection vers l'historique complet des congés...</p>
        <div className="mt-4">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
        </div>
      </div>
    </div>
  )
}