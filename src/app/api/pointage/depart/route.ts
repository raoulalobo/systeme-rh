import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { calculerPointageServer, toDecimal, validerHeuresServer } from '@/lib/pointage-calculations-server'

/**
 * API pour pointer le départ
 * POST /api/pointage/depart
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

    // Recherche du pointage d'arrivée pour aujourd'hui
    const maintenant = new Date()
    const dateLocale = new Date(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate())

    const pointageExistant = await prisma.pointage.findFirst({
      where: {
        userId: session.user.id,
        date: dateLocale
      }
    })

    // Vérifications
    if (!pointageExistant) {
      return NextResponse.json(
        { error: 'Aucun pointage d\'arrivée trouvé pour aujourd\'hui' },
        { status: 400 }
      )
    }

    if (pointageExistant.heureFin) {
      return NextResponse.json(
        { error: 'Pointage de départ déjà effectué aujourd\'hui' },
        { status: 400 }
      )
    }

    if (!pointageExistant.heureDebut) {
      return NextResponse.json(
        { error: 'Pointage d\'arrivée incomplet' },
        { status: 400 }
      )
    }

    // Enregistrement de l'heure de départ
    const heureActuelle = new Date()
    const heureDebut = new Date(pointageExistant.heureDebut)

    // Validation des heures
    const validation = validerHeuresServer(heureDebut, heureActuelle)
    if (!validation.valid) {
      return NextResponse.json(
        { error: validation.error },
        { status: 400 }
      )
    }

    // Calculs automatiques
    const calculs = calculerPointageServer(heureDebut, heureActuelle)

    // Mise à jour du pointage avec tous les calculs
    const pointageMisAJour = await prisma.pointage.update({
      where: {
        id: pointageExistant.id
      },
      data: {
        heureFin: heureActuelle,
        heuresNormales: toDecimal(calculs.heuresNormales),
        heuresSupplementaires: toDecimal(calculs.heuresSupplementaires),
        retard: calculs.retard,
        statut: 'CLOTURE', // Journée terminée, en attente de validation managériale
      }
    })

    // Réponse avec les détails calculés
    return NextResponse.json({
      ...pointageMisAJour,
      calculs: {
        totalHeures: calculs.totalHeures,
        heuresNormales: calculs.heuresNormales,
        heuresSupplementaires: calculs.heuresSupplementaires,
        retard: calculs.retard,
        minutesRetard: calculs.minutesRetard
      }
    }, { status: 200 })

  } catch (error) {
    console.error('Erreur lors du pointage de départ:', error)
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    )
  }
}