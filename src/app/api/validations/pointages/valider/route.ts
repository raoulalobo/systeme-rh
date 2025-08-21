import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { validateValidationPointage } from '@/lib/validations/pointage'

/**
 * API pour valider un pointage par le manager
 * POST /api/validations/pointages/valider
 * Accessible aux MANAGER, ADMIN_RH, ADMIN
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

    // Vérification des permissions manager
    const userRole = session.user.role
    if (!['MANAGER', 'ADMIN_RH', 'ADMIN'].includes(userRole)) {
      return NextResponse.json(
        { error: 'Accès interdit - Rôle manager requis' },
        { status: 403 }
      )
    }

    // Récupération et validation des données
    const requestData = await request.json()
    
    // On force l'action à VALIDER pour cette route
    const dataWithAction = {
      ...requestData,
      action: 'VALIDER'
    }
    
    const validation = validateValidationPointage(dataWithAction)
    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error },
        { status: 400 }
      )
    }

    const { pointageId, commentaire } = validation.data

    // Vérification de l'existence du pointage
    const pointageExistant = await prisma.pointage.findUnique({
      where: { id: pointageId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    })

    if (!pointageExistant) {
      return NextResponse.json(
        { error: 'Pointage introuvable' },
        { status: 404 }
      )
    }

    // Vérification du statut (doit être CLOTURE pour être validable)
    if (pointageExistant.statut !== 'CLOTURE') {
      return NextResponse.json(
        { error: 'Ce pointage ne peut pas être validé (statut: ' + pointageExistant.statut + ')' },
        { status: 400 }
      )
    }

    // Vérifier que le manager peut valider ce pointage (équipe)
    if (userRole === 'MANAGER') {
      // Récupérer les informations de l'employé pour vérifier le managerId
      const employeAvecManager = await prisma.user.findUnique({
        where: { id: pointageExistant.userId },
        select: { 
          managerId: true,
          name: true,
          matricule: true 
        }
      })

      if (!employeAvecManager || employeAvecManager.managerId !== session.user.id) {
        return NextResponse.json(
          { error: 'Vous ne pouvez valider que les pointages de votre équipe directe' },
          { status: 403 }
        )
      }
    }

    // Mise à jour du pointage avec validation
    const pointageValide = await prisma.pointage.update({
      where: { id: pointageId },
      data: {
        statut: 'VALIDE',
        valideParManagerId: session.user.id,
        dateValidation: new Date(),
        commentaireValidation: commentaire
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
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
    console.log(`Pointage ${pointageId} validé par ${session.user.name} (${session.user.id})`)

    return NextResponse.json({
      success: true,
      message: 'Pointage validé avec succès',
      pointage: pointageValide
    }, { status: 200 })

  } catch (error) {
    console.error('Erreur lors de la validation du pointage:', error)
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    )
  }
}