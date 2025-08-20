'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import Link from 'next/link'

/**
 * Interface pour les données des notifications de congés
 */
interface NotificationsConges {
  nb_reponses_recues: number
  nb_avec_commentaires: number
  derniere_verification: string
}

interface DemandeConge {
  id: string
  typeConge: string
  dateDebut: string
  dateFin: string
  nbJours: number
  statut: string
  createdAt: string
  updatedAt: string
  commentaireManager?: string
  commentaireRH?: string
  valideParManager?: { name: string }
  valideParRH?: { name: string }
  recentement_mise_a_jour: boolean
}

interface ApiResponse {
  notifications: NotificationsConges
  statistiques: {
    total: number
    enAttente: number
    valideManager: number
    valideRH: number
    rejete: number
    annule: number
  }
  demandes: DemandeConge[]
}

/**
 * Composant d'affichage des congés sur le dashboard principal
 * Montre les demandes en cours et les notifications de réponses reçues
 */
export default function DashboardConges() {
  const { data: session } = useSession()
  const [data, setData] = useState<ApiResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  /**
   * Récupère les notifications et demandes de congés
   */
  const fetchNotifications = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/conges/notifications')
      
      if (response.ok) {
        const result = await response.json()
        setData(result)
      } else {
        const errorData = await response.json()
        setError(errorData.error || 'Erreur lors de la récupération des notifications')
      }
    } catch (error) {
      console.error('Erreur récupération notifications congés:', error)
      setError('Erreur de connexion')
    } finally {
      setLoading(false)
    }
  }

  // Charger les données au montage
  useEffect(() => {
    if (session?.user?.id) {
      fetchNotifications()
    }
  }, [session])

  /**
   * Retourne le badge de statut avec couleur
   */
  const getBadgeStatut = (statut: string) => {
    const configs = {
      'EN_ATTENTE': { label: 'En attente', color: 'bg-orange-100 text-orange-800 border-orange-200' },
      'VALIDE_MANAGER': { label: 'Validé Manager', color: 'bg-blue-100 text-blue-800 border-blue-200' },
      'VALIDE_RH': { label: 'Validé RH', color: 'bg-green-100 text-green-800 border-green-200' },
      'REJETE': { label: 'Rejeté', color: 'bg-red-100 text-red-800 border-red-200' },
      'ANNULE': { label: 'Annulé', color: 'bg-gray-100 text-gray-800 border-gray-200' }
    }

    const config = configs[statut] || { label: statut, color: 'bg-gray-100 text-gray-800 border-gray-200' }

    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${config.color}`}>
        {config.label}
      </span>
    )
  }

  /**
   * Formate une date pour l'affichage
   */
  const formaterDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'short'
    })
  }

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-md border border-gray-200 p-6">
        <div className="animate-pulse">
          <div className="h-5 bg-gray-200 rounded w-1/3 mb-4"></div>
          <div className="space-y-3">
            {[1, 2].map(i => (
              <div key={i} className="h-16 bg-gray-100 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-white rounded-lg shadow-md border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Mes Congés</h3>
        <div className="bg-red-50 border border-red-200 rounded-md p-3">
          <p className="text-sm text-red-800">{error}</p>
        </div>
      </div>
    )
  }

  if (!data) {
    return null
  }

  const { notifications, statistiques, demandes } = data

  // Filtrer les demandes récentes ou nécessitant attention
  const demandes_importantes = demandes.filter(d => 
    d.statut === 'EN_ATTENTE' || 
    d.statut === 'VALIDE_MANAGER' || 
    d.recentement_mise_a_jour
  ).slice(0, 3) // Limiter à 3 demandes max

  return (
    <div className="bg-white rounded-lg shadow-md border border-gray-200 p-6">
      {/* En-tête avec notifications */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">
          Mes Congés
        </h3>
        
        {/* Badge de notifications si il y a des réponses */}
        {notifications.nb_reponses_recues > 0 && (
          <div className="flex items-center space-x-2">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800 border border-red-200">
              {notifications.nb_reponses_recues} nouvelle{notifications.nb_reponses_recues > 1 ? 's' : ''} réponse{notifications.nb_reponses_recues > 1 ? 's' : ''}
            </span>
          </div>
        )}
      </div>

      {/* Statistiques rapides */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="text-center p-3 bg-orange-50 rounded-lg border border-orange-200">
          <div className="text-xl font-bold text-orange-600 mb-1">
            {statistiques.enAttente}
          </div>
          <div className="text-xs text-orange-800 font-medium">
            En attente
          </div>
        </div>

        <div className="text-center p-3 bg-blue-50 rounded-lg border border-blue-200">
          <div className="text-xl font-bold text-blue-600 mb-1">
            {statistiques.valideManager}
          </div>
          <div className="text-xs text-blue-800 font-medium">
            Validé Manager
          </div>
        </div>

        <div className="text-center p-3 bg-green-50 rounded-lg border border-green-200">
          <div className="text-xl font-bold text-green-600 mb-1">
            {statistiques.valideRH}
          </div>
          <div className="text-xs text-green-800 font-medium">
            Validé RH
          </div>
        </div>
      </div>

      {/* Liste des demandes importantes */}
      {demandes_importantes.length > 0 ? (
        <div className="space-y-3 mb-4">
          {demandes_importantes.map(demande => (
            <div 
              key={demande.id} 
              className={`border rounded-lg p-3 hover:bg-gray-50 transition-colors ${
                demande.recentement_mise_a_jour ? 'border-blue-300 bg-blue-50' : 'border-gray-200'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-3">
                  <span className="font-medium text-gray-900 text-sm">
                    {demande.typeConge}
                  </span>
                  {getBadgeStatut(demande.statut)}
                  {demande.recentement_mise_a_jour && (
                    <span className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium bg-blue-200 text-blue-800">
                      Nouveau
                    </span>
                  )}
                </div>
                <span className="text-xs text-gray-600">
                  {demande.nbJours} jour{demande.nbJours > 1 ? 's' : ''}
                </span>
              </div>
              
              <div className="text-xs text-gray-700 mb-1">
                Du {formaterDate(demande.dateDebut)} au {formaterDate(demande.dateFin)}
              </div>

              {/* Afficher le dernier commentaire si il y en a un */}
              {(demande.commentaireRH || demande.commentaireManager) && (
                <div className="mt-2 p-2 bg-gray-50 rounded text-xs">
                  <span className="font-medium text-gray-800">
                    {demande.commentaireRH ? 'RH' : 'Manager'}:
                  </span>
                  <span className="text-gray-700 ml-1">
                    {(demande.commentaireRH || demande.commentaireManager)?.substring(0, 60)}
                    {(demande.commentaireRH || demande.commentaireManager)?.length > 60 ? '...' : ''}
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-4">
          <p className="text-gray-600 text-sm">Aucune demande en cours</p>
        </div>
      )}

      {/* Lien vers la page complète */}
      <div className="flex justify-between items-center pt-4 border-t border-gray-200">
        <div className="text-xs text-gray-600">
          {demandes.length} demande{demandes.length > 1 ? 's' : ''} au total
        </div>
        <Link
          href="/conges"
          className="inline-flex items-center text-sm font-medium text-blue-600 hover:text-blue-800 transition-colors"
        >
          Voir tout
          <svg className="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </Link>
      </div>
    </div>
  )
}