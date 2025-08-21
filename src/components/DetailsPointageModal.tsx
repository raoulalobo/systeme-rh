'use client'

import { formaterHeuresClient, calculerPointageClient } from '@/lib/pointage-calculations-client'

/**
 * Interface pour le pointage avec informations détaillées
 */
interface PointageDetails {
  id: string
  date: string
  heureDebut: string
  heureFin: string | null
  statut: string
  lieuTravail: string
  typeJournee: string
  typeMission: string
  description?: string | null
  retard: boolean
  heuresNormales: number | null
  heuresSupplementaires: number | null
  dureeMinutes: number | null
  user: {
    id: string
    name: string
    email: string
    matricule: string | null
    poste: string | null
  }
  valideParManager: {
    id: string
    name: string
  } | null
  dateValidation: string | null
  commentaireValidation: string | null
}

/**
 * Props pour le modal de détails
 */
interface DetailsPointageModalProps {
  pointage: PointageDetails | null
  isOpen: boolean
  onClose: () => void
}

/**
 * Modal de détails d'un pointage pour les managers
 * Affiche toutes les informations détaillées du pointage
 */
export default function DetailsPointageModal({ pointage, isOpen, onClose }: DetailsPointageModalProps) {
  if (!isOpen || !pointage) return null

  // Calcul des heures avec fallback côté client
  let heuresNormales = typeof pointage.heuresNormales === 'number' ? pointage.heuresNormales : 0
  let heuresSupplementaires = typeof pointage.heuresSupplementaires === 'number' ? pointage.heuresSupplementaires : 0
  let totalHeuresCalculees = 0
  let calculManuel = false

  if ((heuresNormales === 0 && heuresSupplementaires === 0) && pointage.heureDebut && pointage.heureFin) {
    try {
      const heureDebut = new Date(pointage.heureDebut)
      const heureFin = new Date(pointage.heureFin)
      const calculClient = calculerPointageClient(heureDebut, heureFin)
      
      heuresNormales = calculClient.heuresNormales
      heuresSupplementaires = calculClient.heuresSupplementaires
      totalHeuresCalculees = calculClient.totalHeures
      calculManuel = true
    } catch (error) {
      console.warn('Erreur calcul heures côté client:', error)
    }
  } else {
    totalHeuresCalculees = heuresNormales + heuresSupplementaires
  }

  const date = new Date(pointage.date)
  const heureDebut = pointage.heureDebut ? new Date(pointage.heureDebut) : null
  const heureFin = pointage.heureFin ? new Date(pointage.heureFin) : null

  // Fonction pour fermer le modal avec la touche Échap
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose()
    }
  }

  return (
    <div className="fixed inset-0 bg-gray-900/30 backdrop-blur-sm flex items-center justify-center p-4 z-50" onClick={onClose}>
      <div 
        className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
        tabIndex={-1}
      >
        {/* En-tête du modal */}
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold text-gray-900">Détails du pointage</h2>
              <p className="text-gray-600 mt-1">
                {pointage.user.name} ({pointage.user.matricule}) - {date.toLocaleDateString('fr-FR')}
              </p>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 focus:outline-none"
              aria-label="Fermer"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Contenu du modal */}
        <div className="p-6 space-y-6">
          
          {/* Informations employé */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="text-lg font-medium text-gray-900 mb-3">Informations employé</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-600">Nom complet</p>
                <p className="font-medium text-gray-900">{pointage.user.name}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Matricule</p>
                <p className="font-medium text-gray-900">{pointage.user.matricule || 'Non défini'}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Email</p>
                <p className="font-medium text-gray-900">{pointage.user.email}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Poste</p>
                <p className="font-medium text-gray-900">{pointage.user.poste || 'Non défini'}</p>
              </div>
            </div>
          </div>

          {/* Détails du pointage */}
          <div>
            <h3 className="text-lg font-medium text-gray-900 mb-3">Détails du pointage</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              
              {/* Date et horaires */}
              <div className="col-span-full bg-blue-50 rounded-lg p-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <p className="text-sm text-gray-600">Date</p>
                    <p className="font-medium text-gray-900">
                      {date.toLocaleDateString('fr-FR', { 
                        weekday: 'long', 
                        day: '2-digit', 
                        month: 'long',
                        year: 'numeric'
                      })}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Arrivée</p>
                    <p className="font-medium text-gray-900">
                      {heureDebut?.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) || 'N/A'}
                      {pointage.retard && (
                        <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
                          Retard
                        </span>
                      )}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Départ</p>
                    <p className="font-medium text-gray-900">
                      {heureFin ? heureFin.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : 'En cours'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Temps de travail */}
              <div className="col-span-full">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-green-50 rounded-lg p-4">
                    <p className="text-sm text-gray-600">Temps total</p>
                    <p className="text-2xl font-bold text-green-700">
                      {formaterHeuresClient(totalHeuresCalculees)}
                    </p>
                    {calculManuel && (
                      <p className="text-xs text-green-600 mt-1">
                        ✓ Calculé en temps réel
                      </p>
                    )}
                  </div>
                  <div className="bg-blue-50 rounded-lg p-4">
                    <p className="text-sm text-gray-600">Heures normales</p>
                    <p className="text-2xl font-bold text-blue-700">
                      {formaterHeuresClient(heuresNormales)}
                    </p>
                  </div>
                  <div className="bg-orange-50 rounded-lg p-4">
                    <p className="text-sm text-gray-600">Heures supplémentaires</p>
                    <p className="text-2xl font-bold text-orange-700">
                      {formaterHeuresClient(heuresSupplementaires)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Type de journée et mission */}
              <div>
                <p className="text-sm text-gray-600">Lieu de travail</p>
                <p className="font-medium text-gray-900">
                  {pointage.lieuTravail === 'BUREAU' ? '🏢 Bureau' : '🚢 En mer'}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Type de journée</p>
                <p className="font-medium text-gray-900">
                  {pointage.typeJournee === 'NORMALE' ? 'Journée normale' : 
                   pointage.typeJournee === 'FORMATION' ? 'Formation' : 
                   pointage.typeJournee === 'CHANTIER' ? 'Chantier' : pointage.typeJournee}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Type de mission</p>
                <p className="font-medium text-gray-900">
                  {pointage.typeMission === 'STANDARD' ? 'Mission standard' :
                   pointage.typeMission === 'LOCAL' ? 'Mission locale' :
                   pointage.typeMission === 'ETRANGER' ? 'Mission à l\'étranger' : pointage.typeMission}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Statut</p>
                <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                  pointage.statut === 'VALIDE' ? 'bg-green-100 text-green-800' :
                  pointage.statut === 'REJETE' ? 'bg-red-100 text-red-800' :
                  pointage.statut === 'CLOTURE' ? 'bg-orange-100 text-orange-800' :
                  'bg-gray-100 text-gray-800'
                }`}>
                  {pointage.statut === 'VALIDE' ? 'Validé' :
                   pointage.statut === 'REJETE' ? 'Rejeté' :
                   pointage.statut === 'CLOTURE' ? 'Clos - À valider' :
                   pointage.statut === 'EN_COURS' ? 'En cours' : pointage.statut}
                </span>
              </div>
            </div>

            {/* Description s'il y en a une */}
            {pointage.description && (
              <div className="mt-4 p-4 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-600 mb-1">Description / Notes</p>
                <p className="text-gray-900">{pointage.description}</p>
              </div>
            )}
          </div>

          {/* Historique de validation */}
          {(pointage.statut === 'VALIDE' || pointage.statut === 'REJETE') && pointage.valideParManager && (
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-3">Historique de validation</h3>
              <div className={`p-4 rounded-lg border-l-4 ${
                pointage.statut === 'VALIDE' ? 'bg-green-50 border-green-400' : 'bg-red-50 border-red-400'
              }`}>
                <div className="flex items-start space-x-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                    pointage.statut === 'VALIDE' ? 'bg-green-100' : 'bg-red-100'
                  }`}>
                    {pointage.statut === 'VALIDE' ? (
                      <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    ) : (
                      <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    )}
                  </div>
                  <div className="flex-1">
                    <p className={`font-medium ${pointage.statut === 'VALIDE' ? 'text-green-800' : 'text-red-800'}`}>
                      Pointage {pointage.statut === 'VALIDE' ? 'validé' : 'rejeté'} par {pointage.valideParManager.name}
                    </p>
                    {pointage.dateValidation && (
                      <p className="text-sm text-gray-600 mt-1">
                        Le {new Date(pointage.dateValidation).toLocaleDateString('fr-FR')} à {' '}
                        {new Date(pointage.dateValidation).toLocaleTimeString('fr-FR')}
                      </p>
                    )}
                    {pointage.commentaireValidation && (
                      <div className="mt-2 p-3 bg-white rounded border">
                        <p className="text-sm text-gray-600 mb-1">Commentaire :</p>
                        <p className="text-gray-900">{pointage.commentaireValidation}</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Pied du modal */}
        <div className="p-6 border-t border-gray-200 bg-gray-50">
          <div className="flex justify-end">
            <button
              onClick={onClose}
              className="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              Fermer
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}