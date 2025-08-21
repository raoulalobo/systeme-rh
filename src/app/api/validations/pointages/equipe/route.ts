import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { validateFiltresPointagesEquipe } from '@/lib/validations/pointage'

/**
 * API pour récupérer les pointages de l'équipe du manager
 * GET /api/validations/pointages/equipe
 * Accessible aux MANAGER, ADMIN_RH, ADMIN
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

    // Vérification des permissions manager
    const userRole = session.user.role
    if (!['MANAGER', 'ADMIN_RH', 'ADMIN'].includes(userRole)) {
      return NextResponse.json(
        { error: 'Accès interdit - Rôle manager requis' },
        { status: 403 }
      )
    }

    // Récupération et validation des paramètres de requête
    const url = new URL(request.url)
    const queryParams = {
      dateDebut: url.searchParams.get('dateDebut') || undefined,
      dateFin: url.searchParams.get('dateFin') || undefined, 
      employeId: url.searchParams.get('employeId') || undefined,
      statut: url.searchParams.get('statut') || undefined
    }

    const validation = validateFiltresPointagesEquipe(queryParams)
    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error },
        { status: 400 }
      )
    }

    const filtres = validation.data

    // Construction des filtres Prisma
    const whereCondition: any = {}

    // Pour les managers normaux, limiter à leur équipe
    if (userRole === 'MANAGER') {
      // Récupérer les employés sous ce manager
      const employes = await prisma.user.findMany({
        where: { managerId: session.user.id },
        select: { id: true }
      })

      if (employes.length === 0) {
        return NextResponse.json([], { status: 200 })
      }

      whereCondition.userId = {
        in: employes.map(emp => emp.id)
      }
    }

    // Filtre par statut (par défaut CLOTURE pour validation)
    whereCondition.statut = filtres.statut || 'CLOTURE'

    // Filtres par dates
    if (filtres.dateDebut && filtres.dateFin) {
      whereCondition.date = {
        gte: new Date(filtres.dateDebut),
        lte: new Date(filtres.dateFin)
      }
    } else {
      // Par défaut, derniers 7 jours
      const maintenant = new Date()
      const il_y_a_7_jours = new Date()
      il_y_a_7_jours.setDate(maintenant.getDate() - 7)
      
      whereCondition.date = {
        gte: il_y_a_7_jours,
        lte: maintenant
      }
    }

    // Filtre par employé spécifique
    if (filtres.employeId) {
      whereCondition.userId = filtres.employeId
    }

    // Récupération des pointages avec les données employé
    const pointages = await prisma.pointage.findMany({
      where: whereCondition,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            matricule: true,
            poste: true
          }
        },
        valideParManager: {
          select: {
            id: true,
            name: true
          }
        }
      },
      orderBy: [
        { date: 'desc' },
        { createdAt: 'desc' }
      ]
    })

    return NextResponse.json(pointages, { status: 200 })

  } catch (error) {
    console.error('Erreur lors de la récupération des pointages équipe:', error)
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    )
  }
}