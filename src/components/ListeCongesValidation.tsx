'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { STATUTS_CONGE } from '@/lib/validations/conge'

/**
 * Interface pour les données de congé
 */
interface CongeValidation {
  id: string
  employe: {
    id: string
    name: string
    matricule: string
    manager?: {
      id: string
      name: string
    }
  }
  typeConge: string
  dateDebut: string
  dateFin: string
  nbJours: number
  motif?: string
  statut: string
  createdAt: string
  valideParManager?: {
    name: string
  }
  dateValidationManager?: string
  commentaireManager?: string
  dateValidationRH?: string
  commentaireRH?: string
  peutValider: boolean
  peutRejeter: boolean
}

/**
 * Interface pour les filtres
 */
interface FiltresConges {
  dateDebut?: string
  dateFin?: string
  employeId?: string
  statut?: string
  typeConge?: string
}

/**
 * Interface pour les statistiques
 */
interface StatsConges {
  total: number
  enAttente: number
  valideManager: number
  valideRH: number
  rejetes: number
  annules: number
  peutValider: number
  totalJours: number
}

/**
 * Composant de liste des congés à valider pour les managers
 * Permet la validation et le rejet avec commentaires obligatoires
 */
export default function ListeCongesValidation() {
  const { data: session } = useSession()
  const [conges, setConges] = useState<CongeValidation[]>([])
  const [filtres, setFiltres] = useState<FiltresConges>({
    statut: 'EN_ATTENTE'
  })
  const [stats, setStats] = useState<StatsConges>({
    total: 0,
    enAttente: 0,
    valideManager: 0,
    valideRH: 0,
    rejetes: 0,
    annules: 0,
    peutValider: 0,
    totalJours: 0
  })
  const [employesEquipe, setEmployesEquipe] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // État pour les modales de validation/rejet
  const [modalAction, setModalAction] = useState<{
    show: boolean
    type: 'VALIDER' | 'REJETER'
    conge: CongeValidation | null
  }>({
    show: false,
    type: 'VALIDER',
    conge: null
  })
  const [commentaire, setCommentaire] = useState('')
  const [actionLoading, setActionLoading] = useState(false)

  /**
   * Récupère les congés d'équipe selon les filtres
   */
  const fetchCongesEquipe = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams()
      
      if (filtres.dateDebut) params.append('dateDebut', filtres.dateDebut)
      if (filtres.dateFin) params.append('dateFin', filtres.dateFin)
      if (filtres.employeId) params.append('employeId', filtres.employeId)
      if (filtres.statut) params.append('statut', filtres.statut)
      if (filtres.typeConge) params.append('typeConge', filtres.typeConge)

      const response = await fetch(`/api/validations/conges/equipe?${params.toString()}`)
      
      if (response.ok) {
        const data = await response.json()
        setConges(data.conges || [])
        setStats(data.stats || stats)
        setEmployesEquipe(data.employesEquipe || [])
      } else {
        const errorData = await response.json()
        setError(errorData.error || 'Erreur lors de la récupération des congés')
      }
    } catch (error) {
      console.error('Erreur récupération congés équipe:', error)
      setError('Erreur de connexion')
    } finally {
      setLoading(false)
    }
  }

  // Charger les congés au montage et quand les filtres changent
  useEffect(() => {
    if (session?.user?.id) {
      fetchCongesEquipe()
    }
  }, [session, filtres])

  /**
   * Gère le changement des filtres
   */
  const handleFiltreChange = (name: string, value: string) => {
    setFiltres(prev => ({
      ...prev,
      [name]: value === '' ? undefined : value
    }))
  }

  /**
   * Ouvre la modale de validation/rejet
   */
  const ouvrirModal = (type: 'VALIDER' | 'REJETER', conge: CongeValidation) => {
    setModalAction({
      show: true,
      type,
      conge
    })
    setCommentaire('')
  }

  /**
   * Ferme la modale
   */
  const fermerModal = () => {
    setModalAction({
      show: false,
      type: 'VALIDER',
      conge: null
    })
    setCommentaire('')
  }

  /**
   * Exécute l'action de validation/rejet
   */
  const executerAction = async () => {
    if (!modalAction.conge || !commentaire.trim()) {
      alert('Un commentaire est obligatoire')
      return
    }

    if (commentaire.trim().length < 5) {
      alert('Le commentaire doit faire au moins 5 caractères')
      return
    }

    setActionLoading(true)

    try {
      const endpoint = modalAction.type === 'VALIDER' 
        ? '/api/validations/conges/valider'
        : '/api/validations/conges/rejeter'

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          congeId: modalAction.conge.id,
          action: modalAction.type,
          commentaire: commentaire.trim()
        })
      })

      const data = await response.json()

      if (response.ok) {
        // Recharger la liste
        fetchCongesEquipe()
        fermerModal()
        
        const actionText = modalAction.type === 'VALIDER' ? 'validée' : 'rejetée'
        alert(`Demande de congé ${actionText} avec succès`)
      } else {
        alert(`Erreur: ${data.error}`)
      }
    } catch (error) {
      console.error('Erreur action congé:', error)
      alert('Erreur de connexion')
    } finally {
      setActionLoading(false)
    }
  }

  /**
   * Formate une date pour l'affichage
   */
  const formaterDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('fr-FR')
  }

  /**
   * Retourne le badge de statut avec couleur
   */
  const getBadgeStatut = (statut: string) => {
    const config = STATUTS_CONGE.find(s => s.value === statut)
    if (!config) return <span className="text-gray-600">{statut}</span>

    const colorClasses = {
      orange: 'bg-orange-100 text-orange-800 border-orange-200',
      blue: 'bg-blue-100 text-blue-800 border-blue-200',
      green: 'bg-green-100 text-green-800 border-green-200',
      red: 'bg-red-100 text-red-800 border-red-200',
      gray: 'bg-gray-100 text-gray-800 border-gray-200'
    }

    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${colorClasses[config.color]}`}>
        {config.label}
      </span>
    )
  }

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-md border border-gray-200 p-6">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="space-y-3">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-20 bg-gray-100 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg shadow-md border border-gray-200">
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">
            Demandes de congés - Équipe
          </h3>
          
          {/* Statistiques rapides */}
          <div className="flex space-x-4 text-sm">
            <span className="text-orange-600">
              {stats.enAttente} en attente
            </span>
            <span className="text-blue-600">
              {stats.peutValider} à traiter
            </span>
            <span className="text-gray-600">
              {stats.totalJours} jours total
            </span>
          </div>
        </div>

        {/* Filtres */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <div>
            <label htmlFor="filtreEmploye" className="block text-sm font-medium text-gray-900 mb-1">
              Employé
            </label>
            <select
              id="filtreEmploye"
              value={filtres.employeId || ''}
              onChange={(e) => handleFiltreChange('employeId', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
            >
              <option value="">Tous les employés</option>
              {employesEquipe.map(employe => (
                <option key={employe.id} value={employe.id}>
                  {employe.name} ({employe.matricule})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filtreStatut" className="block text-sm font-medium text-gray-900 mb-1">
              Statut
            </label>
            <select
              id="filtreStatut"
              value={filtres.statut || ''}
              onChange={(e) => handleFiltreChange('statut', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
            >
              <option value="">Tous les statuts</option>
              {STATUTS_CONGE.map(statut => (
                <option key={statut.value} value={statut.value}>
                  {statut.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filtreType" className="block text-sm font-medium text-gray-900 mb-1">
              Type
            </label>
            <select
              id="filtreType"
              value={filtres.typeConge || ''}
              onChange={(e) => handleFiltreChange('typeConge', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
            >
              <option value="">Tous les types</option>
              <option value="CP">Congés Payés</option>
              <option value="RTT">RTT</option>
              <option value="MALADIE">Maladie</option>
              <option value="FORMATION">Formation</option>
              <option value="RECUPERATION">Récupération</option>
              <option value="EXCEPTIONNEL">Exceptionnel</option>
            </select>
          </div>

          <div>
            <label htmlFor="dateDebut" className="block text-sm font-medium text-gray-900 mb-1">
              Du
            </label>
            <input
              type="date"
              id="dateDebut"
              value={filtres.dateDebut || ''}
              onChange={(e) => handleFiltreChange('dateDebut', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
            />
          </div>

          <div>
            <label htmlFor="dateFin" className="block text-sm font-medium text-gray-900 mb-1">
              Au
            </label>
            <input
              type="date"
              id="dateFin"
              value={filtres.dateFin || ''}
              onChange={(e) => handleFiltreChange('dateFin', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
            />
          </div>
        </div>
      </div>

      <div className="p-6">
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-md p-3 mb-4">
            <p className="text-sm text-red-800">{error}</p>
          </div>
        )}

        {conges.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-gray-600">Aucune demande de congé trouvée.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {conges.map(conge => (
              <div key={conge.id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <h4 className="font-medium text-gray-900">
                        {conge.employe.name} ({conge.employe.matricule})
                      </h4>
                      <span className="font-medium text-gray-900">{conge.typeConge}</span>
                      {getBadgeStatut(conge.statut)}
                      <span className="text-sm text-gray-600">
                        {conge.nbJours} jour{conge.nbJours > 1 ? 's' : ''}
                      </span>
                    </div>
                    
                    <p className="text-sm font-medium text-gray-900 mb-2">
                      Du {formaterDate(conge.dateDebut)} au {formaterDate(conge.dateFin)}
                    </p>
                    
                    {conge.motif && (
                      <p className="text-sm text-gray-700 mb-2">
                        <span className="font-medium">Motif:</span> {conge.motif}
                      </p>
                    )}
                    
                    <div className="text-xs text-gray-600">
                      Demandé le {formaterDate(conge.createdAt)}
                    </div>

                    {/* Commentaires de validation */}
                    {conge.commentaireManager && (
                      <div className="mt-2 p-2 bg-blue-50 rounded text-xs">
                        <span className="font-medium text-blue-800">Manager:</span>
                        <span className="text-blue-700 ml-1">{conge.commentaireManager}</span>
                        {conge.dateValidationManager && (
                          <span className="text-blue-600 ml-2">
                            ({formaterDate(conge.dateValidationManager)})
                          </span>
                        )}
                      </div>
                    )}
                    
                    {conge.commentaireRH && (
                      <div className="mt-2 p-2 bg-green-50 rounded text-xs">
                        <span className="font-medium text-green-800">RH:</span>
                        <span className="text-green-700 ml-1">{conge.commentaireRH}</span>
                        {conge.dateValidationRH && (
                          <span className="text-green-600 ml-2">
                            ({formaterDate(conge.dateValidationRH)})
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="ml-4 flex-shrink-0 space-x-2">
                    {conge.peutValider && (
                      <button
                        onClick={() => ouvrirModal('VALIDER', conge)}
                        className="px-3 py-1 bg-green-600 text-white text-sm font-medium rounded hover:bg-green-700 transition-colors"
                      >
                        Valider
                      </button>
                    )}
                    {conge.peutRejeter && (
                      <button
                        onClick={() => ouvrirModal('REJETER', conge)}
                        className="px-3 py-1 bg-red-600 text-white text-sm font-medium rounded hover:bg-red-700 transition-colors"
                      >
                        Rejeter
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modale de validation/rejet */}
      {modalAction.show && (
        <div className="fixed inset-0 bg-gray-900/30 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              {modalAction.type === 'VALIDER' ? 'Valider' : 'Rejeter'} la demande de congé
            </h3>
            
            {modalAction.conge && (
              <div className="mb-4 p-3 bg-gray-50 rounded-md">
                <p className="text-sm font-medium text-gray-900">
                  {modalAction.conge.employe.name} - {modalAction.conge.typeConge}
                </p>
                <p className="text-sm text-gray-700">
                  {modalAction.conge.nbJours} jour(s) du {formaterDate(modalAction.conge.dateDebut)} au {formaterDate(modalAction.conge.dateFin)}
                </p>
              </div>
            )}

            <div className="mb-4">
              <label htmlFor="commentaire" className="block text-sm font-medium text-gray-900 mb-2">
                Commentaire obligatoire *
              </label>
              <textarea
                id="commentaire"
                value={commentaire}
                onChange={(e) => setCommentaire(e.target.value)}
                rows={3}
                maxLength={500}
                placeholder={`Expliquez votre décision de ${modalAction.type.toLowerCase()}...`}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 resize-none"
              />
              <p className="text-xs text-gray-600 mt-1">
                {commentaire.length}/500 caractères (minimum 5)
              </p>
            </div>

            <div className="flex justify-end space-x-3">
              <button
                onClick={fermerModal}
                disabled={actionLoading}
                className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                Annuler
              </button>
              <button
                onClick={executerAction}
                disabled={actionLoading || commentaire.trim().length < 5}
                className={`px-4 py-2 rounded-md text-white font-medium disabled:opacity-50 ${
                  modalAction.type === 'VALIDER' 
                    ? 'bg-green-600 hover:bg-green-700' 
                    : 'bg-red-600 hover:bg-red-700'
                }`}
              >
                {actionLoading ? 'Traitement...' : modalAction.type === 'VALIDER' ? 'Valider' : 'Rejeter'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}