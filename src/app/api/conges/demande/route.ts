import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { validateDemandeConge, calculerJoursOuvrables, estWeekend } from '@/lib/validations/conge'

/**
 * API pour créer une demande de congé
 * POST /api/conges/demande
 * Accessible à tous les employés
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
    const validation = validateDemandeConge(requestData)
    
    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error },
        { status: 400 }
      )
    }

    const { typeConge, dateDebut, dateFin, motif } = validation.data

    // Conversion des dates
    const debut = new Date(dateDebut)
    const fin = new Date(dateFin)

    // Vérifications de cohérence des dates
    if (estWeekend(debut) || estWeekend(fin)) {
      return NextResponse.json(
        { error: 'Les congés ne peuvent pas commencer ou finir un weekend' },
        { status: 400 }
      )
    }

    // Calcul du nombre de jours ouvrables
    const nbJours = calculerJoursOuvrables(debut, fin)
    
    if (nbJours <= 0) {
      return NextResponse.json(
        { error: 'La période sélectionnée ne contient aucun jour ouvrable' },
        { status: 400 }
      )
    }

    // Vérifier les retards récents (règle métier : pas de congés si retards)
    const il_y_a_30_jours = new Date()
    il_y_a_30_jours.setDate(il_y_a_30_jours.getDate() - 30)

    const retardsRecents = await prisma.pointage.count({
      where: {
        userId,
        retard: true,
        date: {
          gte: il_y_a_30_jours
        }
      }
    })

    if (retardsRecents > 0) {
      return NextResponse.json(
        { 
          error: `Impossible de demander des congés : ${retardsRecents} retard(s) dans les 30 derniers jours. Les congés nécessitent une assiduité parfaite.`,
          retardsRecents 
        },
        { status: 400 }
      )
    }

    // Vérifier les conflits avec d'autres congés de l'employé
    const congesExistants = await prisma.conge.findMany({
      where: {
        userId,
        statut: {
          not: 'REJETE' // Exclure les congés rejetés
        },
        OR: [
          {
            // Congé qui commence pendant la période demandée
            dateDebut: {
              gte: debut,
              lte: fin
            }
          },
          {
            // Congé qui finit pendant la période demandée
            dateFin: {
              gte: debut,
              lte: fin
            }
          },
          {
            // Congé qui englobe la période demandée
            AND: [
              { dateDebut: { lte: debut } },
              { dateFin: { gte: fin } }
            ]
          }
        ]
      }
    })

    if (congesExistants.length > 0) {
      return NextResponse.json(
        { error: 'Cette période chevauche avec des congés déjà demandés ou accordés' },
        { status: 400 }
      )
    }

    // Récupérer le solde de congés disponible pour l'année
    const anneeDebut = debut.getFullYear()
    const anneeFin = fin.getFullYear()

    // Si les congés sont à cheval sur deux années, vérifier les deux
    if (anneeDebut !== anneeFin) {
      return NextResponse.json(
        { error: 'Les congés ne peuvent pas être à cheval sur deux années. Veuillez faire deux demandes séparées.' },
        { status: 400 }
      )
    }

    // Calculer le solde disponible (appel à l'API solde en interne)
    const soldeResponse = await fetch(`${request.nextUrl.origin}/api/conges/solde?annee=${anneeDebut}`, {
      headers: {
        'Cookie': request.headers.get('Cookie') || ''
      }
    })

    if (!soldeResponse.ok) {
      return NextResponse.json(
        { error: 'Erreur lors de la vérification du solde de congés' },
        { status: 500 }
      )
    }

    const solde = await soldeResponse.json()

    // Vérifier qu'il y a assez de jours disponibles
    if (nbJours > solde.joursRestants) {
      return NextResponse.json(
        { 
          error: `Solde insuffisant : ${nbJours} jour(s) demandé(s), ${solde.joursRestants} jour(s) disponible(s)`,
          joursDisponibles: solde.joursRestants,
          joursDemandes: nbJours
        },
        { status: 400 }
      )
    }

    // Récupérer les informations utilisateur pour le manager
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        manager: {
          select: { id: true, name: true }
        }
      }
    })

    if (!user) {
      return NextResponse.json(
        { error: 'Utilisateur non trouvé' },
        { status: 404 }
      )
    }

    // Créer la demande de congé
    const nouveauConge = await prisma.conge.create({
      data: {
        userId,
        typeConge,
        dateDebut: debut,
        dateFin: fin,
        nbJours,
        motif,
        statut: 'EN_ATTENTE'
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
    console.log(`Demande de congé créée: ${nouveauConge.id} par ${user.name} (${userId}) - ${nbJours} jours du ${dateDebut} au ${dateFin}`)

    return NextResponse.json({
      success: true,
      message: 'Demande de congé créée avec succès',
      conge: {
        id: nouveauConge.id,
        typeConge: nouveauConge.typeConge,
        dateDebut: nouveauConge.dateDebut,
        dateFin: nouveauConge.dateFin,
        nbJours: nouveauConge.nbJours,
        statut: nouveauConge.statut,
        motif: nouveauConge.motif,
        createdAt: nouveauConge.createdAt
      },
      soldeRestant: solde.joursRestants - nbJours
    }, { status: 201 })

  } catch (error) {
    console.error('Erreur lors de la création de la demande de congé:', error)
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    )
  }
}