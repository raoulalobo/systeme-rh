import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

/**
 * API pour récupérer les données d'analytics des pointages pour les managers
 * GET /api/analytics/pointages/manager
 * Fournit les données agrégées pour les graphiques
 * 
 * Query params:
 * - periode: nombre de jours (défaut: 30)
 * - employeId: ID employé spécifique (optionnel)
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

    // Vérification des permissions
    const userRole = session.user.role
    if (!['MANAGER', 'ADMIN_RH', 'ADMIN'].includes(userRole)) {
      return NextResponse.json(
        { error: 'Accès réservé aux managers et administrateurs RH' },
        { status: 403 }
      )
    }

    const userId = session.user.id
    const url = new URL(request.url)
    
    // Paramètres de requête
    const periode = parseInt(url.searchParams.get('periode') || '30')
    const employeIdFiltre = url.searchParams.get('employeId')

    // Calcul des dates
    const dateFin = new Date()
    const dateDebut = new Date()
    dateDebut.setDate(dateFin.getDate() - periode)

    // Construction du filtre de base selon le rôle
    let whereClause: any = {
      date: {
        gte: dateDebut,
        lte: dateFin
      }
    }

    if (userRole === 'MANAGER') {
      // Récupérer les employés sous ce manager
      const employes = await prisma.user.findMany({
        where: { managerId: userId },
        select: { id: true, name: true, matricule: true }
      })

      if (employes.length === 0) {
        return NextResponse.json({
          success: true,
          message: 'Aucun employé sous votre management',
          data: {
            evolutionTemporelle: [],
            comparaisonEmployes: [],
            repartitionLieux: [],
            analyseRetards: [],
            tendanceSupplementaires: []
          }
        })
      }

      whereClause.userId = {
        in: employes.map(e => e.id)
      }
    }

    // Filtre par employé spécifique si fourni
    if (employeIdFiltre) {
      if (userRole === 'MANAGER') {
        // Vérifier que l'employé fait partie de l'équipe
        const employe = await prisma.user.findUnique({
          where: { id: employeIdFiltre, managerId: userId }
        })
        if (!employe) {
          return NextResponse.json(
            { error: 'Cet employé ne fait pas partie de votre équipe' },
            { status: 403 }
          )
        }
      }
      whereClause.userId = employeIdFiltre
    }

    // Récupération des pointages avec données utilisateur
    const pointages = await prisma.pointage.findMany({
      where: whereClause,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            matricule: true
          }
        }
      },
      orderBy: { date: 'asc' }
    })

    // 1. Données pour le graphique d'évolution temporelle (par semaine)
    const evolutionTemporelle = calculerEvolutionTemporelle(pointages)

    // 2. Données pour la comparaison par employés
    const comparaisonEmployes = calculerComparaisonEmployes(pointages)

    // 3. Données pour la répartition des lieux de travail
    const repartitionLieux = calculerRepartitionLieux(pointages)

    // 4. Données pour l'analyse des retards
    const analyseRetards = calculerAnalyseRetards(pointages)

    // 5. Données pour la tendance des heures supplémentaires
    const tendanceSupplementaires = calculerTendanceSupplementaires(pointages)

    return NextResponse.json({
      success: true,
      data: {
        evolutionTemporelle,
        comparaisonEmployes,
        repartitionLieux,
        analyseRetards,
        tendanceSupplementaires
      },
      periode: {
        dateDebut: dateDebut.toISOString().split('T')[0],
        dateFin: dateFin.toISOString().split('T')[0],
        nbJours: periode
      },
      stats: {
        totalPointages: pointages.length,
        employesConcernes: [...new Set(pointages.map(p => p.userId))].length
      }
    })

  } catch (error) {
    console.error('Erreur API analytics pointages manager:', error)
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    )
  }
}

/**
 * Calcule l'évolution temporelle des heures par semaine
 */
function calculerEvolutionTemporelle(pointages: any[]) {
  const donneesParSemaine = new Map<string, { 
    semaine: string, 
    heuresNormales: number, 
    heuresSupplementaires: number,
    totalHeures: number 
  }>()

  pointages.forEach(pointage => {
    // Calculer la semaine (format YYYY-W##)
    const date = new Date(pointage.date)
    const startOfYear = new Date(date.getFullYear(), 0, 1)
    const dayOfYear = Math.floor((date.getTime() - startOfYear.getTime()) / (24 * 60 * 60 * 1000)) + 1
    const weekNumber = Math.ceil(dayOfYear / 7)
    const semaineKey = `${date.getFullYear()}-W${weekNumber.toString().padStart(2, '0')}`

    if (!donneesParSemaine.has(semaineKey)) {
      donneesParSemaine.set(semaineKey, {
        semaine: semaineKey,
        heuresNormales: 0,
        heuresSupplementaires: 0,
        totalHeures: 0
      })
    }

    const donneesSemaine = donneesParSemaine.get(semaineKey)!
    const heuresNormales = Number(pointage.heuresNormales || 0)
    const heuresSupplementaires = Number(pointage.heuresSupplementaires || 0)

    donneesSemaine.heuresNormales += heuresNormales
    donneesSemaine.heuresSupplementaires += heuresSupplementaires
    donneesSemaine.totalHeures += heuresNormales + heuresSupplementaires
  })

  return Array.from(donneesParSemaine.values()).sort((a, b) => a.semaine.localeCompare(b.semaine))
}

