import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

/**
 * API d'analyses des retards pour Business Intelligence
 * GET /api/analytics/bi/retards
 * 
 * Données calculées à partir des pointages réels avec champ 'retard' :
 * - Distribution des retards par tranche horaire
 * - Top employés ponctualité vs retards
 * - Évolution des retards dans le temps
 * - Taux de retard par équipe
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

    // 1. Récupérer tous les pointages avec informations de retard
    const pointages = await prisma.pointage.findMany({
      where: whereConditions,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            matricule: true,
            managerId: true,
            manager: {
              select: { name: true }
            }
          }
        }
      }
    })

    // 2. Calculer la distribution des retards par tranche horaire
    const distributionRetards = calculerDistributionRetards(pointages)

    // 3. Calculer le top/flop des employés par ponctualité
    const classementPonctualite = calculerClassementPonctualite(pointages)

    // 4. Évolution des retards par semaine
    const evolutionRetards = await calculerEvolutionRetards(whereConditions, dateDebut, dateFin)

    // 5. Taux de retard par équipe
    const tauxRetardEquipes = calculerTauxRetardParEquipe(pointages)

    // 6. Statistiques globales des retards
    const totalPointages = pointages.length
    const totalRetards = pointages.filter(p => p.retard).length
    const tauxRetardGlobal = totalPointages > 0 ? (totalRetards / totalPointages) * 100 : 0

    // 7. Analyse des patterns de retard (jours de la semaine)
    const patternsRetards = calculerPatternsRetards(pointages)

    return NextResponse.json({
      success: true,
      periode: {
        debut: dateDebut.toISOString().split('T')[0],
        fin: dateFin.toISOString().split('T')[0]
      },
      global: {
        totalPointages,
        totalRetards,
        tauxRetardGlobal: Math.round(tauxRetardGlobal * 100) / 100
      },
      distributionRetards,
      classementPonctualite,
      evolutionRetards,
      tauxRetardEquipes,
      patternsRetards
    })

  } catch (error) {
    console.error('Erreur API analytics/bi/retards:', error)
    return NextResponse.json({ 
      error: 'Erreur serveur',
      details: error instanceof Error ? error.message : 'Erreur inconnue'
    }, { status: 500 })
  }
}

/**
 * Calcule la distribution des retards selon l'heure d'arrivée
 */
function calculerDistributionRetards(pointages: any[]) {
  const tranches = [
    { label: '8h00-8h15', min: 8, max: 8.25, count: 0 },
    { label: '8h15-8h30', min: 8.25, max: 8.5, count: 0 },
    { label: '8h30-8h45', min: 8.5, max: 8.75, count: 0 },
    { label: '8h45-9h00', min: 8.75, max: 9, count: 0 },
    { label: '9h00-9h30', min: 9, max: 9.5, count: 0 },
    { label: '9h30+', min: 9.5, max: 24, count: 0 }
  ]

  const pointagesEnRetard = pointages.filter(p => p.retard)
  
  pointagesEnRetard.forEach(pointage => {
    const heureArrivee = new Date(pointage.heureDebut)
    const heureDecimale = heureArrivee.getHours() + (heureArrivee.getMinutes() / 60)
    
    const tranche = tranches.find(t => heureDecimale >= t.min && heureDecimale < t.max)
    if (tranche) {
      tranche.count++
    }
  })

  return tranches.map(t => ({
    tranche: t.label,
    retards: t.count,
    pourcentage: pointagesEnRetard.length > 0 ? Math.round((t.count / pointagesEnRetard.length) * 100 * 100) / 100 : 0
  }))
}

/**
 * Calcule le classement des employés par ponctualité
 */
