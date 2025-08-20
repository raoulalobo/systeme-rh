import { Metadata } from 'next'
import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import { authOptions } from '@/lib/auth'
import DashboardLayout from '@/components/DashboardLayout'
import ValidationPointagesOnglets from '@/components/ValidationPointagesOnglets'

/**
 * Métadonnées de la page validations pointages
 */
export const metadata: Metadata = {
  title: 'Validation des Pointages | Système RH',
  description: 'Validation des pointages par les managers et administrateurs RH'
}

/**
 * Page de validation des pointages pour les managers et administrateurs RH
 * Permet de valider ou rejeter les pointages avec commentaires
 */
export default async function ValidationsPointagesPage() {
  // Vérification de l'authentification et des permissions
  const session = await getServerSession(authOptions)

  if (!session || !session.user) {
    redirect('/auth/signin')
  }

  // Vérifier que l'utilisateur a les permissions pour valider des pointages
  const userRole = session.user.role
  if (!['MANAGER', 'ADMIN_RH', 'ADMIN'].includes(userRole)) {
    redirect('/dashboard')
  }

  return (
    <DashboardLayout>
      <ValidationPointagesOnglets userRole={userRole} />
    </DashboardLayout>
  )
}