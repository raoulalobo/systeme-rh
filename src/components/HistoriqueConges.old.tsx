'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { STATUTS_CONGE } from '@/lib/validations/conge'

/**
 * Interface pour les données de congé
 */
interface CongeData {
  id: string
  typeConge: string
  dateDebut: string
  dateFin: string
  nbJours: number
  statut: string
  motif?: string
  createdAt: string
  commentaireManager?: string
  commentaireRH?: string
  valideParManager?: {
    name: string
  }
}

/**
 * Interface pour les filtres
 */
interface FiltresConges {
  annee?: number
  statut?: string
  typeConge?: string
}

/**
 * Composant d'affichage de l'historique des congés de l'employé
 * Permet la consultation et l'annulation des demandes
 */
export default function HistoriqueConges() {
  const { data: session } = useSession()
  const [conges, setConges] = useState<CongeData[]>([])
  const [filtres, setFiltres] = useState<FiltresConges>({
    annee: new Date().getFullYear()
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notifications, setNotifications] = useState<any>(null)

  /**
   * Récupère l'historique des congés avec filtres
   */
  const fetchConges = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams()
      
      if (filtres.annee) params.append('annee', filtres.annee.toString())
      if (filtres.statut) params.append('statut', filtres.statut)
      if (filtres.typeConge) params.append('typeConge', filtres.typeConge)

      const response = await fetch(`/api/conges/historique?${params.toString()}`)
      
      if (response.ok) {
        const data = await response.json()
        setConges(data.conges || [])
      } else {
        const errorData = await response.json()
        setError(errorData.error || 'Erreur lors de la récupération des congés')
      }
    } catch (error) {
      console.error('Erreur récupération congés:', error)
      setError('Erreur de connexion')
    } finally {
      setLoading(false)
    }
  }

  /**
   * Récupère les notifications pour identifier les nouvelles réponses
   */
  const fetchNotifications = async () => {
    try {
      const response = await fetch('/api/conges/notifications')
      if (response.ok) {
        const data = await response.json()
        setNotifications(data)
      }
    } catch (error) {
      console.error('Erreur récupération notifications:', error)
    }
  }

  // Charger les congés au montage et quand les filtres changent
  useEffect(() => {
    if (session?.user?.id) {
      fetchConges()
      fetchNotifications()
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
   * Annule une demande de congé
   */
  const annulerDemande = async (congeId: string) => {
    const motifAnnulation = prompt('Motif d\'annulation (obligatoire):')
    if (!motifAnnulation || motifAnnulation.trim().length < 5) {
      alert('Le motif d\'annulation doit faire au moins 5 caractères')
      return
    }

    try {
      const response = await fetch('/api/conges/annuler', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          congeId,
          motifAnnulation: motifAnnulation.trim()
        })
      })

      if (response.ok) {
        // Recharger la liste
        fetchConges()
        alert('Demande annulée avec succès')
      } else {
        const errorData = await response.json()
        alert(`Erreur: ${errorData.error}`)
      }
    } catch (error) {
      console.error('Erreur annulation:', error)
      alert('Erreur de connexion')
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
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Historique des congés
        </h3>

        {/* Filtres */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label htmlFor="filtreAnnee" className="block text-sm font-medium text-gray-900 mb-1">
              Année
            </label>
            <select
              id="filtreAnnee"
              value={filtres.annee || ''}
              onChange={(e) => handleFiltreChange('annee', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
            >
              {[...Array(5)].map((_, i) => {
                const year = new Date().getFullYear() - i
                return (
                  <option key={year} value={year}>
                    {year}
                  </option>
                )
              })}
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
        </div>

        {/* Filtres rapides */}
        <div className="flex flex-wrap gap-2 mt-4">
          <button
            onClick={() => setFiltres(prev => ({ ...prev, statut: '' }))}
            className={`px-3 py-1 text-xs font-medium rounded-full transition-colors ${
              !filtres.statut 
                ? 'bg-blue-100 text-blue-800 border border-blue-200' 
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Toutes les demandes
          </button>
          <button
            onClick={() => setFiltres(prev => ({ ...prev, statut: 'EN_ATTENTE' }))}
            className={`px-3 py-1 text-xs font-medium rounded-full transition-colors ${
              filtres.statut === 'EN_ATTENTE' 
                ? 'bg-orange-100 text-orange-800 border border-orange-200' 
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            En attente
          </button>
          <button
            onClick={() => setFiltres(prev => ({ ...prev, statut: 'VALIDE_MANAGER' }))}
            className={`px-3 py-1 text-xs font-medium rounded-full transition-colors ${
              filtres.statut === 'VALIDE_MANAGER' 
                ? 'bg-blue-100 text-blue-800 border border-blue-200' 
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Réponses reçues
          </button>
          {notifications && notifications.notifications.nb_reponses_recues > 0 && (
            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800 border border-red-200">
              {notifications.notifications.nb_reponses_recues} nouvelle{notifications.notifications.nb_reponses_recues > 1 ? 's' : ''} réponse{notifications.notifications.nb_reponses_recues > 1 ? 's' : ''}
            </span>
          )}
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
            {/* Tri : demandes récentes en premier, puis par statut */}
            {conges
              .sort((a, b) => {
                // Prioriser les demandes récemment mises à jour
                const dateA = new Date(a.updatedAt || a.createdAt).getTime()
                const dateB = new Date(b.updatedAt || b.createdAt).getTime()
                return dateB - dateA
              })
              .map(conge => {
                // Identifier si la demande a des commentaires récents (dernières 72h)
                const heures_depuis_maj = conge.updatedAt 
                  ? (new Date().getTime() - new Date(conge.updatedAt).getTime()) / (1000 * 60 * 60)
                  : 999
                const nouveaux_commentaires = heures_depuis_maj <= 72 && (conge.commentaireManager || conge.commentaireRH)
                
                return (
              <div 
                key={conge.id} 
                className={`border rounded-lg p-4 hover:bg-gray-50 transition-colors ${
                  nouveaux_commentaires ? 'border-blue-300 bg-blue-50' : 'border-gray-200'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <h4 className="font-medium text-gray-900">{conge.typeConge}</h4>
                      {getBadgeStatut(conge.statut)}
                      {nouveaux_commentaires && (
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800 border border-red-200">
                          Nouveau
                        </span>
                      )}
                      <span className="text-sm text-gray-600">
                        {conge.nbJours} jour{conge.nbJours > 1 ? 's' : ''}
                      </span>
                    </div>
                    
                    <p className="text-sm text-gray-700 mb-2">
                      Du {formaterDate(conge.dateDebut)} au {formaterDate(conge.dateFin)}
                    </p>
                    
                    {conge.motif && (
                      <p className="text-sm text-gray-600 mb-2">
                        <span className="font-medium">Motif:</span> {conge.motif}
                      </p>
                    )}
                    
                    <div className="text-xs text-gray-500">
                      Demandé le {formaterDate(conge.createdAt)}
                      {conge.valideParManager && (
                        <span className="ml-2">• Validé par {conge.valideParManager.name}</span>
                      )}
                    </div>

                    {/* Commentaires */}
                    {conge.commentaireManager && (
                      <div className="mt-2 p-2 bg-blue-50 rounded text-xs">
                        <span className="font-medium text-blue-800">Manager:</span>
                        <span className="text-blue-700 ml-1">{conge.commentaireManager}</span>
                      </div>
                    )}
                    
                    {conge.commentaireRH && (
                      <div className="mt-2 p-2 bg-green-50 rounded text-xs">
                        <span className="font-medium text-green-800">RH:</span>
                        <span className="text-green-700 ml-1">{conge.commentaireRH}</span>
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="ml-4 flex-shrink-0">
                    {conge.statut === 'EN_ATTENTE' && (
                      <button
                        onClick={() => annulerDemande(conge.id)}
                        className="text-red-600 hover:text-red-800 text-sm font-medium"
                      >
                        Annuler
                      </button>
                    )}
                  </div>
                </div>
              </div>
                )
              })}
          </div>
        )}
      </div>
    </div>
  )
}