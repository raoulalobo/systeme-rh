'use client'

import { PointageClient } from '@/types/pointage-client'
import { formaterHeuresClient } from '@/lib/pointage-calculations-client'
import { isToday } from '@/lib/date-utils'
import { useTempsReel } from '@/hooks/useTempsReel'

interface LignePointageProps {
  pointage: PointageClient
}

export default function LignePointage({ pointage }: LignePointageProps) {
  const date = new Date(pointage.date)
  const isTodayPointage = isToday(pointage.date)
  
  // Utilisation des calculs temps réel pour pointages EN_COURS
  const calculsTempsReel = useTempsReel(
    pointage.heureDebut,
    pointage.lieuTravail,
    pointage.enCours || pointage.statut === 'EN_COURS'
  )

  // Détermination des valeurs à afficher (calculées vs stockées)
  const heuresNormales = calculsTempsReel?.heuresNormales 
    ?? pointage.heuresNormalesCalculees 
    ?? (typeof pointage.heuresNormales === 'number' ? pointage.heuresNormales : 0)
    
  const heuresSupplementaires = calculsTempsReel?.heuresSupplementaires 
    ?? pointage.heuresSupplementairesCalculees 
    ?? (typeof pointage.heuresSupplementaires === 'number' ? pointage.heuresSupplementaires : 0)
    
  const heuresRecuperation = calculsTempsReel?.heuresRecuperation 
    ?? pointage.heuresRecuperationCalculees 
    ?? (typeof pointage.heuresRecuperation === 'number' ? pointage.heuresRecuperation : 0)

  const dureeMinutes = calculsTempsReel?.dureeMinutes 
    ?? pointage.dureeMinutesCalculee 
    ?? pointage.dureeMinutes

  // Formatage de la durée totale
  const formaterDuree = (minutes: number | null | undefined): string => {
    if (!minutes) return '-'
    const heures = Math.floor(minutes / 60)
    const mins = minutes % 60
    return `${heures}h${mins.toString().padStart(2, '0')}`
  }

  return (
    <div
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
          {calculsTempsReel && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
              Temps réel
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

      {/* Temps travaillé - Affiché même pour EN_COURS */}
      <div className="mt-3 pt-3 border-t border-gray-200">
        <div className="space-y-2">
          {/* Durée totale */}
          <div className="flex justify-between items-center text-sm">
            <span className="text-gray-700">Durée :</span>
            <span className={`font-medium ${calculsTempsReel ? 'text-blue-600' : 'text-gray-900'}`}>
              {formaterDuree(dureeMinutes)} {calculsTempsReel && '(temps réel)'}
            </span>
          </div>
          
          {/* Répartition des heures */}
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
              {heuresRecuperation > 0 && (
                <span className="text-purple-600 font-medium">
                  Récup: {formaterHeuresClient(heuresRecuperation)}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}