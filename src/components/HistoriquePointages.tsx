'use client'

import { useEffect, useState } from 'react'
import { PointageClient } from '@/types/pointage-client'
import { formaterHeuresClient } from '@/lib/pointage-calculations-client'
import { isToday } from '@/lib/date-utils'

/**
 * Composant d'historique des pointages récents
 * Affiche les 7 derniers jours de pointages de l'utilisateur
 */

interface HistoriquePointagesProps {
  userId: string
}

export default function HistoriquePointages({ userId }: HistoriquePointagesProps) {
  const [pointages, setPointages] = useState<PointageClient[]>([])
  const [loading, setLoading] = useState(true)

  // Récupération de l'historique au montage du composant
  useEffect(() => {
    const fetchHistorique = async () => {
      try {
        const response = await fetch('/api/pointage/historique')
        if (response.ok) {
          const data = await response.json()
          setPointages(data)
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
          <div key={i} className="h-16 bg-gray-200 rounded"></div>
        ))}
      </div>
    )
  }

  if (pointages.length === 0) {
    return (
      <div className="text-center text-gray-700 py-8">
        <p>Aucun pointage récent</p>
        <p className="text-sm mt-1">Vos pointages apparaîtront ici</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {pointages.map((pointage) => {
        const date = new Date(pointage.date)
        const isTodayPointage = isToday(pointage.date)
        const heuresNormales = typeof pointage.heuresNormales === 'number' ? pointage.heuresNormales : 0
        const heuresSupplementaires = typeof pointage.heuresSupplementaires === 'number' ? pointage.heuresSupplementaires : 0

        return (
          <div
            key={pointage.id}
            className={`border rounded-lg p-4 ${
              isTodayPointage ? 'border-blue-200 bg-blue-50' : 'border-gray-200 bg-white'
            }`}
          >
            {/* En-tête avec date */}
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center space-x-2">
                <h4 className="font-medium text-gray-900">
                  {isTodayPointage ? "Aujourd'hui" : date.toLocaleDateString('fr-FR', { 
                    weekday: 'short', 
                    day: 'numeric', 
                    month: 'short' 
                  })}
                </h4>
                {pointage.retard && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
                    Retard
                  </span>
                )}
              </div>
              <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                pointage.statut === 'VALIDE' ? 'bg-green-100 text-green-800' :
                pointage.statut === 'CLOTURE' ? 'bg-blue-100 text-blue-800' :
                pointage.statut === 'EN_COURS' ? 'bg-yellow-100 text-yellow-800' :
                pointage.statut === 'REJETE' ? 'bg-red-100 text-red-800' :
                'bg-gray-100 text-gray-800'
              }`}>
                {pointage.statut === 'VALIDE' ? 'Validé' :
                 pointage.statut === 'CLOTURE' ? 'Clôturé' :
                 pointage.statut === 'EN_COURS' ? 'En cours' :
                 pointage.statut === 'REJETE' ? 'Rejeté' : 'Inconnu'}
              </span>
            </div>

            {/* Détails du pointage */}
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-gray-700">Arrivée</p>
                <p className="font-medium text-gray-900">
                  {pointage.heureDebut 
                    ? new Date(pointage.heureDebut).toLocaleTimeString('fr-FR', { 
                        hour: '2-digit', 
                        minute: '2-digit' 
                      })
                    : '-'
                  }
                </p>
              </div>
              <div>
                <p className="text-gray-700">Départ</p>
                <p className="font-medium text-gray-900">
                  {pointage.heureFin 
                    ? new Date(pointage.heureFin).toLocaleTimeString('fr-FR', { 
                        hour: '2-digit', 
                        minute: '2-digit' 
                      })
                    : 'En cours...'
                  }
                </p>
              </div>
              <div>
                <p className="text-gray-700">Lieu</p>
                <p className="font-medium text-gray-900">
                  {pointage.lieuTravail === 'BUREAU' ? 'Bureau' : 'En mer'}
                </p>
              </div>
              <div>
                <p className="text-gray-700">Type journée</p>
                <p className="font-medium text-gray-900">
                  {pointage.typeJournee === 'NORMALE' ? 'Normale' : 
                   pointage.typeJournee === 'FORMATION' ? 'Formation' : 'Chantier'}
                </p>
              </div>
            </div>

            {/* Temps travaillé */}
            {pointage.heureFin && (
              <div className="mt-3 pt-3 border-t border-gray-200">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-700">Temps travaillé:</span>
                  <div className="flex space-x-3">
                    <span className="text-green-600">
                      Normal: {formaterHeuresClient(heuresNormales)}
                    </span>
                    {heuresSupplementaires > 0 && (
                      <span className="text-orange-600 font-medium">
                        Sup: {formaterHeuresClient(heuresSupplementaires)}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}