/**
 * Calcule la comparaison par employés
 */
function calculerComparaisonEmployes(pointages: any[]) {
  const donneesParEmploye = new Map<string, {
    employeId: string,
    nom: string,
    matricule: string,
    heuresNormales: number,
    heuresSupplementaires: number,
    totalHeures: number,
    nbPointages: number
  }>()

  pointages.forEach(pointage => {
    const employeId = pointage.userId
    
    if (!donneesParEmploye.has(employeId)) {
      donneesParEmploye.set(employeId, {
        employeId,
        nom: pointage.user.name,
        matricule: pointage.user.matricule || 'N/A',
        heuresNormales: 0,
        heuresSupplementaires: 0,
        totalHeures: 0,
        nbPointages: 0
      })
    }

    const donneesEmploye = donneesParEmploye.get(employeId)!
    const heuresNormales = Number(pointage.heuresNormales || 0)
    const heuresSupplementaires = Number(pointage.heuresSupplementaires || 0)

    donneesEmploye.heuresNormales += heuresNormales
    donneesEmploye.heuresSupplementaires += heuresSupplementaires
    donneesEmploye.totalHeures += heuresNormales + heuresSupplementaires
    donneesEmploye.nbPointages += 1
  })

  return Array.from(donneesParEmploye.values())
    .sort((a, b) => b.totalHeures - a.totalHeures)
}

/**
 * Calcule la répartition des lieux de travail
 */
function calculerRepartitionLieux(pointages: any[]) {
  const compteurLieux = new Map<string, number>()

  pointages.forEach(pointage => {
    const lieu = pointage.lieuTravail || 'Non spécifié'
    compteurLieux.set(lieu, (compteurLieux.get(lieu) || 0) + 1)
  })

  return Array.from(compteurLieux.entries()).map(([lieu, count]) => ({
    lieu,
    nombre: count,
    pourcentage: Math.round((count / pointages.length) * 100)
  })).sort((a, b) => b.nombre - a.nombre)
}

/**
 * Calcule l'analyse des retards par employé
 */
function calculerAnalyseRetards(pointages: any[]) {
  const retardsParEmploye = new Map<string, {
    employeId: string,
    nom: string,
    matricule: string,
    nbRetards: number,
    totalPointages: number,
    tauxRetard: number
  }>()

  pointages.forEach(pointage => {
    const employeId = pointage.userId
    
    if (!retardsParEmploye.has(employeId)) {
      retardsParEmploye.set(employeId, {
        employeId,
        nom: pointage.user.name,
        matricule: pointage.user.matricule || 'N/A',
        nbRetards: 0,
        totalPointages: 0,
        tauxRetard: 0
      })
    }

    const donneesRetard = retardsParEmploye.get(employeId)!
    donneesRetard.totalPointages += 1
    
    if (pointage.retard === true) {
      donneesRetard.nbRetards += 1
    }
  })

  // Calcul du taux de retard
  retardsParEmploye.forEach(donnees => {
    donnees.tauxRetard = Math.round((donnees.nbRetards / donnees.totalPointages) * 100)
  })

  return Array.from(retardsParEmploye.values())
    .filter(emp => emp.totalPointages > 0)
    .sort((a, b) => b.tauxRetard - a.tauxRetard)
}

/**
 * Calcule la tendance des heures supplémentaires par semaine
 */
function calculerTendanceSupplementaires(pointages: any[]) {
  const tendanceParSemaine = new Map<string, {
    semaine: string,
    heuresSupplementaires: number,
    nbEmployes: Set<string>
  }>()

  pointages.forEach(pointage => {
    // Calculer la semaine
    const date = new Date(pointage.date)
    const startOfYear = new Date(date.getFullYear(), 0, 1)
    const dayOfYear = Math.floor((date.getTime() - startOfYear.getTime()) / (24 * 60 * 60 * 1000)) + 1
    const weekNumber = Math.ceil(dayOfYear / 7)
    const semaineKey = `${date.getFullYear()}-W${weekNumber.toString().padStart(2, '0')}`

    if (!tendanceParSemaine.has(semaineKey)) {
      tendanceParSemaine.set(semaineKey, {
        semaine: semaineKey,
        heuresSupplementaires: 0,
        nbEmployes: new Set()
      })
    }

    const donneesSemaine = tendanceParSemaine.get(semaineKey)!
    const heuresSupplementaires = Number(pointage.heuresSupplementaires || 0)
    
    donneesSemaine.heuresSupplementaires += heuresSupplementaires
    donneesSemaine.nbEmployes.add(pointage.userId)
  })

  return Array.from(tendanceParSemaine.values())
    .map(item => ({
      semaine: item.semaine,
      heuresSupplementaires: Math.round(item.heuresSupplementaires * 100) / 100,
      moyenneParEmploye: item.nbEmployes.size > 0 ? 
        Math.round((item.heuresSupplementaires / item.nbEmployes.size) * 100) / 100 : 0
    }))
    .sort((a, b) => a.semaine.localeCompare(b.semaine))
}