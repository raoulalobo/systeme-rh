import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { validateValidationConge } from '@/lib/validations/conge'

/**
 * API pour valider une demande de congé
 * POST /api/validations/conges/valider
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

    const validateurId = session.user.id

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

    if (action !== 'VALIDER') {
      return NextResponse.json(
        { error: 'Cette API est réservée à la validation. Utilisez l\'API de rejet pour rejeter.' },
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
      // Le manager ne peut valider que les congés de son équipe directe
      if (conge.user.managerId !== validateurId) {
        return NextResponse.json(
          { error: 'Vous ne pouvez valider que les congés de votre équipe directe' },
          { status: 403 }
        )
      }

      // Vérifier que le congé est en attente et pas déjà validé par ce manager
      if (conge.statut !== 'EN_ATTENTE') {
        return NextResponse.json(
          { 
            error: `Impossible de valider une demande avec le statut "${conge.statut}". Seules les demandes "EN_ATTENTE" peuvent être validées par le manager.`,
            statutActuel: conge.statut
          },
          { status: 400 }
        )
      }

      if (conge.valideParManagerId === validateurId) {
        return NextResponse.json(
          { error: 'Vous avez déjà validé cette demande' },
          { status: 400 }
        )
      }
    } else {
      // ADMIN_RH et ADMIN peuvent valider tous les congés
      if (!['EN_ATTENTE', 'VALIDE_MANAGER'].includes(conge.statut)) {
        return NextResponse.json(
          { 
            error: `Impossible de valider une demande avec le statut "${conge.statut}". Seules les demandes "EN_ATTENTE" ou "VALIDE_MANAGER" peuvent être validées.`,
            statutActuel: conge.statut
          },
          { status: 400 }
        )
      }
    }

    // Vérifier que la date de début n'est pas déjà passée
    const aujourd_hui = new Date()
    aujourd_hui.setHours(0, 0, 0, 0)
    
    if (conge.dateDebut <= aujourd_hui) {
      return NextResponse.json(
        { error: 'Impossible de valider une demande dont la date de début est déjà passée' },
        { status: 400 }
      )
    }

    // Déterminer le nouveau statut selon le rôle du validateur
    let nouveauStatut: string
    let updateData: any = {
      updatedAt: new Date()
    }

    if (userRole === 'MANAGER') {
      // Validation manager : passe en VALIDE_MANAGER
      nouveauStatut = 'VALIDE_MANAGER'
      updateData.statut = nouveauStatut
      updateData.valideParManagerId = validateurId
      updateData.dateValidationManager = new Date()
      updateData.commentaireManager = commentaire
    } else {
      // Validation RH : passe directement en VALIDE_RH
      nouveauStatut = 'VALIDE_RH'
      updateData.statut = nouveauStatut
      updateData.dateValidationRH = new Date()
      updateData.commentaireRH = commentaire

      // Si pas encore validé par un manager, on l'indique aussi
      if (!conge.valideParManagerId) {
        updateData.valideParManagerId = validateurId
        updateData.dateValidationManager = new Date()
        updateData.commentaireManager = `Validé directement par RH: ${commentaire}`
      }
    }

    // Mettre à jour la demande
    const congeValide = await prisma.conge.update({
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
    const typeValidation = userRole === 'MANAGER' ? 'Manager' : 'RH'
    console.log(`Demande de congé validée (${typeValidation}): ${congeValide.id} par ${session.user.name} (${validateurId}) - Employé: ${conge.user.name} - ${conge.nbJours} jour(s) du ${conge.dateDebut.toISOString().split('T')[0]} au ${conge.dateFin.toISOString().split('T')[0]}. Nouveau statut: ${nouveauStatut}`)

    // Message de réponse adapté selon le niveau de validation
    let message: string
    if (userRole === 'MANAGER') {
      message = 'Demande de congé validée par le manager. En attente de validation RH.'
    } else {
      message = 'Demande de congé validée définitivement par RH.'
    }

    return NextResponse.json({
      success: true,
      message,
      conge: {
        id: congeValide.id,
        statut: congeValide.statut,
        typeConge: congeValide.typeConge,
        dateDebut: congeValide.dateDebut,
        dateFin: congeValide.dateFin,
        nbJours: congeValide.nbJours,
        employe: {
          name: congeValide.user.name,
          matricule: congeValide.user.matricule
        },
        validationManager: {
          date: congeValide.dateValidationManager,
          par: congeValide.valideParManager?.name,
          commentaire: congeValide.commentaireManager
        },
        validationRH: congeValide.dateValidationRH ? {
          date: congeValide.dateValidationRH,
          commentaire: congeValide.commentaireRH
        } : null
      }
    }, { status: 200 })

  } catch (error) {
    console.error('Erreur lors de la validation de la demande de congé:', error)
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    )
  }
}