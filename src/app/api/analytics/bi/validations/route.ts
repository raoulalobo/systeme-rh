import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

/**
 * API d'analyses des validations pour Business Intelligence
 * GET /api/analytics/bi/validations
 * 
 * Données calculées à partir des validations réelles :
 * - Délais moyens de validation des pointages et congés
 * - Taux d'approbation/rejet par manager
 * - Volume de traitements par période
 * - Performance des processus de validation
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
    const periode = parseInt(searchParams.get('periode') || '90') // 3 mois par défaut pour validations
    const equipeId = searchParams.get('equipe')
    const userId = session.user.id

    // Calculer la date de début selon la période
    const dateDebut = new Date()
    dateDebut.setDate(dateDebut.getDate() - periode)
    dateDebut.setHours(0, 0, 0, 0)

    const dateFin = new Date()
    dateFin.setHours(23, 59, 59, 999)

    // 1. Analyses des validations de pointages
    const validationsPointages = await analyserValidationsPointages(userId, userRole, equipeId, dateDebut, dateFin)

    // 2. Analyses des validations de congés
    const validationsConges = await analyserValidationsConges(userId, userRole, equipeId, dateDebut, dateFin)

    // 3. Performance globale des managers
    const performanceManagers = await analyserPerformanceManagers(userId, userRole, equipeId, dateDebut, dateFin)

    // 4. Évolution des volumes de traitement
    const evolutionVolumes = await analyserEvolutionVolumes(userId, userRole, equipeId, dateDebut, dateFin)

    // 5. Statistiques globales
    const statsGlobales = {
      pointages: validationsPointages.global,
      conges: validationsConges.global,
      periode: {
        debut: dateDebut.toISOString().split('T')[0],
        fin: dateFin.toISOString().split('T')[0]
      }
    }

    return NextResponse.json({
      success: true,
      statsGlobales,
      validationsPointages: validationsPointages.details,
      validationsConges: validationsConges.details,
      performanceManagers,
      evolutionVolumes
    })

  } catch (error) {
    console.error('Erreur API analytics/bi/validations:', error)
    return NextResponse.json({ 
      error: 'Erreur serveur',
      details: error instanceof Error ? error.message : 'Erreur inconnue'
    }, { status: 500 })
  }
}

/**
 * Analyse les validations de pointages
 */
async function analyserValidationsPointages(userId: string, userRole: string, equipeId: string | null, dateDebut: Date, dateFin: Date) {
  let whereConditions: any = {
    dateValidation: {
      gte: dateDebut,
      lte: dateFin
    },
    valideParManagerId: {
      not: null
    }
  }

  // Filtrer selon le rôle
  if (userRole === 'MANAGER') {
    whereConditions.valideParManagerId = userId
  } else if (equipeId) {
    whereConditions.user = {
      managerId: equipeId
    }
  }

  const pointagesValides = await prisma.pointage.findMany({
    where: whereConditions,
    include: {
      user: {
        select: {
          name: true,
          manager: { select: { name: true } }
        }
      },
      valideParManager: {
        select: { name: true }
      }
    },
    orderBy: {
      dateValidation: 'asc'
    }
  })

  // Calculer les délais de validation (entre création et validation)
  const delais = pointagesValides.map(pointage => {
    if (pointage.dateValidation && pointage.createdAt) {
      const delai = (pointage.dateValidation.getTime() - pointage.createdAt.getTime()) / (1000 * 60 * 60 * 24) // en jours
      return {
        ...pointage,
        delaiValidation: delai
      }
    }
    return null
  }).filter(Boolean)

  // Calculer les statistiques
  const delaiMoyen = delais.length > 0 ? delais.reduce((sum, p) => sum + (p?.delaiValidation || 0), 0) / delais.length : 0
  
  // Répartition des validations par statut final
  const repartitionStatuts = pointagesValides.reduce((acc, pointage) => {
    const statut = pointage.statut
    if (!acc[statut]) acc[statut] = 0
    acc[statut]++
    return acc
  }, {} as Record<string, number>)

  const totalValidations = pointagesValides.length
  const tauxApprobation = totalValidations > 0 ? 
    ((repartitionStatuts.VALIDE || 0) / totalValidations) * 100 : 0

  return {
    global: {
      totalValidations,
      delaiMoyen: Math.round(delaiMoyen * 100) / 100,
      tauxApprobation: Math.round(tauxApprobation * 100) / 100
    },
    details: {
      repartitionStatuts: Object.entries(repartitionStatuts).map(([statut, nombre]) => ({
        statut,
        nombre,
        pourcentage: Math.round((nombre / totalValidations) * 100 * 100) / 100
      })),
      distributionDelais: calculerDistributionDelais(delais.map(d => d?.delaiValidation || 0))
    }
  }
}

