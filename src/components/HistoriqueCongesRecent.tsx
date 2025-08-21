'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { STATUTS_CONGE, TYPES_CONGE } from '@/lib/validations/conge'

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
  updatedAt?: string
  commentaireManager?: string
  commentaireRH?: string
  valideParManager?: {
    name: string
  }
}

/**
 * Composant d'historique des congés récents (simplifié)
 * Affiche les 5 dernières demandes de congés de l'utilisateur
 * Gère les notifications de nouveaux commentaires
 */

interface HistoriqueCongesRecentProps {
  userId: string
}

export default function HistoriqueCongesRecent({ userId }: HistoriqueCongesRecentProps) {
  const [conges, setConges] = useState<CongeData[]>([])
  const [loading, setLoading] = useState(true)
  const [notifications, setNotifications] = useState<any>(null)
  const router = useRouter()

  // Récupération de l'historique récent au montage du composant
  useEffect(() => {
    const fetchHistoriqueRecent = async () => {
      try {
        const response = await fetch('/api/conges/historique?limit=5')
        if (response.ok) {
          const data = await response.json()
          setConges(data.conges || [])
        }
      } catch (error) {
        console.error('Erreur lors du chargement de l\'historique récent:', error)
      } finally {
        setLoading(false)
      }
    }

    const fetchNotifications = async () => {
      try {
        const response = await fetch('/api/conges/notifications')
        if (response.ok) {
          const data = await response.json()
          
          // Vérifier si le service est en maintenance
          if (data.maintenance) {
            setNotifications({
              maintenance: true,
              message: data.message,
              details: data.details
            })
          } else {
            setNotifications(data)
          }
        }
      } catch (error) {
        console.error('Erreur récupération notifications:', error)
        // En cas d'erreur réseau, aussi afficher maintenance
        setNotifications({
          maintenance: true,
          message: 'Service en maintenance',
          details: 'Les notifications de congés sont temporairement indisponibles.'
        })
      }
    }

    fetchHistoriqueRecent()
    fetchNotifications()
  }, [userId])

  // Fonction pour formater le statut
  const getStatutBadge = (statut: string) => {
    const config = STATUTS_CONGE.find(s => s.value === statut)
    if (!config) return <span className="text-gray-600">{statut}</span>

    const colorClasses = {
      orange: 'bg-orange-100 text-orange-800',
      blue: 'bg-blue-100 text-blue-800', 
      green: 'bg-green-100 text-green-800',
      red: 'bg-red-100 text-red-800',
      gray: 'bg-gray-100 text-gray-800'
    }

    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${colorClasses[config.color as keyof typeof colorClasses] || 'bg-gray-100 text-gray-800'}`}>
        {config.label}
      </span>
    )
  }

  // Fonction pour formater le type de congé
  const getTypeLabel = (type: string) => {
    const typeConfig = TYPES_CONGE.find(t => t.value === type)
    return typeConfig?.label || type
  }

  // Fonction pour formater une date
  const formaterDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('fr-FR')
  }

  if (loading) {
    return (
      <div className="animate-pulse space-y-3">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="h-24 bg-gray-200 rounded"></div>
        ))}
      </div>
    )
  }

  if (conges.length === 0) {
    return (
      <div className="space-y-4">
        <div className="text-center text-gray-700 py-8">
          <p>Aucune demande de congé récente</p>
          <p className="text-sm mt-1">Vos demandes apparaîtront ici</p>
        </div>
        
        {/* Bouton Tout voir */}
        <div className="pt-4 border-t border-gray-200">
          <button
            onClick={() => router.push('/conges/historique')}
            className="w-full flex items-center justify-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
          >
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
            Voir toutes les demandes
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {/* Notifications ou message de maintenance */}
      {notifications && (
        notifications.maintenance ? (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-4">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-yellow-800">
                  {notifications.message}
                </p>
                {notifications.details && (
                  <p className="text-xs text-yellow-700 mt-1">
                    {notifications.details}
                  </p>
                )}
              </div>
            </div>
          </div>
        ) : (
          notifications.notifications?.nb_reponses_recues > 0 && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <svg className="h-5 w-5 text-blue-400" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="ml-3">
                  <p className="text-sm font-medium text-blue-800">
                    {notifications.notifications.nb_reponses_recues} nouvelle{notifications.notifications.nb_reponses_recues > 1 ? 's' : ''} réponse{notifications.notifications.nb_reponses_recues > 1 ? 's' : ''} à vos demandes
                  </p>
                </div>
              </div>
            </div>
          )
        )
      )}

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
              className={`border rounded-lg p-4 hover:bg-gray-50 transition-colors cursor-pointer ${
                nouveaux_commentaires ? 'border-blue-300 bg-blue-50' : 'border-gray-200'
              }`}
              onClick={() => router.push('/conges/historique')}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-2">
                    <h4 className="font-medium text-gray-900">{getTypeLabel(conge.typeConge)}</h4>
                    {getStatutBadge(conge.statut)}
                    {nouveaux_commentaires && (
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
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
                    <p className="text-sm text-gray-600 mb-2 truncate">
                      <span className="font-medium">Motif:</span> {conge.motif}
                    </p>
                  )}
                  
                  <div className="text-xs text-gray-500">
                    Demandé le {formaterDate(conge.createdAt)}
                    {conge.valideParManager && (
                      <span className="ml-2">• Validé par {conge.valideParManager.name}</span>
                    )}
                  </div>

                  {/* Aperçu des commentaires */}
                  {conge.commentaireManager && (
                    <div className="mt-2 p-2 bg-blue-50 rounded text-xs">
                      <span className="font-medium text-blue-800">Manager:</span>
                      <span className="text-blue-700 ml-1 truncate">
                        {conge.commentaireManager.length > 50 
                          ? conge.commentaireManager.substring(0, 50) + '...'
                          : conge.commentaireManager
                        }
                      </span>
                    </div>
                  )}
                  
                  {conge.commentaireRH && (
                    <div className="mt-2 p-2 bg-green-50 rounded text-xs">
                      <span className="font-medium text-green-800">RH:</span>
                      <span className="text-green-700 ml-1 truncate">
                        {conge.commentaireRH.length > 50 
                          ? conge.commentaireRH.substring(0, 50) + '...'
                          : conge.commentaireRH
                        }
                      </span>
                    </div>
                  )}
                </div>

                <div className="ml-4 flex-shrink-0">
                  <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </div>
              </div>
            </div>
          )
        })}
      
      {/* Bouton Tout voir */}
      <div className="pt-4 border-t border-gray-200">
        <button
          onClick={() => router.push('/conges/historique')}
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