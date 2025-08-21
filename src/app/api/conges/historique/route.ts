import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { validateFiltresCongesEmploye } from '@/lib/validations/conge'

/**
 * API pour récupérer l'historique des congés d'un employé
 * GET /api/conges/historique?annee=2024&statut=EN_ATTENTE&typeConge=CP
 * Accessible à tous les employés pour leur propre historique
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

    const userId = session.user.id
    const url = new URL(request.url)
    
    // Récupération des paramètres de requête
    const anneeParam = url.searchParams.get('annee')
    const statutParam = url.searchParams.get('statut')
    const typeCongeParam = url.searchParams.get('typeConge')
    const dateDebut = url.searchParams.get('dateDebut')
    const dateFin = url.searchParams.get('dateFin')
    const limit = parseInt(url.searchParams.get('limit') || '30')
    const page = parseInt(url.searchParams.get('page') || '1')
    const offset = (page - 1) * limit

    // Construction de l'objet filtres
    const filtresData: any = {}
    
    if (anneeParam) {
      const annee = parseInt(anneeParam, 10)
      if (!isNaN(annee)) {
        filtresData.annee = annee
      }
    }
    
    if (statutParam) {
      filtresData.statut = statutParam
    }
    
    if (typeCongeParam) {
      filtresData.typeConge = typeCongeParam
    }

    // Validation des filtres (optionnelle mais recommandée)
    const validation = validateFiltresCongesEmploye(filtresData)
    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error },
        { status: 400 }
      )
    }

    // Construction des critères de requête
    const whereClause: any = {
      userId
    }

    // Filtre par dates personnalisées ou année
    if (dateDebut && dateFin) {
      whereClause.dateDebut = {
        gte: new Date(dateDebut),
        lte: new Date(dateFin)
      }
    } else if (validation.data.annee) {
      const debutAnnee = new Date(validation.data.annee, 0, 1)
      const finAnnee = new Date(validation.data.annee, 11, 31, 23, 59, 59)
      
      whereClause.dateDebut = {
        gte: debutAnnee,
        lte: finAnnee
      }
    }

    // Filtre par statut
    if (validation.data.statut) {
      whereClause.statut = validation.data.statut
    }

    // Filtre par type de congé
    if (validation.data.typeConge) {
      whereClause.typeConge = validation.data.typeConge
    }

    // Compter le total pour la pagination
    const totalConges = await prisma.conge.count({
      where: whereClause
    })

    // Récupération des congés avec informations de validation
    const conges = await prisma.conge.findMany({
      where: whereClause,
      include: {
        valideParManager: {
          select: {
            id: true,
            name: true
          }
        }
      },
      orderBy: [
        { updatedAt: 'desc' },
        { createdAt: 'desc' },
        { dateDebut: 'desc' }
      ],
      take: limit,
      skip: offset
    })

    // Formatage des données pour la réponse
    const congesFormates = conges.map(conge => ({
      id: conge.id,
      typeConge: conge.typeConge,
      dateDebut: conge.dateDebut.toISOString().split('T')[0], // Format YYYY-MM-DD
      dateFin: conge.dateFin.toISOString().split('T')[0],
      nbJours: conge.nbJours,
      motif: conge.motif,
      statut: conge.statut,
      createdAt: conge.createdAt.toISOString(),
      updatedAt: conge.updatedAt?.toISOString(),
      // Informations de validation manager
      valideParManager: conge.valideParManager,
      dateValidationManager: conge.dateValidationManager?.toISOString().split('T')[0],
      commentaireManager: conge.commentaireManager,
      // Informations de validation RH
      dateValidationRH: conge.dateValidationRH?.toISOString().split('T')[0],
      commentaireRH: conge.commentaireRH
    }))

    // Statistiques pour l'affichage
    const stats = {
      total: conges.length,
      enAttente: conges.filter(c => c.statut === 'EN_ATTENTE').length,
      valides: conges.filter(c => c.statut === 'VALIDE_RH').length,
      rejetes: conges.filter(c => c.statut === 'REJETE').length,
      annules: conges.filter(c => c.statut === 'ANNULE').length,
      totalJours: conges
        .filter(c => c.statut === 'VALIDE_RH')
        .reduce((sum, c) => sum + c.nbJours, 0)
    }

    return NextResponse.json({
      success: true,
      conges: congesFormates,
      total: totalConges,
      pagination: {
        total: totalConges,
        limit,
        page,
        offset,
        totalPages: Math.ceil(totalConges / limit),
        hasMore: offset + conges.length < totalConges
      },
      stats,
      filtres: validation.data
    }, { status: 200 })

  } catch (error) {
    console.error('Erreur lors de la récupération de l\'historique des congés:', error)
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    )
  }
}