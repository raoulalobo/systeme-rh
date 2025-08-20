import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

/**
 * API pour récupérer l'historique des pointages
 * GET /api/pointage/historique
 * Retourne les 7 derniers jours de pointages de l'utilisateur connecté
 */
export async function GET(request: NextRequest) {
  try {
    // Vérification de l'authentification
    const session = await getServerSession(authOptions)
    if (!session || !session.user) {
      return NextResponse.json(
        { error: 'Non authentifié' },
        { status: 401 }
      )
    }

    // Calcul de la date d'il y a 7 jours
    const maintenant = new Date()
    const il_y_a_7_jours = new Date()
    il_y_a_7_jours.setDate(maintenant.getDate() - 7)

    // Récupération des pointages des 7 derniers jours
    const pointages = await prisma.pointage.findMany({
      where: {
        userId: session.user.id,
        date: {
          gte: il_y_a_7_jours,
          lte: maintenant
        }
      },
      orderBy: {
        date: 'desc' // Les plus récents en premier
      }
    })

    return NextResponse.json(pointages, { status: 200 })

  } catch (error) {
    console.error('Erreur lors de la récupération de l\'historique:', error)
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    )
  }
}