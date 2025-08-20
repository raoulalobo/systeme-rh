import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { validateFiltresCongesEquipe } from '@/lib/validations/conge'

/**
 * API pour récupérer les demandes de congés de l'équipe pour validation
 * GET /api/validations/conges/equipe?dateDebut=2024-01-01&dateFin=2024-12-31&statut=EN_ATTENTE
 * Accessible aux MANAGER, ADMIN_RH et ADMIN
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
        { error: 'Permissions insuffisantes. Accès réservé aux managers et administrateurs RH.' },
        { status: 403 }
      )
    }

    const userId = session.user.id
    const url = new URL(request.url)
    
    // Récupération des paramètres de filtres
    const filtresData: any = {}
    
    const dateDebutParam = url.searchParams.get('dateDebut')
    const dateFinParam = url.searchParams.get('dateFin')
    const employeIdParam = url.searchParams.get('employeId')
    const statutParam = url.searchParams.get('statut')
    const typeCongeParam = url.searchParams.get('typeConge')

    if (dateDebutParam) filtresData.dateDebut = dateDebutParam
    if (dateFinParam) filtresData.dateFin = dateFinParam
    if (employeIdParam) filtresData.employeId = employeIdParam
    if (statutParam) filtresData.statut = statutParam
    if (typeCongeParam) filtresData.typeConge = typeCongeParam

    // Validation des filtres
    const validation = validateFiltresCongesEquipe(filtresData)
    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error },
        { status: 400 }
      )
    }

    const filtres = validation.data

    // Construction des critères de recherche selon le rôle
    let whereClause: any = {}

    if (userRole === 'MANAGER') {
      // Les managers ne voient que les congés de leur équipe directe
      const employes = await prisma.user.findMany({
        where: {
          managerId: userId
        },
        select: {
          id: true
        }
      })

      if (employes.length === 0) {
        return NextResponse.json({
          success: true,
          conges: [],
          stats: { total: 0, enAttente: 0, traites: 0 },
          message: 'Aucun employé sous votre management'
        }, { status: 200 })
      }

      whereClause.userId = {
        in: employes.map(e => e.id)
      }
    } else {
      // ADMIN_RH et ADMIN voient tous les congés
      // Pas de restriction sur userId
    }

    // Application des filtres
    if (filtres.employeId) {
      if (userRole === 'MANAGER') {
        // Vérifier que l'employé fait bien partie de l'équipe
        const employe = await prisma.user.findUnique({
          where: {
            id: filtres.employeId,
            managerId: userId
          }
        })
        
        if (!employe) {
          return NextResponse.json(
            { error: 'Cet employé ne fait pas partie de votre équipe' },
            { status: 403 }
          )
        }
      }
      whereClause.userId = filtres.employeId
    }

    if (filtres.statut) {
      whereClause.statut = filtres.statut
    }

    if (filtres.typeConge) {
      whereClause.typeConge = filtres.typeConge
    }

    // Filtres de dates (sur dateDebut par défaut)
    if (filtres.dateDebut || filtres.dateFin) {
      whereClause.dateDebut = {}
      
      if (filtres.dateDebut) {
        whereClause.dateDebut.gte = new Date(filtres.dateDebut)
      }
      
      if (filtres.dateFin) {
        whereClause.dateDebut.lte = new Date(filtres.dateFin)
      }
    } else {
      // Par défaut, prendre les 3 derniers mois et les 6 prochains mois
      const maintenant = new Date()
      const il_y_a_3_mois = new Date()
      il_y_a_3_mois.setMonth(maintenant.getMonth() - 3)
      
      const dans_6_mois = new Date()
      dans_6_mois.setMonth(maintenant.getMonth() + 6)

      whereClause.dateDebut = {
        gte: il_y_a_3_mois,
        lte: dans_6_mois
      }
    }

    // Récupération des congés avec informations complètes
    const conges = await prisma.conge.findMany({
      where: whereClause,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            matricule: true,
            manager: {
              select: {
                id: true,
                name: true
              }
            }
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
        { createdAt: 'desc' },
        { dateDebut: 'asc' }
      ]
    })

    // Formatage des données pour la réponse
    const congesFormates = conges.map(conge => ({
      id: conge.id,
      employe: {
        id: conge.user.id,
        name: conge.user.name,
        matricule: conge.user.matricule,
        manager: conge.user.manager
      },
      typeConge: conge.typeConge,
      dateDebut: conge.dateDebut.toISOString().split('T')[0],
      dateFin: conge.dateFin.toISOString().split('T')[0],
      nbJours: conge.nbJours,
      motif: conge.motif,
      statut: conge.statut,
      createdAt: conge.createdAt,
      // Validation manager
      valideParManager: conge.valideParManager,
      dateValidationManager: conge.dateValidationManager,
      commentaireManager: conge.commentaireManager,
      // Validation RH
      dateValidationRH: conge.dateValidationRH,
      commentaireRH: conge.commentaireRH,
      // Statut de validation pour le manager connecté
      peutValider: ['EN_ATTENTE'].includes(conge.statut) && 
                   (userRole !== 'MANAGER' || conge.valideParManagerId !== userId),
      peutRejeter: ['EN_ATTENTE', 'VALIDE_MANAGER'].includes(conge.statut) &&
                   (userRole !== 'MANAGER' || conge.valideParManagerId !== userId)
    }))

    // Statistiques pour l'affichage
    const stats = {
      total: conges.length,
      enAttente: conges.filter(c => c.statut === 'EN_ATTENTE').length,
      valideManager: conges.filter(c => c.statut === 'VALIDE_MANAGER').length,
      valideRH: conges.filter(c => c.statut === 'VALIDE_RH').length,
      rejetes: conges.filter(c => c.statut === 'REJETE').length,
      annules: conges.filter(c => c.statut === 'ANNULE').length,
      peutValider: congesFormates.filter(c => c.peutValider).length,
      totalJours: conges.reduce((sum, c) => sum + c.nbJours, 0)
    }

    // Récupération des employés de l'équipe pour les filtres
    let employesEquipe: any[] = []
    if (userRole === 'MANAGER') {
      const employes = await prisma.user.findMany({
        where: {
          managerId: userId
        },
        select: {
          id: true,
          name: true,
          matricule: true
        },
        orderBy: {
          name: 'asc'
        }
      })
      employesEquipe = employes
    } else {
      // Pour ADMIN_RH, récupérer tous les employés ayant fait des demandes
      const employesUniques = [...new Set(conges.map(c => c.userId))]
      const employes = await prisma.user.findMany({
        where: {
          id: {
            in: employesUniques
          }
        },
        select: {
          id: true,
          name: true,
          matricule: true
        },
        orderBy: {
          name: 'asc'
        }
      })
      employesEquipe = employes
    }

    return NextResponse.json({
      success: true,
      conges: congesFormates,
      stats,
      employesEquipe,
      filtres: filtres,
      userRole
    }, { status: 200 })

  } catch (error) {
    console.error('Erreur lors de la récupération des congés d\'équipe:', error)
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    )
  }
}