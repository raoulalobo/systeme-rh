import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import { authOptions } from '@/lib/auth'

/**
 * Page d'accueil du système RH
 * Redirection automatique selon l'état d'authentification
 */
export default async function HomePage() {
  // Vérification de la session utilisateur
  const session = await getServerSession(authOptions)

  // Redirection selon l'état d'authentification
  if (session?.user) {
    // Utilisateur connecté : redirection vers le dashboard
    redirect('/dashboard')
  } else {
    // Utilisateur non connecté : redirection vers la page de login
    redirect('/login')
  }
}
