'use client'

import { useSession } from 'next-auth/react'

/**
 * Composant de section profil utilisateur pour le dashboard
 * Affiche les informations principales de l'utilisateur connecté
 */
export default function ProfileSection() {
  const { data: session } = useSession()

  if (!session?.user) {
    return (
      <div className="bg-white border border-gray-200 rounded-lg shadow p-6 animate-pulse">
        <div className="flex items-center space-x-4">
          <div className="w-16 h-16 bg-gray-200 rounded-full"></div>
          <div className="flex-1">
            <div className="h-6 bg-gray-200 rounded mb-2"></div>
            <div className="h-4 bg-gray-200 rounded w-1/2"></div>
          </div>
        </div>
      </div>
    )
  }

  const { user } = session

  // Fonction pour obtenir les initiales
  const getInitials = (name: string): string => {
    return name
      .split(' ')
      .map(word => word.charAt(0))
      .join('')
      .toUpperCase()
      .slice(0, 2)
  }

  // Fonction pour formater le rôle
  const formatRole = (role: string): string => {
    const roleLabels: { [key: string]: string } = {
      'EMPLOYE': 'Employé',
      'MANAGER': 'Manager',
      'ADMIN_RH': 'Administrateur RH',
      'ADMIN': 'Administrateur'
    }
    return roleLabels[role] || role
  }

  // Fonction pour formater la date d'embauche
  const formatDateEmbauche = (dateEmbauche: string | Date | null): string => {
    if (!dateEmbauche) return 'Non définie'
    const date = new Date(dateEmbauche)
    return date.toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    })
  }

  // Fonction pour calculer l'ancienneté
  const calculateAnciennete = (dateEmbauche: string | Date | null): string => {
    if (!dateEmbauche) return 'Non définie'
    
    const embauche = new Date(dateEmbauche)
    const maintenant = new Date()
    const diffTime = maintenant.getTime() - embauche.getTime()
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    
    const years = Math.floor(diffDays / 365)
    const months = Math.floor((diffDays % 365) / 30)
    
    if (years === 0) {
      return months <= 1 ? '1 mois' : `${months} mois`
    } else {
      return years === 1 ? '1 an' : `${years} ans`
    }
  }

  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow p-6 h-full">
      <h3 className="text-lg font-semibold text-gray-900 mb-6">
        Élément de profil de l'user
      </h3>

      {/* Avatar et informations principales */}
      <div className="flex items-start space-x-6 mb-8">
        {/* Avatar */}
        <div className="flex-shrink-0">
          <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center border-4 border-blue-200">
            <span className="text-2xl font-bold text-blue-700">
              {getInitials(user.name || 'U')}
            </span>
          </div>
        </div>

        {/* Informations de base */}
        <div className="flex-1">
          <h2 className="text-2xl font-bold text-gray-900 mb-1">
            {user.name}
          </h2>
          <p className="text-lg text-blue-600 font-medium mb-2">
            {formatRole(user.role)}
          </p>
          <div className="space-y-1 text-sm text-gray-600">
            <p>
              <span className="font-medium">Email:</span> {user.email}
            </p>
            <p>
              <span className="font-medium">Matricule:</span> {user.matricule || 'Non défini'}
            </p>
          </div>
        </div>
      </div>

      {/* Informations détaillées */}
      <div className="grid grid-cols-1 gap-6">
        {/* Informations de carrière */}
        <div className="bg-gray-50 rounded-lg p-4">
          <h4 className="text-sm font-semibold text-gray-900 mb-3 uppercase tracking-wide">
            Informations de carrière
          </h4>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-600">Date d'embauche:</span>
              <span className="text-gray-900 font-medium">
                {formatDateEmbauche(user.dateEmbauche)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Ancienneté:</span>
              <span className="text-gray-900 font-medium">
                {calculateAnciennete(user.dateEmbauche)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Statut:</span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                Actif
              </span>
            </div>
          </div>
        </div>

        {/* Informations hiérarchiques */}
        {(user.managerId || user.role === 'MANAGER') && (
          <div className="bg-blue-50 rounded-lg p-4">
            <h4 className="text-sm font-semibold text-gray-900 mb-3 uppercase tracking-wide">
              Hiérarchie
            </h4>
            <div className="space-y-2 text-sm">
              {user.managerId && (
                <div className="flex justify-between">
                  <span className="text-gray-600">Manager:</span>
                  <span className="text-gray-900 font-medium">
                    {/* Le nom du manager sera affiché si disponible */}
                    Voir données manager
                  </span>
                </div>
              )}
              {user.role === 'MANAGER' && (
                <div className="flex justify-between">
                  <span className="text-gray-600">Équipe:</span>
                  <span className="text-gray-900 font-medium">
                    {/* Nombre d'employés gérés */}
                    Manager d'équipe
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Actions rapides de profil */}
        <div className="border-t pt-4 mt-4">
          <h4 className="text-sm font-semibold text-gray-900 mb-3 uppercase tracking-wide">
            Actions
          </h4>
          <div className="flex flex-col space-y-2">
            <button className="text-left text-sm text-blue-600 hover:text-blue-800 font-medium">
              🔧 Modifier mon profil
            </button>
            <button className="text-left text-sm text-blue-600 hover:text-blue-800 font-medium">
              🔐 Changer mot de passe
            </button>
            <button className="text-left text-sm text-blue-600 hover:text-blue-800 font-medium">
              📋 Mes préférences
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}