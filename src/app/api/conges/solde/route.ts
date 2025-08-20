import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { calculerJoursAcquis, CONGES_ANNUELS } from '@/lib/validations/conge'

/**
 * API pour récupérer le solde de congés d'un employé
 * GET /api/conges/solde?annee=2024
 * Accessible à tous les rôles pour leur propre solde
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
    const anneeParam = url.searchParams.get('annee')
    const annee = anneeParam ? parseInt(anneeParam, 10) : new Date().getFullYear()

    // Validation de l'année
    const anneeActuelle = new Date().getFullYear()
    if (annee < 2020 || annee > anneeActuelle + 1) {
      return NextResponse.json(
        { error: 'Année invalide' },
        { status: 400 }
      )
    }

    // Récupérer les informations utilisateur
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        dateEmbauche: true
      }
    })

    if (!user || !user.dateEmbauche) {
      return NextResponse.json(
        { error: 'Utilisateur ou date d\'embauche non trouvée' },
        { status: 404 }
      )
    }

    // Calculer la période de l'année
    const debutAnnee = new Date(annee, 0, 1) // 1er janvier
    const finAnnee = new Date(annee, 11, 31, 23, 59, 59) // 31 décembre
    const maintenant = new Date()

    // Date de fin pour le calcul (ne pas dépasser aujourd'hui)
    const dateCalcul = maintenant > finAnnee ? finAnnee : maintenant

    // Calculer les jours acquis pour l'année
    let joursAcquisAnnee = 0
    if (user.dateEmbauche <= finAnnee) {
      // Date de début pour le calcul (embauche ou début d'année)
      const dateDebut = user.dateEmbauche > debutAnnee ? user.dateEmbauche : debutAnnee
      
      if (dateDebut <= dateCalcul) {
        joursAcquisAnnee = calculerJoursAcquis(dateDebut, dateCalcul)
      }
    }

    // Si c'est la première année, proportionnel aux mois travaillés
    const estPremiereAnnee = user.dateEmbauche.getFullYear() === annee
    if (estPremiereAnnee) {
      // Limiter aux jours acquis depuis l'embauche
      joursAcquisAnnee = Math.min(joursAcquisAnnee, CONGES_ANNUELS)
    } else {
      // Années suivantes : 24 jours complets
      joursAcquisAnnee = CONGES_ANNUELS
    }

    // Récupérer les congés de l'année (validés RH)
    const congesAnnee = await prisma.conge.findMany({
      where: {
        userId,
        statut: 'VALIDE_RH',
        dateDebut: {
          gte: debutAnnee,
          lte: finAnnee
        }
      },
      select: {
        id: true,
        typeConge: true,
        dateDebut: true,
        dateFin: true,
        nbJours: true
      },
      orderBy: {
        dateDebut: 'asc'
      }
    })

    // Calculer les jours pris
    const joursPrisAnnee = congesAnnee.reduce((total, conge) => total + conge.nbJours, 0)

    // Récupérer le report de l'année précédente (si applicable)
    let joursReportAnnee = 0
    if (annee > user.dateEmbauche.getFullYear()) {
      const provisionPrecedente = await prisma.provisionConge.findUnique({
        where: {
          userId_annee: {
            userId,
            annee: annee - 1
          }
        }
      })

      if (provisionPrecedente) {
        joursReportAnnee = Math.max(0, Number(provisionPrecedente.joursRestants))
        // Limiter le report (par exemple, maximum 30 jours)
        joursReportAnnee = Math.min(joursReportAnnee, 30)
      }
    }

    // Récupérer les demandes en attente pour l'année
    const demandesEnAttente = await prisma.conge.findMany({
      where: {
        userId,
        statut: {
          in: ['EN_ATTENTE', 'VALIDE_MANAGER']
        },
        dateDebut: {
          gte: debutAnnee,
          lte: finAnnee
        }
      },
      select: {
        id: true,
        typeConge: true,
        dateDebut: true,
        dateFin: true,
        nbJours: true,
        statut: true
      },
      orderBy: {
        dateDebut: 'asc'
      }
    })

    const joursEnAttente = demandesEnAttente.reduce((total, conge) => total + conge.nbJours, 0)

    // Calculs finaux
    const joursDisponibles = joursAcquisAnnee + joursReportAnnee
    const joursRestants = joursDisponibles - joursPrisAnnee - joursEnAttente

    // Vérifier s'il y a eu des retards récents (règle métier)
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

    const peutDemanderConges = retardsRecents === 0

    // Construire la réponse
    const solde = {
      annee,
      joursAcquis: joursAcquisAnnee,
      joursReport: joursReportAnnee,
      joursDisponibles,
      joursPris: joursPrisAnnee,
      joursEnAttente,
      joursRestants: Math.max(0, joursRestants),
      peutDemanderConges,
      retardsRecents,
      congesPris: congesAnnee.map(conge => ({
        id: conge.id,
        type: conge.typeConge,
        dateDebut: conge.dateDebut,
        dateFin: conge.dateFin,
        nbJours: conge.nbJours
      })),
      demandesEnAttente: demandesEnAttente.map(conge => ({
        id: conge.id,
        type: conge.typeConge,
        dateDebut: conge.dateDebut,
        dateFin: conge.dateFin,
        nbJours: conge.nbJours,
        statut: conge.statut
      }))
    }

    return NextResponse.json(solde, { status: 200 })

  } catch (error) {
    console.error('Erreur lors du calcul du solde congés:', error)
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    )
  }
}