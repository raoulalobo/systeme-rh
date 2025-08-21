import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

/**
 * API d'analyses des congés pour Business Intelligence
 * GET /api/analytics/bi/conges
 * 
 * Données calculées à partir des congés réels :
 * - Utilisation des congés par type et période
 * - Saisonnalité des demandes de congés
 * - Soldes de congés par équipe
 * - Prévisions de congés
 */
export async function GET(request: NextRequest) {
  try {
    console.log('🚀 [API Congés] Début de la requête')
    
    const session = await getServerSession(authOptions)
    console.log('🔐 [API Congés] Session récupérée:', { userId: session?.user?.id, role: session?.user?.role })
    
    if (!session || !session.user) {
      console.error('❌ [API Congés] Session invalide')
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
    }

    // Vérifier les permissions BI
    const userRole = session.user.role
    if (!['MANAGER', 'ADMIN_RH', 'ADMIN'].includes(userRole)) {
      console.error('❌ [API Congés] Permissions insuffisantes:', userRole)
      return NextResponse.json({ error: 'Permission insuffisante' }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const periode = parseInt(searchParams.get('periode') || '365') // Par défaut 1 an pour les congés
    const equipeId = searchParams.get('equipe')
    const userId = session.user.id
    
    console.log('📋 [API Congés] Paramètres:', { periode, equipeId, userId, userRole })

    // Calculer la date de début selon la période
    const dateDebut = new Date()
    dateDebut.setDate(dateDebut.getDate() - periode)
    dateDebut.setHours(0, 0, 0, 0)

    const dateFin = new Date()
    dateFin.setHours(23, 59, 59, 999)

    console.log('📅 [API Congés] Période calculée:', { 
      dateDebut: dateDebut.toISOString(), 
      dateFin: dateFin.toISOString() 
    })

    // Construire les conditions de filtre selon le rôle
    let whereConditions: any = {
      OR: [
        {
          dateDebut: {
            gte: dateDebut,
            lte: dateFin
          }
        },
        {
          dateFin: {
            gte: dateDebut,
            lte: dateFin
          }
        }
      ]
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

    console.log('🔍 [API Congés] Conditions WHERE:', JSON.stringify(whereConditions, null, 2))

    // 1. Récupérer tous les congés avec informations utilisateur
    console.log('📊 [API Congés] Début requête Prisma conges...')
    let conges
    try {
      conges = await prisma.conge.findMany({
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
        },
        orderBy: {
          dateDebut: 'asc'
        }
      })
      console.log('✅ [API Congés] Congés récupérés:', { count: conges.length })
    } catch (error) {
      console.error('❌ [API Congés] Erreur requête conges:', error)
      throw new Error(`Erreur lors de la récupération des congés: ${error instanceof Error ? error.message : 'Erreur inconnue'}`)
    }

    // Validation des données de congés
    if (!Array.isArray(conges)) {
      throw new Error('Les données de congés ne sont pas un tableau')
    }
    
    // Vérifier que les congés ont les propriétés requises
    for (const conge of conges) {
      if (!conge.typeConge || typeof conge.nbJours !== 'number' || !conge.dateDebut || !conge.dateFin || !conge.statut) {
        console.error('❌ [API Congés] Congé avec données manquantes:', conge)
        throw new Error('Congé avec données incomplètes détecté')
      }
    }

    // 2. Utilisation des congés par type
    console.log('📈 [API Congés] Calcul utilisation par type...')
    const utilisationParType = calculerUtilisationParType(conges)
    console.log('✅ [API Congés] Utilisation par type calculée:', utilisationParType.length)

    // 3. Saisonnalité des congés (par mois)
    console.log('📊 [API Congés] Calcul saisonnalité...')
    const saisonnalite = calculerSaisonnaliteConges(conges)
    console.log('✅ [API Congés] Saisonnalité calculée')

    // 4. Soldes de congés par équipe (estimation)
    console.log('💰 [API Congés] Calcul soldes par équipe...')
    let soldesParEquipe
    try {
      soldesParEquipe = await calculerSoldesParEquipe(whereConditions, userId, userRole)
      console.log('✅ [API Congés] Soldes par équipe calculés:', soldesParEquipe.length)
    } catch (error) {
      console.error('❌ [API Congés] Erreur calcul soldes:', error)
      throw new Error(`Erreur lors du calcul des soldes par équipe: ${error instanceof Error ? error.message : 'Erreur inconnue'}`)
    }

    // 5. Congés planifiés (prochains 90 jours)
    console.log('📅 [API Congés] Calcul congés planifiés...')
    let congesPlanifies
    try {
      congesPlanifies = await calculerCongesPlanifies(whereConditions)
      console.log('✅ [API Congés] Congés planifiés calculés:', congesPlanifies.length)
    } catch (error) {
      console.error('❌ [API Congés] Erreur congés planifiés:', error)
      throw new Error(`Erreur lors du calcul des congés planifiés: ${error instanceof Error ? error.message : 'Erreur inconnue'}`)
    }

    // 6. Statistiques globales
    console.log('📊 [API Congés] Calcul statistiques globales...')
    const totalConges = conges.length
    const joursCongesTotal = conges.reduce((sum, conge) => sum + conge.nbJours, 0)
    const moyenneJoursParConge = totalConges > 0 ? joursCongesTotal / totalConges : 0
    console.log('✅ [API Congés] Stats globales:', { totalConges, joursCongesTotal })

    // 7. Répartition par statut
    console.log('📈 [API Congés] Calcul répartition statuts...')
    const repartitionStatuts = calculerRepartitionStatuts(conges)
    console.log('✅ [API Congés] Répartition statuts calculée')

    // 8. Analyse des durées de congés
    console.log('📊 [API Congés] Analyse des durées...')
    const analyseDurees = calculerAnalyseDurees(conges)
    console.log('✅ [API Congés] Analyse durées terminée')

    return NextResponse.json({
      success: true,
      periode: {
        debut: dateDebut.toISOString().split('T')[0],
        fin: dateFin.toISOString().split('T')[0]
      },
      global: {
        totalConges,
        joursCongesTotal,
        moyenneJoursParConge: Math.round(moyenneJoursParConge * 100) / 100
      },
      utilisationParType,
      saisonnalite,
      soldesParEquipe,
      congesPlanifies,
      repartitionStatuts,
      analyseDurees
    })

  } catch (error) {
    console.error('Erreur API analytics/bi/conges:', error)
    return NextResponse.json({ 
      error: 'Erreur serveur',
      details: error instanceof Error ? error.message : 'Erreur inconnue'
    }, { status: 500 })
  }
}

/**
 * Calcule l'utilisation des congés par type
 */
function calculerUtilisationParType(conges: any[]) {
  const utilisation = conges.reduce((acc, conge) => {
    const type = conge.typeConge
    if (!acc[type]) {
      acc[type] = {
        type,
        nombre: 0,
        jours: 0
      }
    }
    acc[type].nombre++
    acc[type].jours += conge.nbJours
    return acc
  }, {} as Record<string, any>)

  const totalJours = conges.reduce((sum, c) => sum + c.nbJours, 0)

  return Object.values(utilisation).map((u: any) => ({
    type: u.type,
    nombre: u.nombre,
    jours: u.jours,
    pourcentage: totalJours > 0 ? Math.round((u.jours / totalJours) * 100 * 100) / 100 : 0
  })).sort((a, b) => b.jours - a.jours)
}

/**
 * Calcule la saisonnalité des congés par mois
 */
function calculerSaisonnaliteConges(conges: any[]) {
  const mois = [
    'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
    'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'
  ]
  
  const saisonnalite = mois.map(m => ({ mois: m, conges: 0, jours: 0 }))

  conges.forEach(conge => {
    const dateDebut = new Date(conge.dateDebut)
    const dateFin = new Date(conge.dateFin)
    
    // Pour simplifier, on attribue le congé au mois de début
    const moisIndex = dateDebut.getMonth()
    saisonnalite[moisIndex].conges++
    saisonnalite[moisIndex].jours += conge.nbJours
    
    // Si le congé s'étend sur plusieurs mois, répartir proportionnellement
    if (dateDebut.getMonth() !== dateFin.getMonth()) {
      // Logique simplifiée : on compte dans le mois de début principalement
      // Une version plus complexe pourrait répartir les jours exactement
    }
  })

  return saisonnalite
}

/**
 * Calcule les soldes de congés par équipe (estimation basée sur les congés pris)
 */
async function calculerSoldesParEquipe(whereConditions: any, userId: string, userRole: string) {
  console.log('💰 [calculerSoldesParEquipe] Début calcul', { userId, userRole })
  
  // Récupérer tous les employés concernés
  let employesConditions: any = {}
  
  if (userRole === 'MANAGER') {
    employesConditions.managerId = userId
  } else if (whereConditions.user?.managerId) {
    employesConditions.managerId = whereConditions.user.managerId
  }

  console.log('🔍 [calculerSoldesParEquipe] Conditions employés:', employesConditions)

  const employes = await prisma.user.findMany({
    where: employesConditions,
    include: {
      manager: {
        select: { name: true }
      },
      conges: {
        where: {
          statut: {
            in: ['VALIDE_MANAGER', 'VALIDE_RH']
          },
          dateDebut: {
            gte: new Date(new Date().getFullYear(), 0, 1), // Début année courante
            lte: new Date()
          }
        }
      }
    }
  })
  
  console.log('✅ [calculerSoldesParEquipe] Employés récupérés:', employes.length)

  // Calculer les soldes par équipe
  const soldesEquipes = employes.reduce((acc, employe) => {
    const equipe = employe.manager?.name || 'Sans manager'
    if (!acc[equipe]) {
      acc[equipe] = {
        equipe,
        employes: 0,
        joursConsommes: 0,
        estimationSoldeRestant: 0
      }
    }
    
    acc[equipe].employes++
    const joursConsommes = employe.conges.reduce((sum, conge) => sum + conge.nbJours, 0)
    acc[equipe].joursConsommes += joursConsommes
    
    // Estimation : 25 jours CP + 10 RTT = 35 jours par an en moyenne
    const droitEstime = 35
    acc[equipe].estimationSoldeRestant += Math.max(0, droitEstime - joursConsommes)
    
    return acc
  }, {} as Record<string, any>)

  return Object.values(soldesEquipes).map((s: any) => ({
    equipe: s.equipe,
    employes: s.employes,
    joursConsommes: s.joursConsommes,
    moyenneConsommee: s.employes > 0 ? Math.round((s.joursConsommes / s.employes) * 100) / 100 : 0,
    estimationSoldeRestant: s.estimationSoldeRestant,
    moyenneSoldeRestant: s.employes > 0 ? Math.round((s.estimationSoldeRestant / s.employes) * 100) / 100 : 0
  }))
}

/**
 * Calcule les congés planifiés dans les prochains 90 jours
 */
async function calculerCongesPlanifies(whereConditions: any) {
  const aujourdhui = new Date()
  const dans90jours = new Date()
  dans90jours.setDate(aujourdhui.getDate() + 90)

  const congesPlanifies = await prisma.conge.findMany({
    where: {
      ...whereConditions,
      dateDebut: {
        gte: aujourdhui,
        lte: dans90jours
      },
      statut: {
        in: ['VALIDE_MANAGER', 'VALIDE_RH', 'EN_ATTENTE_MANAGER', 'EN_ATTENTE_RH']
      }
    },
    include: {
      user: {
        select: {
          name: true,
          manager: { select: { name: true } }
        }
      }
    },
    orderBy: {
      dateDebut: 'asc'
    }
  })

  // Grouper par semaine
  const congesParSemaine = congesPlanifies.reduce((acc, conge) => {
    const dateDebut = new Date(conge.dateDebut)
    const numeroSemaine = getWeekNumber(dateDebut)
    const cleSemaine = `${dateDebut.getFullYear()}-S${numeroSemaine}`
    
    if (!acc[cleSemaine]) {
      acc[cleSemaine] = {
        semaine: cleSemaine,
        debut: getStartOfWeek(dateDebut).toISOString().split('T')[0],
        conges: [],
        totalJours: 0,
        employes: new Set()
      }
    }
    
    acc[cleSemaine].conges.push({
      employe: conge.user.name,
      equipe: conge.user.manager?.name || 'Sans manager',
      type: conge.typeConge,
      debut: conge.dateDebut,
      fin: conge.dateFin,
      jours: conge.nbJours,
      statut: conge.statut
    })
    
    acc[cleSemaine].totalJours += conge.nbJours
    acc[cleSemaine].employes.add(conge.user.name)
    
    return acc
  }, {} as Record<string, any>)

  return Object.values(congesParSemaine).map((s: any) => ({
    ...s,
    nombreEmployes: s.employes.size,
    employes: undefined // Retirer le Set qui n'est pas sérialisable
  })).slice(0, 12) // Limiter à 12 semaines pour l'affichage
}

/**
 * Calcule la répartition par statut
 */
function calculerRepartitionStatuts(conges: any[]) {
  const repartition = conges.reduce((acc, conge) => {
    const statut = conge.statut
    if (!acc[statut]) {
      acc[statut] = 0
    }
    acc[statut]++
    return acc
  }, {} as Record<string, number>)

  const total = conges.length

  return Object.entries(repartition).map(([statut, nombre]) => ({
    statut,
    nombre,
    pourcentage: total > 0 ? Math.round((nombre / total) * 100 * 100) / 100 : 0
  }))
}

/**
 * Analyse les durées de congés
 */
function calculerAnalyseDurees(conges: any[]) {
  if (conges.length === 0) {
    return {
      moyenne: 0,
      mediane: 0,
      distribution: []
    }
  }

  const durees = conges.map(c => c.nbJours).sort((a, b) => a - b)
  const moyenne = durees.reduce((sum, d) => sum + d, 0) / durees.length
  const mediane = durees[Math.floor(durees.length / 2)]

  // Distribution par tranches
  const tranches = [
    { label: '1 jour', min: 1, max: 1, count: 0 },
    { label: '2-3 jours', min: 2, max: 3, count: 0 },
    { label: '4-7 jours', min: 4, max: 7, count: 0 },
    { label: '8-14 jours', min: 8, max: 14, count: 0 },
    { label: '15+ jours', min: 15, max: 365, count: 0 }
  ]

  durees.forEach(duree => {
    const tranche = tranches.find(t => duree >= t.min && duree <= t.max)
    if (tranche) {
      tranche.count++
    }
  })

  return {
    moyenne: Math.round(moyenne * 100) / 100,
    mediane,
    distribution: tranches.map(t => ({
      tranche: t.label,
      nombre: t.count,
      pourcentage: Math.round((t.count / conges.length) * 100 * 100) / 100
    }))
  }
}

// Fonctions utilitaires
function getWeekNumber(date: Date): number {
  const firstDayOfYear = new Date(date.getFullYear(), 0, 1)
  const pastDaysOfYear = (date.getTime() - firstDayOfYear.getTime()) / 86400000
  return Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7)
}

function getStartOfWeek(date: Date): Date {
  const day = date.getDay()
  const diff = date.getDate() - day + (day === 0 ? -6 : 1) // Lundi comme premier jour
  return new Date(date.setDate(diff))
}