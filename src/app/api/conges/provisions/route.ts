import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { calculerJoursAcquis, CONGES_ANNUELS } from '@/lib/validations/conge'

/**
 * API pour calculer et mettre à jour les provisions de congés
 * POST /api/conges/provisions
 * Accessible aux ADMIN_RH et ADMIN uniquement
 * Calcule les provisions pour tous les employés ou un employé spécifique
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

    // Vérification des permissions (ADMIN_RH ou ADMIN uniquement)
    const userRole = session.user.role
    if (!['ADMIN_RH', 'ADMIN'].includes(userRole)) {
      return NextResponse.json(
        { error: 'Permissions insuffisantes. Accès réservé aux administrateurs RH.' },
        { status: 403 }
      )
    }

    // Récupération des paramètres
    const requestData = await request.json()
    const { annee, userId } = requestData

    // Validation de l'année
    const anneeCalcul = annee || new Date().getFullYear()
    const anneeActuelle = new Date().getFullYear()
    
    if (anneeCalcul < 2020 || anneeCalcul > anneeActuelle + 1) {
      return NextResponse.json(
        { error: 'Année invalide' },
        { status: 400 }
      )
    }

    // Construire les critères de recherche des employés
    const whereClause: any = {
      dateEmbauche: {
        not: null
      }
    }

    if (userId) {
      whereClause.id = userId
    }

    // Récupérer les employés concernés
    const employes = await prisma.user.findMany({
      where: whereClause,
      select: {
        id: true,
        name: true,
        matricule: true,
        dateEmbauche: true
      },
      orderBy: {
        name: 'asc'
      }
    })

    if (employes.length === 0) {
      return NextResponse.json(
        { error: 'Aucun employé trouvé pour le calcul des provisions' },
        { status: 404 }
      )
    }

    const resultatsCalcul: any[] = []
    let totalProvisionsEuros = 0
    let erreurs: any[] = []

    // Calcul des provisions pour chaque employé
    for (const employe of employes) {
      try {
        // Calculer la période de l'année
        const debutAnnee = new Date(anneeCalcul, 0, 1) // 1er janvier
        const finAnnee = new Date(anneeCalcul, 11, 31, 23, 59, 59) // 31 décembre
        const maintenant = new Date()

        // Date de fin pour le calcul (ne pas dépasser aujourd'hui)
        const dateCalcul = maintenant > finAnnee ? finAnnee : maintenant

        // Calculer les jours acquis pour l'année
        let joursAcquisAnnee = 0
        if (employe.dateEmbauche <= finAnnee) {
          // Date de début pour le calcul (embauche ou début d'année)
          const dateDebut = employe.dateEmbauche > debutAnnee ? employe.dateEmbauche : debutAnnee
          
          if (dateDebut <= dateCalcul) {
            joursAcquisAnnee = calculerJoursAcquis(dateDebut, dateCalcul)
          }
        }

        // Si c'est la première année, proportionnel aux mois travaillés
        const estPremiereAnnee = employe.dateEmbauche.getFullYear() === anneeCalcul
        if (estPremiereAnnee) {
          // Limiter aux jours acquis depuis l'embauche
          joursAcquisAnnee = Math.min(joursAcquisAnnee, CONGES_ANNUELS)
        } else {
          // Années suivantes : 24 jours complets
          joursAcquisAnnee = CONGES_ANNUELS
        }

        // Récupérer les congés pris (validés RH)
        const congesPris = await prisma.conge.findMany({
          where: {
            userId: employe.id,
            statut: 'VALIDE_RH',
            dateDebut: {
              gte: debutAnnee,
              lte: finAnnee
            }
          }
        })

        const joursPrisAnnee = congesPris.reduce((total, conge) => total + conge.nbJours, 0)

        // Calcul du solde restant
        const joursRestants = Math.max(0, joursAcquisAnnee - joursPrisAnnee)

        // Estimation de la provision en euros (à adapter selon votre grille salariale)
        // Ici on utilise un salaire moyen estimé pour le calcul
        const salaireHoraireEstime = 15 // €/heure (à paramétrer)
        const heuresParJour = 8
        const provisionEuros = joursRestants * heuresParJour * salaireHoraireEstime

        totalProvisionsEuros += provisionEuros

        // Mettre à jour ou créer la provision
        const provisionData = {
          userId: employe.id,
          annee: anneeCalcul,
          joursAcquis: joursAcquisAnnee,
          joursPris: joursPrisAnnee,
          joursRestants,
          provisionEuros,
          dateCalcul: new Date()
        }

        const provisionExistante = await prisma.provisionConge.findUnique({
          where: {
            userId_annee: {
              userId: employe.id,
              annee: anneeCalcul
            }
          }
        })

        let provision
        if (provisionExistante) {
          // Mettre à jour
          provision = await prisma.provisionConge.update({
            where: {
              userId_annee: {
                userId: employe.id,
                annee: anneeCalcul
              }
            },
            data: provisionData
          })
        } else {
          // Créer nouvelle provision
          provision = await prisma.provisionConge.create({
            data: provisionData
          })
        }

        resultatsCalcul.push({
          employe: {
            id: employe.id,
            name: employe.name,
            matricule: employe.matricule
          },
          provision: {
            annee: anneeCalcul,
            joursAcquis: joursAcquisAnnee,
            joursPris: joursPrisAnnee,
            joursRestants,
            provisionEuros: Number(provisionEuros.toFixed(2)),
            estPremiereAnnee
          }
        })

      } catch (error) {
        console.error(`Erreur calcul provision pour ${employe.name}:`, error)
        erreurs.push({
          employeId: employe.id,
          employeName: employe.name,
          error: error.message
        })
      }
    }

    // Log de l'action pour audit
    console.log(`Calcul des provisions de congés effectué par ${session.user.name} (${session.user.id}) pour l'année ${anneeCalcul}. ${resultatsCalcul.length} employé(s) traité(s), provision totale: ${totalProvisionsEuros.toFixed(2)}€`)

    const response = {
      success: true,
      message: `Provisions calculées avec succès pour ${resultatsCalcul.length} employé(s)`,
      annee: anneeCalcul,
      statistiques: {
        totalEmployes: employes.length,
        employesTraites: resultatsCalcul.length,
        erreurs: erreurs.length,
        provisionTotaleEuros: Number(totalProvisionsEuros.toFixed(2))
      },
      resultats: resultatsCalcul,
      erreurs: erreurs.length > 0 ? erreurs : undefined
    }

    return NextResponse.json(response, { status: 200 })

  } catch (error) {
    console.error('Erreur lors du calcul des provisions de congés:', error)
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    )
  }
}

/**
 * API pour récupérer les provisions de congés
 * GET /api/conges/provisions?annee=2024&userId=xxx
 * Accessible aux ADMIN_RH, ADMIN et MANAGER (pour leur équipe)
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
        { error: 'Permissions insuffisantes' },
        { status: 403 }
      )
    }

    const url = new URL(request.url)
    const anneeParam = url.searchParams.get('annee')
    const userIdParam = url.searchParams.get('userId')

    const annee = anneeParam ? parseInt(anneeParam, 10) : new Date().getFullYear()

    // Construire les critères de recherche
    const whereClause: any = {
      annee
    }

    if (userIdParam) {
      whereClause.userId = userIdParam
    } else if (userRole === 'MANAGER') {
      // Pour les managers, limiter à leur équipe
      const employes = await prisma.user.findMany({
        where: {
          managerId: session.user.id
        },
        select: {
          id: true
        }
      })
      
      whereClause.userId = {
        in: employes.map(e => e.id)
      }
    }

    // Récupérer les provisions
    const provisions = await prisma.provisionConge.findMany({
      where: whereClause,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            matricule: true,
            dateEmbauche: true
          }
        }
      },
      orderBy: [
        { user: { name: 'asc' } }
      ]
    })

    // Calculer les totaux
    const totaux = provisions.reduce(
      (acc, provision) => {
        acc.joursAcquis += Number(provision.joursAcquis)
        acc.joursPris += Number(provision.joursPris)
        acc.joursRestants += Number(provision.joursRestants)
        acc.provisionEuros += Number(provision.provisionEuros)
        return acc
      },
      { joursAcquis: 0, joursPris: 0, joursRestants: 0, provisionEuros: 0 }
    )

    const provisionsFormatees = provisions.map(provision => ({
      id: provision.id,
      employe: {
        id: provision.user.id,
        name: provision.user.name,
        matricule: provision.user.matricule,
        dateEmbauche: provision.user.dateEmbauche
      },
      annee: provision.annee,
      joursAcquis: Number(provision.joursAcquis),
      joursPris: Number(provision.joursPris),
      joursRestants: Number(provision.joursRestants),
      provisionEuros: Number(provision.provisionEuros),
      dateCalcul: provision.dateCalcul
    }))

    return NextResponse.json({
      success: true,
      annee,
      provisions: provisionsFormatees,
      totaux,
      count: provisions.length
    }, { status: 200 })

  } catch (error) {
    console.error('Erreur lors de la récupération des provisions:', error)
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    )
  }
}