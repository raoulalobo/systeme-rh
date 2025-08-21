import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import { authOptions } from '@/lib/auth'
import DashboardLayout from '@/components/DashboardLayout'
import TableauCongesComplet from '@/components/TableauCongesComplet'

/**
 * Page historique complet des congés
 * Affiche tous les congés de l'utilisateur avec filtres, recherche et pagination
 */
export default async function HistoriqueCongesPage() {
  const session = await getServerSession(authOptions)
  
  if (!session || !session.user) {
    redirect('/login')
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* En-tête de la page */}
        <div className="bg-white shadow rounded-lg p-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                Historique des congés
              </h1>
              <p className="text-gray-800">
                Consultez toutes vos demandes de congés avec filtres et recherche
              </p>
            </div>
            <div className="text-right">
              <p className="text-sm text-gray-700">Employé</p>
              <p className="font-medium text-gray-900">{session.user.name}</p>
              <p className="text-sm text-gray-700">Matricule: {session.user.matricule}</p>
            </div>
          </div>
        </div>

        {/* Tableau complet des congés */}
        <TableauCongesComplet userId={session.user.id} />
      </div>
    </DashboardLayout>
  )
}