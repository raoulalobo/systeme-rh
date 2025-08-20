import { Metadata } from 'next'
import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import { authOptions } from '@/lib/auth'
import DashboardLayout from '@/components/DashboardLayout'
import ListeCongesValidation from '@/components/ListeCongesValidation'

/**
 * Métadonnées de la page validations congés
 */
export const metadata: Metadata = {
  title: 'Validation des Congés | Système RH',
  description: 'Validation des demandes de congés par les managers'
}

/**
 * Page de validation des congés pour les managers et administrateurs RH
 * Permet de valider ou rejeter les demandes de congés avec commentaires
 */
export default async function ValidationsCongesPage() {
  // Vérification de l'authentification et des permissions
  const session = await getServerSession(authOptions)

  if (!session || !session.user) {
    redirect('/auth/signin')
  }

  // Vérifier que l'utilisateur a les permissions pour valider des congés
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
                Validation des Congés
              </h1>
              <p className="mt-1 text-sm text-gray-700">
                {userRole === 'MANAGER' 
                  ? 'Validez ou rejetez les demandes de congés de votre équipe'
                  : 'Validez ou rejetez les demandes de congés de tous les employés'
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

        {/* Navigation onglets (pour futures extensions) */}
        <div className="bg-white shadow rounded-lg">
          <div className="border-b border-gray-200">
            <nav className="-mb-px flex">
              <div className="px-6 py-3 border-b-2 border-blue-500 text-sm font-medium text-blue-600">
                Demandes de congés
              </div>
            </nav>
          </div>
          
          {/* Contenu principal : Liste des congés à valider */}
          <div className="p-0">
            <ListeCongesValidation />
          </div>
        </div>

        {/* Aide contextuelle */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="w-5 h-5 text-blue-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-blue-800">
                Comment valider les congés
              </h3>
              <div className="mt-2 text-sm text-blue-700">
                <ul className="list-disc list-inside space-y-1">
                  {userRole === 'MANAGER' ? (
                    <>
                      <li>Seules les demandes "EN_ATTENTE" de votre équipe directe peuvent être validées</li>
                      <li>Après votre validation, les congés passent en "VALIDE_MANAGER" et attendent la validation RH</li>
                      <li>Un commentaire obligatoire doit expliquer votre décision</li>
                      <li>Vous ne pouvez pas traiter les demandes dont la date de début est déjà passée</li>
                    </>
                  ) : (
                    <>
                      <li>Vous pouvez valider toutes les demandes "EN_ATTENTE" et "VALIDE_MANAGER"</li>
                      <li>Votre validation RH rend le congé définitif (statut "VALIDE_RH")</li>
                      <li>Un commentaire obligatoire doit expliquer votre décision</li>
                      <li>Vous pouvez traiter l'historique même après les dates de début</li>
                    </>
                  )}
                  <li>Les rejets sont définitifs et passent immédiatement en statut "REJETE"</li>
                  <li>Utilisez les filtres pour trouver rapidement les demandes à traiter</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}