/**
 * Analyse les validations de congés
 */
async function analyserValidationsConges(userId: string, userRole: string, equipeId: string | null, dateDebut: Date, dateFin: Date) {
  let whereConditions: any = {
    OR: [
      {
        dateValidationManager: {
          gte: dateDebut,
          lte: dateFin
        }
      },
      {
        dateValidationRH: {
          gte: dateDebut,
          lte: dateFin
        }
      }
    ]
  }

  // Filtrer selon le rôle
  if (userRole === 'MANAGER') {
    whereConditions.valideParManagerId = userId
  } else if (equipeId) {
    whereConditions.user = {
      managerId: equipeId
    }
  }

  const congesValides = await prisma.conge.findMany({
    where: whereConditions,
    include: {
      user: {
        select: {
          name: true,
          manager: { select: { name: true } }
        }
      },
      valideParManager: {
        select: { name: true }
      },
      valideParRH: {
        select: { name: true }
      }
    },
    orderBy: {
      createdAt: 'asc'
    }
  })

  // Calculer les délais de validation
  const delaisManager = congesValides
    .filter(c => c.dateValidationManager)
    .map(conge => {
      const delai = (conge.dateValidationManager!.getTime() - conge.createdAt.getTime()) / (1000 * 60 * 60 * 24)
      return { ...conge, delaiValidation: delai, etape: 'manager' }
    })

  const delaisRH = congesValides
    .filter(c => c.dateValidationRH && c.dateValidationManager)
    .map(conge => {
      const delai = (conge.dateValidationRH!.getTime() - conge.dateValidationManager!.getTime()) / (1000 * 60 * 60 * 24)
      return { ...conge, delaiValidation: delai, etape: 'rh' }
    })

  const delaiMoyenManager = delaisManager.length > 0 ? 
    delaisManager.reduce((sum, c) => sum + c.delaiValidation, 0) / delaisManager.length : 0

  const delaiMoyenRH = delaisRH.length > 0 ? 
    delaisRH.reduce((sum, c) => sum + c.delaiValidation, 0) / delaisRH.length : 0

  // Répartition par statut final
  const repartitionStatuts = congesValides.reduce((acc, conge) => {
    const statut = conge.statut
    if (!acc[statut]) acc[statut] = 0
    acc[statut]++
    return acc
  }, {} as Record<string, number>)

  const totalValidations = congesValides.length
  const tauxApprobation = totalValidations > 0 ? 
    ((repartitionStatuts.VALIDE || 0) / totalValidations) * 100 : 0

  return {
    global: {
      totalValidations,
      delaiMoyenManager: Math.round(delaiMoyenManager * 100) / 100,
      delaiMoyenRH: Math.round(delaiMoyenRH * 100) / 100,
      tauxApprobation: Math.round(tauxApprobation * 100) / 100
    },
    details: {
      repartitionStatuts: Object.entries(repartitionStatuts).map(([statut, nombre]) => ({
        statut,
        nombre,
        pourcentage: Math.round((nombre / totalValidations) * 100 * 100) / 100
      })),
      distributionDelaisManager: calculerDistributionDelais(delaisManager.map(d => d.delaiValidation)),
      distributionDelaisRH: calculerDistributionDelais(delaisRH.map(d => d.delaiValidation))
    }
  }
}

/**
 * Analyse la performance des managers
 */
