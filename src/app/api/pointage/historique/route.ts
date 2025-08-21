import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

/**
 * API Route pour récupérer l'historique des pointages avec calculs dynamiques
 * GET /api/pointage/historique
 * Calcule en temps réel les durées pour les pointages EN_COURS
 */

interface PointageWithCalculs {
  id: string
  date: Date
  heureDebut: Date
  heureFin: Date | null
  statut: string
  lieuTravail: string
  typeJournee: string
  typeMission: string
  description?: string | null
  dureeMinutes: number | null
  heuresNormales: number | null
  heuresSupplementaires: number | null
  heuresRecuperation: number | null
  retard: boolean
  // Calculs dynamiques
  dureeMinutesCalculee?: number
  heuresNormalesCalculees?: number
  heuresSupplementairesCalculees?: number
  heuresRecuperationCalculees?: number
  enCours?: boolean
}

// Fonction pour calculer la durée en temps réel
function calculerDureeEnTempsReel(heureDebut: Date, heureFin: Date | null, lieuTravail: string): {
  dureeMinutes: number
  heuresNormales: number
  heuresSupplementaires: number
  heuresRecuperation: number
} {
  const maintenant = heureFin || new Date()
  const dureeMs = maintenant.getTime() - heureDebut.getTime()
  const dureeMinutes = Math.max(0, Math.round(dureeMs / (1000 * 60)))
  
  const heuresDecimales = dureeMinutes / 60
  
  const heuresNormales = Math.min(10, heuresDecimales)
  const heuresSupplementaires = Math.max(0, heuresDecimales - 10)
  
  // Heures de récupération pour travail en mer (40% du temps travaillé)
  const heuresRecuperation = lieuTravail === 'MER' ? Math.round(heuresDecimales * 0.4 * 100) / 100 : 0
  
  return {
    dureeMinutes,
    heuresNormales: Math.round(heuresNormales * 100) / 100,
    heuresSupplementaires: Math.round(heuresSupplementaires * 100) / 100,
    heuresRecuperation
  }
}

export async function GET(request: NextRequest) {
  try {
    // Vérification de l'authentification
    const session = await getServerSession(authOptions)
    if (!session || !session.user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
    }

    const userId = session.user.id
    const url = new URL(request.url)
    const limit = parseInt(url.searchParams.get('limit') || '30')
    const page = parseInt(url.searchParams.get('page') || '1')
    const offset = (page - 1) * limit
    const dateDebut = url.searchParams.get('dateDebut')
    const dateFin = url.searchParams.get('dateFin')
    const statut = url.searchParams.get('statut')
    const lieuTravail = url.searchParams.get('lieuTravail')

    // Construction des filtres de date (par défaut 7 derniers jours)
    const maintenant = new Date()
    const defautDateDebut = new Date()
    defautDateDebut.setDate(maintenant.getDate() - 7)

    const whereClause: any = {
      userId: userId,
      date: {
        gte: dateDebut ? new Date(dateDebut) : defautDateDebut,
        lte: dateFin ? new Date(dateFin) : maintenant
      }
    }

    // Ajout des filtres optionnels
    if (statut && statut !== 'TOUS') {
      whereClause.statut = statut
    }

    if (lieuTravail && lieuTravail !== 'TOUS') {
      whereClause.lieuTravail = lieuTravail
    }

    // Récupération des pointages
    const pointages = await prisma.pointage.findMany({
      where: whereClause,
      orderBy: {
        date: 'desc'
      },
      take: limit,
      skip: offset
    })

    // Traitement avec calculs dynamiques
    const pointagesAvecCalculs: PointageWithCalculs[] = pointages.map(pointage => {
      const pointageFormate = {
        ...pointage,
        dureeMinutes: pointage.dureeMinutes,
        heuresNormales: pointage.heuresNormales ? Number(pointage.heuresNormales) : null,
        heuresSupplementaires: pointage.heuresSupplementaires ? Number(pointage.heuresSupplementaires) : null,
        heuresRecuperation: pointage.heuresRecuperation ? Number(pointage.heuresRecuperation) : null,
      }

      // CALCUL DYNAMIQUE pour les pointages EN_COURS ou ceux sans durée stockée
      if (pointage.statut === 'EN_COURS' || pointage.dureeMinutes === null) {
        const calculs = calculerDureeEnTempsReel(
          pointage.heureDebut,
          pointage.heureFin,
          pointage.lieuTravail
        )

        return {
          ...pointageFormate,
          dureeMinutesCalculee: calculs.dureeMinutes,
          heuresNormalesCalculees: calculs.heuresNormales,
          heuresSupplementairesCalculees: calculs.heuresSupplementaires,
          heuresRecuperationCalculees: calculs.heuresRecuperation,
          enCours: pointage.statut === 'EN_COURS'
        }
      }

      // Pour les pointages terminés, utiliser les valeurs stockées
      return {
        ...pointageFormate,
        enCours: false
      }
    })

    // Statistiques
    const totalPointages = await prisma.pointage.count({
      where: whereClause
    })

    const today = new Date()
    today.setHours(0, 0, 0, 0)
    
    const pointageAujourdhui = await prisma.pointage.findFirst({
      where: {
        userId: userId,
        date: today
      }
    })

    return NextResponse.json({
      pointages: pointagesAvecCalculs,
      total: totalPointages,
      pagination: {
        total: totalPointages,
        limit,
        page,
        offset,
        totalPages: Math.ceil(totalPointages / limit),
        hasMore: offset + pointages.length < totalPointages
      },
      aujourd_hui: pointageAujourdhui ? {
        id: pointageAujourdhui.id,
        statut: pointageAujourdhui.statut,
        heureDebut: pointageAujourdhui.heureDebut,
        heureFin: pointageAujourdhui.heureFin,
        enCours: pointageAujourdhui.statut === 'EN_COURS'
      } : null
    })

  } catch (error) {
    console.error('Erreur lors de la récupération de l\'historique:', error)
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    )
  }
}