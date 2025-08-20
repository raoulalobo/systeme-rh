import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { validateAnnulationConge } from '@/lib/validations/conge'

/**
 * API pour annuler une demande de congé
 * POST /api/conges/annuler
 * Accessible aux employés pour leurs propres demandes en attente
 */
export async function POST(request: NextRequest) {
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

    // Récupération et validation des données
    const requestData = await request.json()
    const validation = validateAnnulationConge(requestData)
    
    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error },
        { status: 400 }
      )
    }

    const { congeId, motifAnnulation } = validation.data

    // Vérifier que le congé existe et appartient à l'utilisateur
    const conge = await prisma.conge.findUnique({
      where: {
        id: congeId
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            matricule: true
          }
        }
      }
    })

    if (!conge) {
      return NextResponse.json(
        { error: 'Demande de congé non trouvée' },
        { status: 404 }
      )
    }

    // Vérifier que la demande appartient bien à l'utilisateur connecté
    if (conge.userId !== userId) {
      return NextResponse.json(
        { error: 'Vous ne pouvez annuler que vos propres demandes' },
        { status: 403 }
      )
    }

    // Vérifier que la demande peut être annulée (statut EN_ATTENTE seulement)
    if (conge.statut !== 'EN_ATTENTE') {
      return NextResponse.json(
        { 
          error: `Impossible d'annuler une demande avec le statut "${conge.statut}". Seules les demandes "EN_ATTENTE" peuvent être annulées.`,
          statutActuel: conge.statut
        },
        { status: 400 }
      )
    }

    // Vérifier que la date de début n'est pas déjà passée
    const aujourd_hui = new Date()
    aujourd_hui.setHours(0, 0, 0, 0)
    
    if (conge.dateDebut <= aujourd_hui) {
      return NextResponse.json(
        { error: 'Impossible d\'annuler une demande dont la date de début est déjà passée' },
        { status: 400 }
      )
    }

    // Mettre à jour le statut de la demande
    const congeAnnule = await prisma.conge.update({
      where: {
        id: congeId
      },
      data: {
        statut: 'ANNULE',
        commentaireRH: `Annulé par l'employé le ${new Date().toISOString().split('T')[0]}. Motif: ${motifAnnulation}`,
        updatedAt: new Date()
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            matricule: true
          }
        }
      }
    })

    // Log de l'action pour audit
    console.log(`Demande de congé annulée: ${congeAnnule.id} par ${conge.user.name} (${userId}) - ${conge.nbJours} jours du ${conge.dateDebut.toISOString().split('T')[0]} au ${conge.dateFin.toISOString().split('T')[0]}. Motif: ${motifAnnulation}`)

    return NextResponse.json({
      success: true,
      message: 'Demande de congé annulée avec succès',
      conge: {
        id: congeAnnule.id,
        statut: congeAnnule.statut,
        typeConge: congeAnnule.typeConge,
        dateDebut: congeAnnule.dateDebut,
        dateFin: congeAnnule.dateFin,
        nbJours: congeAnnule.nbJours,
        motifAnnulation
      }
    }, { status: 200 })

  } catch (error) {
    console.error('Erreur lors de l\'annulation de la demande de congé:', error)
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    )
  }
}