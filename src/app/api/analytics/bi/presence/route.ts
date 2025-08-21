import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

/**
 * API d'analyses de présence/absence pour Business Intelligence
 * GET /api/analytics/bi/presence
 * 
 * Données calculées à partir des pointages réels :
 * - Taux de présence par équipe
 * - Évolution des absences dans le temps
 * - Comparaisons inter-équipes
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session || !session.user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
    }

    // Vérifier les permissions BI
    const userRole = session.user.role
    if (!['MANAGER', 'ADMIN_RH', 'ADMIN'].includes(userRole)) {
      return NextResponse.json({ error: 'Permission insuffisante' }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const periode = parseInt(searchParams.get('periode') || '30') // jours
    const equipeId = searchParams.get('equipe')
    const userId = session.user.id

    // Calculer la date de début selon la période
    const dateDebut = new Date()
    dateDebut.setDate(dateDebut.getDate() - periode)
    dateDebut.setHours(0, 0, 0, 0)

    const dateFin = new Date()
    dateFin.setHours(23, 59, 59, 999)

    // Construire les conditions de filtre selon le rôle
    let whereConditions: any = {
      date: {
        gte: dateDebut,
        lte: dateFin
      }
    }

    // Si manager, limiter à son équipe
    if (userRole === 'MANAGER') {
      whereConditions.user = {
        managerId: userId
      }
    }
    
    // Si filtrage par équipe spécifique (pour ADMIN_RH/ADMIN)
    if (equipeId && userRole !== 'MANAGER') {
      whereConditions.user = {
        managerId: equipeId
      }
    }

    // 1. Calcul du taux de présence global et par équipe
    const pointagesTotal = await prisma.pointage.findMany({
      where: whereConditions,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            managerId: true,
            manager: {
              select: { name: true }
            }
          }
        }
      }
    })

    // Calculer le nombre de jours ouvrés dans la période
    const joursOuvres = calculerJoursOuvres(dateDebut, dateFin)
    
    // Grouper par équipe (manager)
    const presenceParEquipe = pointagesTotal.reduce((acc, pointage) => {
      const equipe = pointage.user.manager?.name || 'Sans manager'
      if (!acc[equipe]) {
        acc[equipe] = {
          nom: equipe,
          presents: 0,
          employes: new Set()
        }
      }
      acc[equipe].presents++
      acc[equipe].employes.add(pointage.user.id)
      return acc
    }, {} as Record<string, any>)

    // Calculer les taux de présence
    const tauxPresenceEquipes = Object.values(presenceParEquipe).map((equipe: any) => {
      const nbEmployes = equipe.employes.size
      const presencesAttendues = nbEmployes * joursOuvres
      const tauxPresence = presencesAttendues > 0 ? (equipe.presents / presencesAttendues) * 100 : 0
      
      return {
        equipe: equipe.nom,
        tauxPresence: Math.round(tauxPresence * 100) / 100,
        presents: equipe.presents,
        attendu: presencesAttendues,
        employes: nbEmployes
      }
    })

    // 2. Évolution des absences par semaine
    const evolutionAbsences = await calculerEvolutionAbsences(whereConditions, dateDebut, dateFin, userRole, userId)

    // 3. Statistiques globales
    const totalEmployes = new Set(pointagesTotal.map(p => p.user.id)).size
    const totalPresences = pointagesTotal.length
    const presencesAttendues = totalEmployes * joursOuvres
    const tauxPresenceGlobal = presencesAttendues > 0 ? (totalPresences / presencesAttendues) * 100 : 0

    // 4. Heatmap présences par jour de la semaine
    const heatmapPresences = calculerHeatmapPresences(pointagesTotal)

    return NextResponse.json({
      success: true,
      periode: {
        debut: dateDebut.toISOString().split('T')[0],
        fin: dateFin.toISOString().split('T')[0],
        joursOuvres
      },
      global: {
        tauxPresence: Math.round(tauxPresenceGlobal * 100) / 100,
        totalPresences,
        presencesAttendues,
        totalEmployes
      },
      equipesTotalPresences: tauxPresenceEquipes,
      evolutionAbsences,
      heatmapPresences
    })

  } catch (error) {
    console.error('Erreur API analytics/bi/presence:', error)
    return NextResponse.json({ 
      error: 'Erreur serveur',
      details: error instanceof Error ? error.message : 'Erreur inconnue'
    }, { status: 500 })
  }
}

/**
 * Calcule le nombre de jours ouvrés (lun-ven) dans une période
 */
function calculerJoursOuvres(debut: Date, fin: Date): number {
  let jours = 0
  const current = new Date(debut)
  
  while (current <= fin) {
    const dayOfWeek = current.getDay()
    if (dayOfWeek >= 1 && dayOfWeek <= 5) { // Lundi à vendredi
      jours++
    }
    current.setDate(current.getDate() + 1)
  }
  
  return jours
}

/**
 * Calcule l'évolution des absences par semaine
 */
async function calculerEvolutionAbsences(whereConditions: any, dateDebut: Date, dateFin: Date, userRole: string, userId: string) {
  // Calculer le nombre total d'employés concernés
  let employesWhere: any = {}
  if (userRole === 'MANAGER') {
    employesWhere.managerId = userId
  }
  
  const employesUniques = await prisma.user.findMany({
    where: employesWhere,
    select: { id: true }
  })
  const totalEmployes = employesUniques.length

  const evolution = []
  const semaines = Math.ceil((dateFin.getTime() - dateDebut.getTime()) / (7 * 24 * 60 * 60 * 1000))
  
  for (let i = 0; i < semaines; i++) {
    const debutSemaine = new Date(dateDebut)
    debutSemaine.setDate(dateDebut.getDate() + (i * 7))
    
    const finSemaine = new Date(debutSemaine)
    finSemaine.setDate(debutSemaine.getDate() + 6)
    if (finSemaine > dateFin) {
      finSemaine.setTime(dateFin.getTime())
    }

    const joursOuvresSemaine = calculerJoursOuvres(debutSemaine, finSemaine)
    const presencesAttendue = totalEmployes * joursOuvresSemaine

    const presencesSemaine = await prisma.pointage.count({
      where: {
        ...whereConditions,
        date: {
          gte: debutSemaine,
          lte: finSemaine
        }
      }
    })

    const absences = Math.max(0, presencesAttendue - presencesSemaine)
    
    evolution.push({
      semaine: `S${i + 1}`,
      debut: debutSemaine.toISOString().split('T')[0],
      fin: finSemaine.toISOString().split('T')[0],
      absences,
      presences: presencesSemaine,
      attendu: presencesAttendue
    })
  }
  
  return evolution
}

/**
 * Calcule la heatmap des présences par jour de la semaine
 */
function calculerHeatmapPresences(pointages: any[]) {
  const jours = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi']
  const heatmap = jours.map(jour => ({ jour, presences: 0 }))
  
  pointages.forEach(pointage => {
    const dayOfWeek = new Date(pointage.date).getDay()
    if (dayOfWeek >= 1 && dayOfWeek <= 5) {
      heatmap[dayOfWeek - 1].presences++
    }
  })
  
  return heatmap
}