import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import { authOptions } from '@/lib/auth'
import DashboardLayout from '@/components/DashboardLayout'
import DashboardConges from '@/components/DashboardConges'
import { getDashboardStats } from '@/lib/prisma'

export default async function DashboardPage() {
  const session = await getServerSession(authOptions)
  
  if (!session || !session.user) {
    redirect('/login')
  }

  const { user } = session
  const isManager = user.role === 'MANAGER'
  const isAdminRH = user.role === 'ADMIN_RH' || user.role === 'ADMIN'

  const stats = await getDashboardStats(
    user.id,
    isManager,
    isAdminRH
  )

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="bg-white shadow rounded-lg p-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                Tableau de bord
              </h1>
              <p className="text-gray-800">
                Bienvenue, {user.name} - {user.role.replace('_', ' ')}
              </p>
            </div>
            <div className="text-right">
              <p className="text-sm text-gray-700">Matricule</p>
              <p className="font-medium text-gray-900">{user.matricule || 'Non défini'}</p>
              {/* Debug temporaire */}
              <p className="text-xs text-gray-700">Debug: {JSON.stringify(user)}</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white border border-gray-200 rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                  <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-800">Heures ce mois</p>
                <p className="text-2xl font-bold text-gray-900">{stats.totalHeures}h</p>
              </div>
            </div>
          </div>

          <div className="bg-white border border-gray-200 rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-orange-100 rounded-lg flex items-center justify-center">
                  <svg className="w-5 h-5 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-800">Heures sup</p>
                <p className="text-2xl font-bold text-gray-900">{stats.totalHeuresSupplementaires}h</p>
              </div>
            </div>
          </div>

          <div className="bg-white border border-gray-200 rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-red-100 rounded-lg flex items-center justify-center">
                  <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
                  </svg>
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-800">Retards</p>
                <p className="text-2xl font-bold text-gray-900">{stats.retards}</p>
              </div>
            </div>
          </div>

          <div className="bg-white border border-gray-200 rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-yellow-100 rounded-lg flex items-center justify-center">
                  <svg className="w-5 h-5 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-800">Congés en attente</p>
                <p className="text-2xl font-bold text-gray-900">{stats.congesEnAttente}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Section Congés - Visible pour tous les employés */}
          {user.role === 'EMPLOYE' && <DashboardConges />}
          
          <div className="bg-white border border-gray-200 rounded-lg shadow p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Actions rapides</h3>
            <div className="space-y-3">
              <a href="/pointage" className="w-full text-center block px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">
                📝 Nouveau pointage
              </a>
              <a href="/conges" className="w-full text-center block px-4 py-2 bg-gray-200 text-gray-900 rounded-md hover:bg-gray-300">
                🏖️ Demander un congé
              </a>
              <a href="/recapitulatifs" className="w-full text-center block px-4 py-2 bg-gray-200 text-gray-900 rounded-md hover:bg-gray-300">
                📊 Mes récapitulatifs
              </a>
            </div>
          </div>

          {(isManager || isAdminRH) && (
            <div className="bg-white border border-gray-200 rounded-lg shadow p-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                {isAdminRH ? 'Gestion RH' : 'Gestion d\'équipe'}
              </h3>
              <div className="space-y-3">
                {isManager && (
                  <>
                    <a href="/validations/pointages" className="w-full text-center block px-4 py-2 bg-yellow-600 text-white rounded-md hover:bg-yellow-700">
                      ✅ Valider pointages équipe
                    </a>
                    <a href="/validations/conges" className="w-full text-center block px-4 py-2 bg-yellow-600 text-white rounded-md hover:bg-yellow-700">
                      📅 Valider congés équipe
                    </a>
                  </>
                )}
                {isAdminRH && (
                  <>
                    <a href="/employes" className="w-full text-center block px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700">
                      👥 Gestion employés
                    </a>
                    <a href="/dashboard/bi" className="w-full text-center block px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700">
                      📈 Dashboard BI
                    </a>
                    <a href="/exports" className="w-full text-center block px-4 py-2 bg-gray-200 text-gray-900 rounded-md hover:bg-gray-300">
                      💾 Exports Sage
                    </a>
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="bg-white border border-gray-200 rounded-lg shadow p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Dernières activités</h3>
          <div className="space-y-3">
            <div className="flex items-center p-3 bg-gray-50 rounded-lg">
              <div className="w-2 h-2 bg-green-400 rounded-full mr-3"></div>
              <span className="text-sm text-gray-800">
                Pointage validé pour le {new Date().toLocaleDateString('fr-FR')}
              </span>
            </div>
            <div className="flex items-center p-3 bg-gray-50 rounded-lg">
              <div className="w-2 h-2 bg-blue-400 rounded-full mr-3"></div>
              <span className="text-sm text-gray-800">
                {stats.pointagesMois} pointages ce mois
              </span>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}