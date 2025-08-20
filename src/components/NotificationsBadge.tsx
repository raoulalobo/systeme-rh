'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'

/**
 * Interface pour les notifications
 */
interface NotificationData {
  nb_reponses_recues: number
  nb_avec_commentaires: number
  derniere_verification: string
}

/**
 * Composant badge de notifications pour la navbar
 * Affiche le nombre de réponses reçues pour les demandes de congé
 */
export default function NotificationsBadge() {
  const { data: session } = useSession()
  const [notifications, setNotifications] = useState<NotificationData | null>(null)
  const [loading, setLoading] = useState(false)

  /**
   * Récupère les notifications de congés
   */
  const fetchNotifications = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/conges/notifications')
      
      if (response.ok) {
        const data = await response.json()
        setNotifications(data.notifications)
      }
    } catch (error) {
      console.error('Erreur récupération notifications badge:', error)
    } finally {
      setLoading(false)
    }
  }

  /**
   * Marque les notifications comme lues
   */
  const marquerCommeLues = async () => {
    try {
      await fetch('/api/conges/notifications', {
        method: 'POST'
      })
      // Recharger les notifications après marquage
      fetchNotifications()
    } catch (error) {
      console.error('Erreur marquage notifications:', error)
    }
  }

  // Charger les notifications au montage et périodiquement
  useEffect(() => {
    if (session?.user?.id && session.user.role === 'EMPLOYE') {
      fetchNotifications()
      
      // Recharger toutes les 5 minutes
      const interval = setInterval(fetchNotifications, 5 * 60 * 1000)
      return () => clearInterval(interval)
    }
  }, [session])

  // Ne pas afficher le badge pour les rôles autres qu'EMPLOYE
  if (!session?.user || session.user.role !== 'EMPLOYE') {
    return null
  }

  // Ne pas afficher si pas de notifications ou en cours de chargement
  if (loading || !notifications || notifications.nb_reponses_recues === 0) {
    return null
  }

  return (
    <div className="relative">
      {/* Badge de notification */}
      <button
        onClick={marquerCommeLues}
        title={`${notifications.nb_reponses_recues} nouvelle${notifications.nb_reponses_recues > 1 ? 's' : ''} réponse${notifications.nb_reponses_recues > 1 ? 's' : ''} à vos demandes de congé`}
        className="relative inline-flex items-center justify-center w-8 h-8 text-gray-500 hover:text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 rounded-full transition-colors"
      >
        {/* Icône cloche */}
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-4 4v-4zm-5-11c0-1.1.9-2 2-2s2 .9 2 2v1h1c.6 0 1 .4 1 1v8c0 .6-.4 1-1 1H9c-.6 0-1-.4-1-1V8c0-.6.4-1 1-1h1V6z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.73 21a2 2 0 01-3.46 0" />
        </svg>
        
        {/* Badge rouge avec le nombre */}
        <span className="absolute -top-2 -right-2 inline-flex items-center justify-center px-2 py-1 text-xs font-bold leading-none text-white transform translate-x-1/2 -translate-y-1/2 bg-red-600 rounded-full min-w-[1.5rem] h-6">
          {notifications.nb_reponses_recues > 9 ? '9+' : notifications.nb_reponses_recues}
        </span>
      </button>

      {/* Tooltip optionnel (peut être amélioré avec une librairie) */}
      <div className="sr-only">
        {notifications.nb_reponses_recues} nouvelle{notifications.nb_reponses_recues > 1 ? 's' : ''} réponse{notifications.nb_reponses_recues > 1 ? 's' : ''} à vos demandes de congé
      </div>
    </div>
  )
}