function calculerClassementPonctualite(pointages: any[]) {
  const statsEmployes = pointages.reduce((acc, pointage) => {
    const employeId = pointage.user.id
    if (!acc[employeId]) {
      acc[employeId] = {
        employe: pointage.user.name,
        matricule: pointage.user.matricule,
        equipe: pointage.user.manager?.name || 'Sans manager',
        totalPointages: 0,
        retards: 0
      }
    }
    
    acc[employeId].totalPointages++
    if (pointage.retard) {
      acc[employeId].retards++
    }
    
    return acc
  }, {} as Record<string, any>)

  // Calculer les taux et trier
  const classement = Object.values(statsEmployes).map((stats: any) => ({
    ...stats,
    tauxRetard: stats.totalPointages > 0 ? (stats.retards / stats.totalPointages) * 100 : 0,
    tauxPonctualite: stats.totalPointages > 0 ? ((stats.totalPointages - stats.retards) / stats.totalPointages) * 100 : 0
  }))

  // Top 10 plus ponctuels
  const topPonctuels = classement
    .filter(e => e.totalPointages >= 5) // Au moins 5 pointages pour être significatif
    .sort((a, b) => b.tauxPonctualite - a.tauxPonctualite)
    .slice(0, 10)

  // Top 10 plus en retard
  const topRetards = classement
    .filter(e => e.totalPointages >= 5)
    .sort((a, b) => b.tauxRetard - a.tauxRetard)
    .slice(0, 10)

  return {
    topPonctuels: topPonctuels.map(e => ({
      employe: e.employe,
      matricule: e.matricule,
      equipe: e.equipe,
      tauxPonctualite: Math.round(e.tauxPonctualite * 100) / 100,
      totalPointages: e.totalPointages
    })),
    topRetards: topRetards.map(e => ({
      employe: e.employe,
      matricule: e.matricule,
      equipe: e.equipe,
      tauxRetard: Math.round(e.tauxRetard * 100) / 100,
      retards: e.retards,
      totalPointages: e.totalPointages
    }))
  }
}

/**
 * Calcule l'évolution des retards par semaine
 */
async function calculerEvolutionRetards(whereConditions: any, dateDebut: Date, dateFin: Date) {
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

    const totalPointages = await prisma.pointage.count({
      where: {
        ...whereConditions,
        date: {
          gte: debutSemaine,
          lte: finSemaine
        }
      }
    })

    const retardsSemaine = await prisma.pointage.count({
      where: {
        ...whereConditions,
        date: {
          gte: debutSemaine,
          lte: finSemaine
        },
        retard: true
      }
    })

    const tauxRetard = totalPointages > 0 ? (retardsSemaine / totalPointages) * 100 : 0
    
    evolution.push({
      semaine: `S${i + 1}`,
      debut: debutSemaine.toISOString().split('T')[0],
      fin: finSemaine.toISOString().split('T')[0],
      retards: retardsSemaine,
      totalPointages,
      tauxRetard: Math.round(tauxRetard * 100) / 100
    })
  }
  
  return evolution
}

/**
 * Calcule le taux de retard par équipe
 */
function calculerTauxRetardParEquipe(pointages: any[]) {
  const statsEquipes = pointages.reduce((acc, pointage) => {
    const equipe = pointage.user.manager?.name || 'Sans manager'
    if (!acc[equipe]) {
      acc[equipe] = {
        equipe,
        totalPointages: 0,
        retards: 0
      }
    }
    
    acc[equipe].totalPointages++
    if (pointage.retard) {
      acc[equipe].retards++
    }
    
    return acc
  }, {} as Record<string, any>)

  return Object.values(statsEquipes).map((stats: any) => ({
    equipe: stats.equipe,
    tauxRetard: stats.totalPointages > 0 ? Math.round((stats.retards / stats.totalPointages) * 100 * 100) / 100 : 0,
    retards: stats.retards,
    totalPointages: stats.totalPointages
  })).sort((a, b) => b.tauxRetard - a.tauxRetard)
}

/**
 * Analyse les patterns de retards par jour de la semaine
 */
function calculerPatternsRetards(pointages: any[]) {
  const jours = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi']
  const patterns = jours.map(jour => ({ jour, retards: 0, total: 0 }))
  
  pointages.forEach(pointage => {
    const dayOfWeek = new Date(pointage.date).getDay()
    if (dayOfWeek >= 1 && dayOfWeek <= 5) {
      const index = dayOfWeek - 1
      patterns[index].total++
      if (pointage.retard) {
        patterns[index].retards++
      }
    }
  })
  
  return patterns.map(p => ({
    jour: p.jour,
    retards: p.retards,
    total: p.total,
    tauxRetard: p.total > 0 ? Math.round((p.retards / p.total) * 100 * 100) / 100 : 0
  }))
}