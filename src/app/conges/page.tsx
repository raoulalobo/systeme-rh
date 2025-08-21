import { Metadata } from 'next'
import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import { authOptions } from '@/lib/auth'
import DashboardLayout from '@/components/DashboardLayout'
import DemandeCongeForm from '@/components/DemandeCongeForm'
import HistoriqueCongesRecent from '@/components/HistoriqueCongesRecent'

/**
 * Métadonnées de la page congés employé
 */
export const metadata: Metadata = {
  title: 'Gestion des Congés | Système RH',
  description: 'Demande de congés et consultation de l\'historique'
}

/**
 * Page de gestion des congés pour les employés
 * Permet de faire des demandes et consulter l'historique
 */
export default async function CongesPage() {
  // Vérification de l'authentification
  const session = await getServerSession(authOptions)

  if (!session || !session.user) {
    redirect('/auth/signin')
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="bg-white shadow rounded-lg p-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-semibold text-gray-900">
                Gestion des Congés
              </h1>
              <p className="mt-1 text-sm text-gray-700">
                Demandez vos congés et consultez l'historique de vos demandes
              </p>
            </div>
            <div className="text-right">
              <p className="text-sm font-medium text-gray-900">
                {session.user.name}
              </p>
              <p className="text-sm text-gray-700">
                Employé
              </p>
            </div>
          </div>
        </div>

        {/* Contenu principal */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Colonne gauche : Formulaire de demande */}
          <div className="space-y-6">
            <DemandeCongeForm />
          </div>

          {/* Colonne droite : Historique récent */}
          <div className="bg-white shadow rounded-lg p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              Historique récent
            </h3>
            <HistoriqueCongesRecent userId={session.user.id} />
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}