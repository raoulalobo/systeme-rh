import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import { authOptions } from '@/lib/auth'
import DashboardLayout from '@/components/DashboardLayout'
import PointageInterface from '@/components/PointageInterface'
import HistoriquePointages from '@/components/HistoriquePointages'
import { prisma } from '@/lib/prisma'
import { getDateDuJourLocale } from '@/lib/date-utils'

/**
 * Page de pointage - Interface de badgeage en temps réel
 * Les employés pointent leur arrivée et départ via cette interface
 */
export default async function PointagePage() {
  const session = await getServerSession(authOptions)
  
  if (!session || !session.user) {
    redirect('/login')
  }

  // Récupération du pointage du jour si il existe
  // Utilisation de la fonction utilitaire pour éviter les problèmes de timezone
  const dateLocale = getDateDuJourLocale()
  
  const pointageDuJour = await prisma.pointage.findFirst({
    where: {
      userId: session.user.id,
      date: dateLocale
    }
  })

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* En-tête de la page */}
        <div className="bg-white shadow rounded-lg p-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                Pointage
              </h1>
              <p className="text-gray-800">
                Badgeage d'arrivée et de départ - {new Date().toLocaleDateString('fr-FR', { 
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                })}
              </p>
            </div>
            <div className="text-right">
              <p className="text-sm text-gray-700">Employé</p>
              <p className="font-medium text-gray-900">{session.user.name}</p>
              <p className="text-sm text-gray-700">Matricule: {session.user.matricule}</p>
            </div>
          </div>
        </div>

        {/* Layout en 2 colonnes */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Colonne gauche : Interface de pointage */}
          <div>
            <PointageInterface 
              pointageExistant={pointageDuJour}
              userId={session.user.id}
            />
          </div>
          
          {/* Colonne droite : Historique récent */}
          <div className="bg-white shadow rounded-lg p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              Historique récent
            </h3>
            <HistoriquePointages userId={session.user.id} />
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}