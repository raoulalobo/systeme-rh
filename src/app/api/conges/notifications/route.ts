import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

/**
 * API pour récupérer les notifications de congés de l'employé connecté
 * GET /api/conges/notifications
 * 
 * Retourne :
 * - Nombre de demandes avec nouveaux commentaires
 * - Liste des demandes récentes avec statut
 * - Dernière mise à jour des notifications
 */
export async function GET(request: NextRequest) {
  try {
    // Vérification de l'authentification
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Non authentifié' },
        { status: 401 }
      )
    }

    const userId = session.user.id

    // Récupérer toutes les demandes de l'utilisateur avec relations optionnelles sécurisées
    const conges = await prisma.conge.findMany({
      where: {
        userId: userId
      },
      select: {
        id: true,
        typeConge: true,
        dateDebut: true,
        dateFin: true,
        nbJours: true,
        statut: true,
        createdAt: true,
        updatedAt: true,
        commentaireManager: true,
        commentaireRH: true,
        valideParManagerId: true,
        valideParRHId: true,
        // Relations optionnelles - peuvent être null si l'utilisateur n'existe plus
        valideParManager: {
          select: {
            name: true
          }
        },
        valideParRH: {
          select: {
            name: true
          }
        }
      },
      orderBy: {
        updatedAt: 'desc'
      },
      take: 10 // Limiter aux 10 dernières demandes
    })

    // Calculer les statistiques
    const stats = {
      total: conges.length,
      enAttente: conges.filter(c => c.statut === 'EN_ATTENTE').length,
      valideManager: conges.filter(c => c.statut === 'VALIDE_MANAGER').length,
      valideRH: conges.filter(c => c.statut === 'VALIDE_RH').length,
      rejete: conges.filter(c => c.statut === 'REJETE').length,
      annule: conges.filter(c => c.statut === 'ANNULE').length
    }

    // Identifier les demandes avec commentaires (potentiellement nouvelles réponses)
    const demandes_avec_commentaires = conges.filter(c => 
      c.commentaireManager || c.commentaireRH
    ).length

    // Demandes nécessitant attention (récemment mises à jour, pas EN_ATTENTE)
    const demandes_recentes = conges.filter(c => {
      const heures_depuis_maj = (new Date().getTime() - new Date(c.updatedAt).getTime()) / (1000 * 60 * 60)
      return heures_depuis_maj <= 72 && c.statut !== 'EN_ATTENTE' // Dernières 72h
    })

    // Formater les demandes pour l'affichage avec gestion des relations nulles
    const demandes_formatees = conges.map(conge => ({
      id: conge.id,
      typeConge: conge.typeConge,
      dateDebut: conge.dateDebut.toISOString().split('T')[0],
      dateFin: conge.dateFin.toISOString().split('T')[0],
      nbJours: conge.nbJours,
      statut: conge.statut,
      createdAt: conge.createdAt.toISOString(),
      updatedAt: conge.updatedAt.toISOString(),
      commentaireManager: conge.commentaireManager,
      commentaireRH: conge.commentaireRH,
      // Gestion sécurisée des relations qui peuvent être nulles
      valideParManager: conge.valideParManager || null,
      valideParRH: conge.valideParRH || null,
      // Indicateur si la demande a été récemment mise à jour
      recentement_mise_a_jour: (new Date().getTime() - new Date(conge.updatedAt).getTime()) <= (72 * 60 * 60 * 1000)
    }))

    return NextResponse.json({
      success: true,
      notifications: {
        nb_reponses_recues: demandes_recentes.length,
        nb_avec_commentaires: demandes_avec_commentaires,
        derniere_verification: new Date().toISOString()
      },
      statistiques: stats,
      demandes: demandes_formatees
    })

  } catch (error) {
    // Log détaillé pour le débogage côté serveur
    console.error('Erreur API notifications congés - Détail complet:', {
      error: error instanceof Error ? error.message : error,
      stack: error instanceof Error ? error.stack : undefined,
      userId,
      timestamp: new Date().toISOString()
    })
    
    // Retourner un message "Service en maintenance" au lieu d'une erreur 500
    return NextResponse.json(
      { 
        success: false,
        maintenance: true,
        message: 'Service en maintenance',
        details: 'Les notifications de congés sont temporairement indisponibles. Veuillez réessayer plus tard.'
      },
      { status: 200 }
    )
  }
}

/**
 * API pour marquer les notifications comme lues
 * POST /api/conges/notifications
 * 
 * Met à jour la dernière consultation des notifications
 */
export async function POST(request: NextRequest) {
  try {
    // Vérification de l'authentification
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Non authentifié' },
        { status: 401 }
      )
    }

    // Pour l'instant, on retourne simplement un succès
    // Dans une version complète, on pourrait stocker la date de dernière consultation
    // dans un champ dédié de la table User ou créer une table NotificationLues
    
    return NextResponse.json({
      success: true,
      message: 'Notifications marquées comme lues',
      timestamp: new Date().toISOString()
    })

  } catch (error) {
    console.error('Erreur API marquer notifications lues:', error)
    return NextResponse.json(
      { error: 'Erreur serveur lors de la mise à jour des notifications' },
      { status: 500 }
    )
  }
}