async function analyserPerformanceManagers(userId: string, userRole: string, equipeId: string | null, dateDebut: Date, dateFin: Date) {
  // Récupérer tous les managers qui ont validé dans la période
  const managersActifs = await prisma.user.findMany({
    where: {
      role: {
        in: ['MANAGER', 'ADMIN_RH', 'ADMIN']
      },
      OR: [
        {
          validationsPointages: {
            some: {
              dateValidation: {
                gte: dateDebut,
                lte: dateFin
              }
            }
          }
        },
        {
          validationsCongesManager: {
            some: {
              dateValidationManager: {
                gte: dateDebut,
                lte: dateFin
              }
            }
          }
        }
      ]
    },
    include: {
      validationsPointages: {
        where: {
          dateValidation: {
            gte: dateDebut,
            lte: dateFin
          }
        }
      },
      validationsCongesManager: {
        where: {
          dateValidationManager: {
            gte: dateDebut,
            lte: dateFin
          }
        }
      }
    }
  })

  const performanceManagers = managersActifs.map(manager => {
    const validationsPointages = manager.validationsPointages.length
    const validationsConges = manager.validationsCongesManager.length
    const totalValidations = validationsPointages + validationsConges

    // Calculer le taux d'approbation
    const approbationsPointages = manager.validationsPointages.filter(p => p.statut === 'VALIDE').length
    const approbationsConges = manager.validationsCongesManager.filter(c => c.statut === 'VALIDE').length
    const totalApprobations = approbationsPointages + approbationsConges
    const tauxApprobation = totalValidations > 0 ? (totalApprobations / totalValidations) * 100 : 0

    // Calculer le délai moyen
    const delaisPointages = manager.validationsPointages
      .filter(p => p.dateValidation)
      .map(p => (p.dateValidation!.getTime() - p.createdAt.getTime()) / (1000 * 60 * 60 * 24))
    
    const delaisConges = manager.validationsCongesManager
      .filter(c => c.dateValidationManager)
      .map(c => (c.dateValidationManager!.getTime() - c.createdAt.getTime()) / (1000 * 60 * 60 * 24))

    const tousDelais = [...delaisPointages, ...delaisConges]
    const delaiMoyen = tousDelais.length > 0 ? 
      tousDelais.reduce((sum, d) => sum + d, 0) / tousDelais.length : 0

    return {
      manager: manager.name,
      validationsPointages,
      validationsConges,
      totalValidations,
      tauxApprobation: Math.round(tauxApprobation * 100) / 100,
      delaiMoyen: Math.round(delaiMoyen * 100) / 100
    }
  }).sort((a, b) => b.totalValidations - a.totalValidations)

  return performanceManagers.slice(0, 10) // Top 10
}

/**
 * Analyse l'évolution des volumes de traitement
 */
async function analyserEvolutionVolumes(userId: string, userRole: string, equipeId: string | null, dateDebut: Date, dateFin: Date) {
  const semaines = Math.ceil((dateFin.getTime() - dateDebut.getTime()) / (7 * 24 * 60 * 60 * 1000))
  const evolution = []

  for (let i = 0; i < semaines; i++) {
    const debutSemaine = new Date(dateDebut)
    debutSemaine.setDate(dateDebut.getDate() + (i * 7))
    
    const finSemaine = new Date(debutSemaine)
    finSemaine.setDate(debutSemaine.getDate() + 6)
    if (finSemaine > dateFin) {
      finSemaine.setTime(dateFin.getTime())
    }

    // Compter les validations de pointages
    let wherePointages: any = {
      dateValidation: {
        gte: debutSemaine,
        lte: finSemaine
      },
      valideParManagerId: { not: null }
    }

    if (userRole === 'MANAGER') {
      wherePointages.valideParManagerId = userId
    }

    const validationsPointages = await prisma.pointage.count({
      where: wherePointages
    })

    // Compter les validations de congés
    let whereConges: any = {
      OR: [
        {
          dateValidationManager: {
            gte: debutSemaine,
            lte: finSemaine
          }
        },
        {
          dateValidationRH: {
            gte: debutSemaine,
            lte: finSemaine
          }
        }
      ]
    }

    if (userRole === 'MANAGER') {
      whereConges.valideParManagerId = userId
    }

    const validationsConges = await prisma.conge.count({
      where: whereConges
    })

    evolution.push({
      semaine: `S${i + 1}`,
      debut: debutSemaine.toISOString().split('T')[0],
      fin: finSemaine.toISOString().split('T')[0],
      validationsPointages,
      validationsConges,
      totalValidations: validationsPointages + validationsConges
    })
  }

  return evolution
}

/**
 * Calcule la distribution des délais de validation
 */
function calculerDistributionDelais(delais: number[]) {
  if (delais.length === 0) return []

  const tranches = [
    { label: '< 1 jour', min: 0, max: 1, count: 0 },
    { label: '1-2 jours', min: 1, max: 2, count: 0 },
    { label: '2-5 jours', min: 2, max: 5, count: 0 },
    { label: '5-10 jours', min: 5, max: 10, count: 0 },
    { label: '> 10 jours', min: 10, max: 365, count: 0 }
  ]

  delais.forEach(delai => {
    const tranche = tranches.find(t => delai >= t.min && delai < t.max)
    if (tranche) {
      tranche.count++
    }
  })

  return tranches.map(t => ({
    tranche: t.label,
    nombre: t.count,
    pourcentage: Math.round((t.count / delais.length) * 100 * 100) / 100
  }))
}