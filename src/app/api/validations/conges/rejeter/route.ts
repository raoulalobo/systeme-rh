import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { validateValidationConge } from '@/lib/validations/conge'

/**
 * API pour rejeter une demande de congé
 * POST /api/validations/conges/rejeter
 * Accessible aux MANAGER, ADMIN_RH et ADMIN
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

    // Vérification des permissions
    const userRole = session.user.role
    if (!['MANAGER', 'ADMIN_RH', 'ADMIN'].includes(userRole)) {
      return NextResponse.json(
        { error: 'Permissions insuffisantes. Accès réservé aux managers et administrateurs RH.' },
        { status: 403 }
      )
    }

    const rejetantId = session.user.id

    // Récupération et validation des données
    const requestData = await request.json()
    const validation = validateValidationConge(requestData)
    
    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error },
        { status: 400 }
      )
    }

    const { congeId, action, commentaire } = validation.data

    if (action !== 'REJETER') {
      return NextResponse.json(
        { error: 'Cette API est réservée au rejet. Utilisez l\'API de validation pour valider.' },
        { status: 400 }
      )
    }

    // Récupérer le congé avec les informations utilisateur
    const conge = await prisma.conge.findUnique({
      where: {
        id: congeId
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            matricule: true,
            managerId: true,
            manager: {
              select: {
                id: true,
                name: true
              }
            }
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

    // Vérifications de permissions selon le rôle
    if (userRole === 'MANAGER') {
      // Le manager ne peut rejeter que les congés de son équipe directe
      if (conge.user.managerId !== rejetantId) {
        return NextResponse.json(
          { error: 'Vous ne pouvez rejeter que les congés de votre équipe directe' },
          { status: 403 }
        )
      }

      // Vérifier que le congé peut être rejeté par le manager
      if (!['EN_ATTENTE', 'VALIDE_MANAGER'].includes(conge.statut)) {
        return NextResponse.json(
          { 
            error: `Impossible de rejeter une demande avec le statut "${conge.statut}". Seules les demandes "EN_ATTENTE" ou "VALIDE_MANAGER" peuvent être rejetées.`,
            statutActuel: conge.statut
          },
          { status: 400 }
        )
      }
    } else {
      // ADMIN_RH et ADMIN peuvent rejeter tous les congés sauf ceux déjà traités définitivement
      if (!['EN_ATTENTE', 'VALIDE_MANAGER'].includes(conge.statut)) {
        return NextResponse.json(
          { 
            error: `Impossible de rejeter une demande avec le statut "${conge.statut}". Seules les demandes "EN_ATTENTE" ou "VALIDE_MANAGER" peuvent être rejetées.`,
            statutActuel: conge.statut
          },
          { status: 400 }
        )
      }
    }

    // Vérifier que la date de début n'est pas déjà passée (sauf pour les ADMIN qui peuvent traiter l'historique)
    if (userRole === 'MANAGER') {
      const aujourd_hui = new Date()
      aujourd_hui.setHours(0, 0, 0, 0)
      
      if (conge.dateDebut <= aujourd_hui) {
        return NextResponse.json(
          { error: 'Impossible de rejeter une demande dont la date de début est déjà passée' },
          { status: 400 }
        )
      }
    }

    // Préparer les données de mise à jour
    const updateData: any = {
      statut: 'REJETE',
      updatedAt: new Date()
    }

    // Enregistrer qui a rejeté et quand selon le rôle
    if (userRole === 'MANAGER') {
      updateData.valideParManagerId = rejetantId
      updateData.dateValidationManager = new Date()
      updateData.commentaireManager = `REJETÉ: ${commentaire}`
    } else {
      // Pour RH, on enregistre le rejet dans les deux niveaux si pas encore fait
      if (!conge.valideParManagerId) {
        updateData.valideParManagerId = rejetantId
        updateData.dateValidationManager = new Date()
        updateData.commentaireManager = `REJETÉ par RH: ${commentaire}`
      }
      updateData.dateValidationRH = new Date()
      updateData.commentaireRH = `REJETÉ: ${commentaire}`
    }

    // Mettre à jour la demande
    const congeRejete = await prisma.conge.update({
      where: {
        id: congeId
      },
      data: updateData,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            matricule: true
          }
        },
        valideParManager: {
          select: {
            id: true,
            name: true
          }
        }
      }
    })

    // Log de l'action pour audit
    const typeRejet = userRole === 'MANAGER' ? 'Manager' : 'RH'
    console.log(`Demande de congé rejetée (${typeRejet}): ${congeRejete.id} par ${session.user.name} (${rejetantId}) - Employé: ${conge.user.name} - ${conge.nbJours} jour(s) du ${conge.dateDebut.toISOString().split('T')[0]} au ${conge.dateFin.toISOString().split('T')[0]}. Motif: ${commentaire}`)

    // Message de réponse adapté selon qui rejette
    const message = userRole === 'MANAGER' 
      ? 'Demande de congé rejetée par le manager.'
      : 'Demande de congé rejetée par RH.'

    return NextResponse.json({
      success: true,
      message,
      conge: {
        id: congeRejete.id,
        statut: congeRejete.statut,
        typeConge: congeRejete.typeConge,
        dateDebut: congeRejete.dateDebut,
        dateFin: congeRejete.dateFin,
        nbJours: congeRejete.nbJours,
        employe: {
          name: congeRejete.user.name,
          matricule: congeRejete.user.matricule
        },
        rejet: {
          date: userRole === 'MANAGER' ? congeRejete.dateValidationManager : congeRejete.dateValidationRH,
          par: session.user.name,
          commentaire: commentaire,
          niveau: typeRejet
        }
      }
    }, { status: 200 })

  } catch (error) {
    console.error('Erreur lors du rejet de la demande de congé:', error)
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    )
  }
}