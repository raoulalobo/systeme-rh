import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import { authOptions } from '@/lib/auth'
import DashboardLayout from '@/components/DashboardLayout'
import ProfileSection from '@/components/ProfileSection'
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
        {/* En-tête avec titre et sous-titre */}
        <div className="bg-white shadow rounded-lg p-6">
          <div className="text-center">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Tableau de Bord
            </h1>
            <p className="text-lg text-gray-600">
              Vue d'ensemble de vos activités et statistiques
            </p>
          </div>
        </div>

        {/* Layout principal: Profil (2/3) + Statistiques (1/3) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Section Profil (prend 2 colonnes sur 3) */}
          <div className="lg:col-span-2">
            <ProfileSection />
          </div>

          {/* Section Statistiques (prend 1 colonne sur 3) */}
          <div className="space-y-4">
            {/* Heures de travail sur 30 derniers jours */}
            <div className="bg-white border border-gray-200 rounded-lg shadow p-4">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                    <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                </div>
                <div className="ml-3 flex-1">
                  <p className="text-sm font-medium text-gray-600">Nbre d'heure de travail</p>
                  <p className="text-sm text-gray-500">sur les 30 derniers jours</p>
                  <p className="text-xl font-bold text-gray-900 mt-1">{stats.totalHeures}h</p>
                </div>
              </div>
            </div>

            {/* Heures supplémentaires sur 30 derniers jours */}
            <div className="bg-white border border-gray-200 rounded-lg shadow p-4">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                    <svg className="w-6 h-6 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                  </div>
                </div>
                <div className="ml-3 flex-1">
                  <p className="text-sm font-medium text-gray-600">Nbre d'heure de supp</p>
                  <p className="text-sm text-gray-500">sur les 30 derniers jours</p>
                  <p className="text-xl font-bold text-orange-600 mt-1">{stats.totalHeuresSupplementaires}h</p>
                </div>
              </div>
            </div>

            {/* Heures de retards sur 30 derniers jours */}
            <div className="bg-white border border-gray-200 rounded-lg shadow p-4">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
                    <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
                    </svg>
                  </div>
                </div>
                <div className="ml-3 flex-1">
                  <p className="text-sm font-medium text-gray-600">Nbre d'heure de retards</p>
                  <p className="text-sm text-gray-500">sur les 30 derniers jours</p>
                  <p className="text-xl font-bold text-red-600 mt-1">{stats.heuresRetard}h</p>
                </div>
              </div>
            </div>

            {/* Congés restant */}
            <div className="bg-white border border-gray-200 rounded-lg shadow p-4">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                    <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                </div>
                <div className="ml-3 flex-1">
                  <p className="text-sm font-medium text-gray-600">Nbre d'heure de congés</p>
                  <p className="text-sm text-gray-500">restant</p>
                  <p className="text-xl font-bold text-green-600 mt-1">
                    {isManager || isAdminRH ? 'N/A' : `${stats.joursCongesRestant} jours`}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}