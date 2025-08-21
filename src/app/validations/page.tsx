import { Metadata } from 'next'
import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import { authOptions } from '@/lib/auth'
import DashboardLayout from '@/components/DashboardLayout'
import SectionAnalyticsPointages from '@/components/SectionAnalyticsPointages'
import Link from 'next/link'

/**
 * Métadonnées de la page validations
 */
export const metadata: Metadata = {
  title: 'Module Validations | Système RH',
  description: 'Validation des pointages et congés par les managers'
}

/**
 * Page d'accueil du module Validations
 * Centre d'accès pour les validations pointages et congés
 */
export default async function ValidationsPage() {
  // Vérification de l'authentification et des permissions
  const session = await getServerSession(authOptions)

  if (!session || !session.user) {
    redirect('/auth/signin')
  }

  // Vérifier que l'utilisateur a les permissions pour valider
  const userRole = session.user.role
  if (!['MANAGER', 'ADMIN_RH', 'ADMIN'].includes(userRole)) {
    redirect('/dashboard')
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="bg-white shadow rounded-lg p-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-semibold text-gray-900">
                Module Validations
              </h1>
              <p className="mt-1 text-sm text-gray-700">
                {userRole === 'MANAGER' 
                  ? 'Validez les pointages et congés de votre équipe'
                  : 'Validez les pointages et congés de tous les employés'
                }
              </p>
            </div>
            <div className="text-right">
              <p className="text-sm font-medium text-gray-900">
                {session.user.name}
              </p>
              <p className="text-sm text-gray-700">
                {userRole === 'MANAGER' ? 'Manager' : userRole === 'ADMIN_RH' ? 'Administrateur RH' : 'Administrateur'}
              </p>
            </div>
          </div>
        </div>

        {/* Modules de validation disponibles */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Module Validation Pointages */}
          <div className="bg-white shadow rounded-lg border border-gray-200 hover:shadow-lg transition-shadow">
            <div className="p-6">
              <div className="flex items-center mb-4">
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mr-4">
                  <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">
                    Validation Pointages
                  </h3>
                  <p className="text-sm text-gray-600">
                    Validez les pointages d'équipe
                  </p>
                </div>
              </div>
              
              <p className="text-gray-700 mb-4">
                Consultez et validez les pointages clôturés de {userRole === 'MANAGER' ? 'votre équipe' : 'tous les employés'}. 
                Contrôlez les heures travaillées, heures supplémentaires et validez pour le calcul de paie.
              </p>
              
              <div className="flex items-center justify-between">
                <div className="text-sm text-gray-600">
                  Pointages en attente de validation
                </div>
                <Link
                  href="/validations/pointages"
                  className="inline-flex items-center px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700 transition-colors"
                >
                  Accéder
                  <svg className="w-4 h-4 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </Link>
              </div>
            </div>
          </div>

          {/* Module Validation Congés */}
          <div className="bg-white shadow rounded-lg border border-gray-200 hover:shadow-lg transition-shadow">
            <div className="p-6">
              <div className="flex items-center mb-4">
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mr-4">
                  <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">
                    Validation Congés
                  </h3>
                  <p className="text-sm text-gray-600">
                    Validez les demandes de congés
                  </p>
                </div>
              </div>
              
              <p className="text-gray-700 mb-4">
                Consultez et validez les demandes de congés de {userRole === 'MANAGER' ? 'votre équipe' : 'tous les employés'}. 
                Vérifiez la disponibilité, les soldes et accordez ou refusez les demandes.
              </p>
              
              <div className="flex items-center justify-between">
                <div className="text-sm text-gray-600">
                  Demandes en attente de validation
                </div>
                <Link
                  href="/validations/conges"
                  className="inline-flex items-center px-4 py-2 bg-green-600 text-white text-sm font-medium rounded-md hover:bg-green-700 transition-colors"
                >
                  Accéder
                  <svg className="w-4 h-4 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Statistiques rapides */}
        <div className="bg-white shadow rounded-lg p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Aperçu des validations
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            
            <div className="text-center p-4 bg-orange-50 rounded-lg border border-orange-200">
              <div className="text-2xl font-bold text-orange-600 mb-1">
                ?
              </div>
              <div className="text-sm text-orange-800 font-medium">
                Pointages en attente
              </div>
              <div className="text-xs text-orange-600 mt-1">
                Nécessitent validation
              </div>
            </div>

            <div className="text-center p-4 bg-yellow-50 rounded-lg border border-yellow-200">
              <div className="text-2xl font-bold text-yellow-600 mb-1">
                ?
              </div>
              <div className="text-sm text-yellow-800 font-medium">
                Congés en attente
              </div>
              <div className="text-xs text-yellow-600 mt-1">
                Nécessitent validation
              </div>
            </div>

            <div className="text-center p-4 bg-blue-50 rounded-lg border border-blue-200">
              <div className="text-2xl font-bold text-blue-600 mb-1">
                ?
              </div>
              <div className="text-sm text-blue-800 font-medium">
                Validés cette semaine
              </div>
              <div className="text-xs text-blue-600 mt-1">
                Pointages + Congés
              </div>
            </div>

            <div className="text-center p-4 bg-green-50 rounded-lg border border-green-200">
              <div className="text-2xl font-bold text-green-600 mb-1">
                {userRole === 'MANAGER' ? 'Équipe' : 'Tous'}
              </div>
              <div className="text-sm text-green-800 font-medium">
                Périmètre de validation
              </div>
              <div className="text-xs text-green-600 mt-1">
                Votre niveau d'accès
              </div>
            </div>
          </div>
        </div>

        {/* Section Analytics des Pointages */}
        <SectionAnalyticsPointages userRole={userRole} />

        {/* Instructions */}
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Guide des validations
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            <div>
              <h4 className="font-medium text-gray-900 mb-2">Validation Pointages</h4>
              <ul className="text-sm text-gray-700 space-y-1 list-disc list-inside">
                <li>Les pointages clôturés (statut CLOTURE) peuvent être validés</li>
                <li>Vérifiez les heures travaillées et heures supplémentaires</li>
                <li>Un commentaire est obligatoire pour chaque validation/rejet</li>
                <li>Les pointages validés ne peuvent plus être modifiés</li>
              </ul>
            </div>

            <div>
              <h4 className="font-medium text-gray-900 mb-2">Validation Congés</h4>
              <ul className="text-sm text-gray-700 space-y-1 list-disc list-inside">
                <li>Les demandes "EN_ATTENTE" peuvent être validées par les managers</li>
                <li>Les demandes validées manager passent ensuite en validation RH</li>
                <li>Vérifiez les soldes de congés et la cohérence des dates</li>
                <li>Les rejets sont définitifs et notifiés à l'employé</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}