import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { validatePointageArrivee } from '@/lib/validations/pointage'
import { getDateDuJourLocale } from '@/lib/date-utils'

/**
 * API pour pointer l'arrivée
 * POST /api/pointage/arrivee
 */
export async function POST(request: NextRequest) {
  try {
    // Vérification de l'authentification
    const session = await getServerSession(authOptions)
    if (!session || !session.user) {
      return NextResponse.json(
        { error: 'Non authentifié' },
        { status: 401 }
      )
    }

    // Récupération et validation des données avec Zod
    const requestData = await request.json()
    const validation = validatePointageArrivee(requestData)
    
    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error },
        { status: 400 }
      )
    }
    
    const { lieuTravail, typeJournee, typeMission } = validation.data

    // Vérification qu'il n'y a pas déjà un pointage pour aujourd'hui
    // Utilisation de la fonction utilitaire pour éviter les problèmes de timezone
    const dateLocale = getDateDuJourLocale()

    const pointageExistant = await prisma.pointage.findFirst({
      where: {
        userId: session.user.id,
        date: dateLocale
      }
    })

    if (pointageExistant) {
      return NextResponse.json(
        { error: 'Pointage d\'arrivée déjà effectué aujourd\'hui' },
        { status:400 }
      )
    }

    // Création du pointage d'arrivée
    const heureActuelle = new Date()
    const pointage = await prisma.pointage.create({
      data: {
        userId: session.user.id,
        date: dateLocale,
        heureDebut: heureActuelle,
        lieuTravail,
        typeJournee, // Valeur sélectionnée par l'utilisateur
        typeMission, // Valeur sélectionnée par l'utilisateur
        statut: 'EN_COURS', // Journée de travail en cours
        // Les autres champs seront calculés au moment du départ
      }
    })

    return NextResponse.json(pointage, { status: 201 })

  } catch (error) {
    console.error('Erreur lors du pointage d\'arrivée:', error)
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    )
  }
}