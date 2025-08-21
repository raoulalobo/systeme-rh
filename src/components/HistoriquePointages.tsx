'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { PointageClient } from '@/types/pointage-client'
import LignePointage from '@/components/LignePointage'

/**
 * Composant d'historique des pointages récents
 * Affiche les 7 derniers jours de pointages de l'utilisateur
 * Gère les calculs dynamiques temps réel pour pointages EN_COURS
 */

interface HistoriquePointagesProps {
  userId: string
}

export default function HistoriquePointages({ userId }: HistoriquePointagesProps) {
  const [pointages, setPointages] = useState<PointageClient[]>([])
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  // Récupération de l'historique au montage du composant
  useEffect(() => {
    const fetchHistorique = async () => {
      try {
        const response = await fetch('/api/pointage/historique')
        if (response.ok) {
          const data = await response.json()
          // L'API retourne les pointages avec calculs dynamiques
          setPointages(data.pointages || data)
        }
      } catch (error) {
        console.error('Erreur lors du chargement de l\'historique:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchHistorique()
  }, [userId])

  if (loading) {
    return (
      <div className="animate-pulse space-y-3">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="h-20 bg-gray-200 rounded"></div>
        ))}
      </div>
    )
  }

  if (pointages.length === 0) {
    return (
      <div className="space-y-4">
        <div className="text-center text-gray-700 py-8">
          <p>Aucun pointage récent</p>
          <p className="text-sm mt-1">Vos pointages apparaîtront ici</p>
        </div>
        
        {/* Bouton Tout voir */}
        <div className="pt-4 border-t border-gray-200">
          <button
            onClick={() => router.push('/pointage/historique')}
            className="w-full flex items-center justify-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
          >
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
            Voir tous les pointages
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {pointages.map((pointage) => (
        <LignePointage key={pointage.id} pointage={pointage} />
      ))}
      
      {/* Bouton Tout voir */}
      <div className="pt-4 border-t border-gray-200">
        <button
          onClick={() => router.push('/pointage/historique')}
          className="w-full flex items-center justify-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
        >
          <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
          Tout voir
        </button>
      </div>
    </div>
  )
}