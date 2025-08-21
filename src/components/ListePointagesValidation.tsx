'use client'

import { useState, useEffect } from 'react'
import { formaterHeuresClient, calculerPointageClient } from '@/lib/pointage-calculations-client'
import DetailsPointageModal from './DetailsPointageModal'

/**
 * Composant pour la validation des pointages par les managers
 * Affiche les pointages de l'équipe en attente de validation
 */

interface PointageAvecUtilisateur {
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

interface ListePointagesValidationProps {
  statut?: 'CLOTURE' | 'VALIDE' | 'REJETE'
}

export default function ListePointagesValidation({ statut = 'CLOTURE' }: ListePointagesValidationProps) {
  const [pointages, setPointages] = useState<PointageAvecUtilisateur[]>([])
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [actionType, setActionType] = useState<'VALIDER' | 'REJETER' | null>(null)
  const [selectedPointage, setSelectedPointage] = useState<PointageAvecUtilisateur | null>(null)
  const [commentaire, setCommentaire] = useState('')
  const [detailsModalOpen, setDetailsModalOpen] = useState(false)
  const [pointageDetails, setPointageDetails] = useState<PointageAvecUtilisateur | null>(null)

  // Chargement des pointages
  useEffect(() => {
    loadPointages()
  }, [statut])

  const loadPointages = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ statut })
      const response = await fetch(`/api/validations/pointages/equipe?${params}`)
      
      if (response.ok) {
        const data = await response.json()
        setPointages(data)
      } else {
        console.error('Erreur lors du chargement des pointages')
      }
    } catch (error) {
      console.error('Erreur:', error)
    } finally {
      setLoading(false)
    }
  }

  // Ouverture du modal de validation/rejet
  const openValidationModal = (pointage: PointageAvecUtilisateur, action: 'VALIDER' | 'REJETER') => {
    setSelectedPointage(pointage)
    setActionType(action)
    setCommentaire('')
    setModalOpen(true)
  }

  // Ouverture du modal de détails
  const openDetailsModal = (pointage: PointageAvecUtilisateur) => {
    setPointageDetails(pointage)
    setDetailsModalOpen(true)
  }

  // Fermeture du modal de détails
  const closeDetailsModal = () => {
    setDetailsModalOpen(false)
    setPointageDetails(null)
  }

  // Soumission de la validation/rejet
  const handleSubmitValidation = async () => {
    if (!selectedPointage || !actionType || !commentaire.trim()) return

    setActionLoading(selectedPointage.id)
    try {
      const endpoint = actionType === 'VALIDER' ? '/api/validations/pointages/valider' : '/api/validations/pointages/rejeter'
      
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pointageId: selectedPointage.id,
          commentaire: commentaire.trim()
        })
      })

      if (response.ok) {
        // Recharger les pointages
        await loadPointages()
        setModalOpen(false)
        setSelectedPointage(null)
        setActionType(null)
        setCommentaire('')
      } else {
        const error = await response.json()
        alert(`Erreur: ${error.message || 'Une erreur est survenue'}`)
      }
    } catch (error) {
      alert('Erreur de connexion')
    } finally {
      setActionLoading(null)
    }
  }

  if (loading) {
    return (
      <div className="text-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
        <p className="text-gray-700 mt-2">Chargement des pointages...</p>
      </div>
    )
  }

  if (pointages.length === 0) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-700">Aucun pointage à valider</p>
        <p className="text-gray-600 text-sm mt-1">Tous les pointages sont à jour</p>
      </div>
    )
  }

  return (
    <>
      <div className="space-y-4">
        {pointages.map((pointage) => {
          const date = new Date(pointage.date)
          
          // Calculer les heures si elles sont null en base (fallback côté client)
          let heuresNormales = typeof pointage.heuresNormales === 'number' ? pointage.heuresNormales : 0
          let heuresSupplementaires = typeof pointage.heuresSupplementaires === 'number' ? pointage.heuresSupplementaires : 0
          
          // Si les heures sont nulles ou à 0, calculer côté client avec les horaires
          if ((heuresNormales === 0 && heuresSupplementaires === 0) && pointage.heureDebut && pointage.heureFin) {
            try {
              const heureDebut = new Date(pointage.heureDebut)
              const heureFin = new Date(pointage.heureFin)
              const calculClient = calculerPointageClient(heureDebut, heureFin)
              
              heuresNormales = calculClient.heuresNormales
              heuresSupplementaires = calculClient.heuresSupplementaires
            } catch (error) {
              console.warn('Erreur calcul heures côté client:', error)
              // Garder les valeurs par défaut (0, 0)
            }
          }

          return (
            <div key={pointage.id} className="bg-white border rounded-lg p-6 shadow-sm">
              <div className="flex items-start justify-between">
                {/* Informations employé et pointage */}
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-3">
                    <h3 className="text-lg font-medium text-gray-900">{pointage.user.name}</h3>
                    <span className="text-gray-600">({pointage.user.matricule})</span>
                    {pointage.retard && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
                        Retard
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <p className="text-gray-600">Date</p>
                      <p className="font-medium text-gray-900">
                        {date.toLocaleDateString('fr-FR', { 
                          weekday: 'short', 
                          day: '2-digit', 
                          month: 'short' 
                        })}
                      </p>
                    </div>
                    <div>
                      <p className="text-gray-600">Horaires</p>
                      <p className="font-medium text-gray-900">
                        {new Date(pointage.heureDebut).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })} - {' '}
                        {pointage.heureFin 
                          ? new Date(pointage.heureFin).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
                          : 'En cours'
                        }
                      </p>
                    </div>
                    <div>
                      <p className="text-gray-600">Temps travaillé</p>
                      <p className="font-medium text-gray-900">
                        {formaterHeuresClient(heuresNormales + heuresSupplementaires)}
                        {heuresSupplementaires > 0 && (
                          <span className="text-orange-600 ml-2">
                            (+{formaterHeuresClient(heuresSupplementaires)} sup)
                          </span>
                        )}
                      </p>
                    </div>
                    <div>
                      <p className="text-gray-600">Lieu / Type</p>
                      <p className="font-medium text-gray-900">
                        {pointage.lieuTravail === 'BUREAU' ? 'Bureau' : 'En mer'}
                      </p>
                      <p className="text-xs text-gray-600">
                        {pointage.typeJournee === 'NORMALE' ? 'Normale' : pointage.typeJournee}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Bouton Voir détails */}
                <div className="mt-4">
                  <button
                    onClick={() => openDetailsModal(pointage)}
                    className="text-blue-600 hover:text-blue-800 text-sm font-medium underline focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                  >
                    Voir détails complets
                  </button>
                </div>

                {/* Actions de validation */}
                {statut === 'CLOTURE' && (
                  <div className="flex space-x-2 ml-4">
                    <button
                      onClick={() => openValidationModal(pointage, 'VALIDER')}
                      disabled={actionLoading === pointage.id}
                      className="px-4 py-2 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 focus:ring-2 focus:ring-green-500 focus:ring-offset-2 disabled:opacity-50"
                    >
                      Valider
                    </button>
                    <button
                      onClick={() => openValidationModal(pointage, 'REJETER')}
                      disabled={actionLoading === pointage.id}
                      className="px-4 py-2 bg-red-600 text-white text-sm font-medium rounded-lg hover:bg-red-700 focus:ring-2 focus:ring-red-500 focus:ring-offset-2 disabled:opacity-50"
                    >
                      Rejeter
                    </button>
                  </div>
                )}

                {/* Statut pour les pointages déjà traités */}
                {statut !== 'CLOTURE' && (
                  <div className="ml-4">
                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                      pointage.statut === 'VALIDE' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {pointage.statut === 'VALIDE' ? 'Validé' : 'Rejeté'}
                    </span>
                    {pointage.valideParManager && (
                      <p className="text-xs text-gray-600 mt-1">
                        par {pointage.valideParManager.name}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Commentaire de validation (si existant) */}
              {pointage.commentaireValidation && (
                <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-700">
                    <strong>Commentaire:</strong> {pointage.commentaireValidation}
                  </p>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Modal de validation/rejet */}
      {modalOpen && selectedPointage && (
        <div className="fixed inset-0 bg-gray-900/30 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              {actionType === 'VALIDER' ? 'Valider le pointage' : 'Rejeter le pointage'}
            </h3>
            
            <div className="mb-4">
              <p className="text-gray-700">
                <strong>{selectedPointage.user.name}</strong> - {' '}
                {new Date(selectedPointage.date).toLocaleDateString('fr-FR')}
              </p>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-900 mb-2">
                Commentaire {actionType === 'REJETER' ? '(obligatoire)' : ''}
              </label>
              <textarea
                value={commentaire}
                onChange={(e) => setCommentaire(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                rows={3}
                placeholder={actionType === 'VALIDER' ? 'Commentaire optionnel...' : 'Indiquez la raison du rejet...'}
              />
            </div>

            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200"
              >
                Annuler
              </button>
              <button
                onClick={handleSubmitValidation}
                disabled={!commentaire.trim() || actionLoading === selectedPointage.id}
                className={`px-4 py-2 text-white rounded-lg disabled:opacity-50 ${
                  actionType === 'VALIDER' 
                    ? 'bg-green-600 hover:bg-green-700' 
                    : 'bg-red-600 hover:bg-red-700'
                }`}
              >
                {actionLoading === selectedPointage.id ? 'En cours...' : actionType === 'VALIDER' ? 'Valider' : 'Rejeter'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de détails pointage */}
      <DetailsPointageModal
        pointage={pointageDetails}
        isOpen={detailsModalOpen}
        onClose={closeDetailsModal}
      />
    </>
  )
}