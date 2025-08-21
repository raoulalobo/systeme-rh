import { PrismaClient } from '@prisma/client'

/**
 * Instance globale de Prisma Client pour le système RH
 * Optimisée pour éviter les connexions multiples en développement
 */

// Déclaration globale pour TypeScript
declare global {
  var prisma: PrismaClient | undefined
}

// Création de l'instance Prisma avec configuration optimisée
export const prisma = globalThis.prisma || new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
  errorFormat: 'pretty',
})

// En développement, on garde l'instance en global pour éviter les reconnexions
if (process.env.NODE_ENV !== 'production') {
  globalThis.prisma = prisma
}

/**
 * Fonctions utilitaires pour les requêtes fréquentes du système RH
 */

/**
 * Récupère un utilisateur avec ses relations principales
 */
export async function getUserWithRelations(userId: string) {
  return await prisma.user.findUnique({
    where: { id: userId },
    include: {
      manager: {
        select: {
          id: true,
          nom: true,
          prenom: true,
          email: true,
        }
      },
      employes: {
        select: {
          id: true,
          nom: true,
          prenom: true,
          email: true,
          matricule: true,
        }
      },
      pointages: {
        orderBy: { date: 'desc' },
        take: 5, // Les 5 derniers pointages
      },
      conges: {
        orderBy: { createdAt: 'desc' },
        take: 5, // Les 5 dernières demandes de congé
      }
    }
  })
}

/**
 * Récupère les pointages avec filtres pour les exports
 */
export async function getPointagesForExport(
  userId?: string,
  managerId?: string,
  dateDebut?: Date,
  dateFin?: Date
) {
  const where: any = {}
  
  if (userId) {
    where.userId = userId
  } else if (managerId) {
    // Si c'est un manager, on récupère les pointages de son équipe
    where.user = {
      managerId: managerId
    }
  }
  
  if (dateDebut && dateFin) {
    where.date = {
      gte: dateDebut,
      lte: dateFin
    }
  }
  
  return await prisma.pointage.findMany({
    where,
    include: {
      user: {
        select: {
          matricule: true,
          nom: true,
          prenom: true,
        }
      }
    },
    orderBy: { date: 'desc' }
  })
}

/**
 * Calcule les statistiques pour le dashboard sur les 30 derniers jours
 */
export async function getDashboardStats(userId?: string, isManager = false, isAdminRH = false) {
  const where: any = {}
  
  if (!isAdminRH) {
    if (isManager) {
      // Stats pour l'équipe du manager
      where.user = { managerId: userId }
    } else {
      // Stats pour l'utilisateur uniquement
      where.userId = userId
    }
  }
  
  // Période des 30 derniers jours
  const maintenant = new Date()
  const il_y_a_30_jours = new Date()
  il_y_a_30_jours.setDate(maintenant.getDate() - 30)
  
  // Pointages des 30 derniers jours
  const pointages30j = await prisma.pointage.findMany({
    where: {
      ...where,
      date: {
        gte: il_y_a_30_jours,
        lte: maintenant
      }
    },
    include: {
      user: true
    }
  })
  
  // Congés en attente (toutes périodes)
  const congesEnAttente = await prisma.conge.findMany({
    where: {
      ...where,
      statut: 'EN_ATTENTE'
    }
  })

  // Solde de congés restant pour l'utilisateur (si pas manager/admin)
  let joursCongesRestant = 0
  if (userId && !isManager && !isAdminRH) {
    try {
      // Calculer le solde de congés pour l'année courante
      const anneeActuelle = maintenant.getFullYear()
      const debutAnnee = new Date(anneeActuelle, 0, 1)
      const finAnnee = new Date(anneeActuelle, 11, 31)

      // Congés validés de l'année
      const congesValides = await prisma.conge.findMany({
        where: {
          userId,
          statut: 'VALIDE_RH',
          dateDebut: {
            gte: debutAnnee,
            lte: finAnnee
          }
        }
      })

      const joursUtilises = congesValides.reduce((total, conge) => total + conge.nbJours, 0)
      const joursEnAttente = congesEnAttente.reduce((total, conge) => total + conge.nbJours, 0)
      
      // Jours acquis par an (standard 24 jours)
      const joursAcquisAnnee = 24
      joursCongesRestant = Math.max(0, joursAcquisAnnee - joursUtilises - joursEnAttente)
    } catch (error) {
      console.warn('Erreur calcul congés restant:', error)
    }
  }
  
  // Calculs des statistiques
  const totalHeures = pointages30j.reduce((acc, p) => {
    return acc + (p.heuresNormales?.toNumber() || 0) + (p.heuresSupplementaires?.toNumber() || 0)
  }, 0)
  
  const totalHeuresSupplementaires = pointages30j.reduce((acc, p) => {
    return acc + (p.heuresSupplementaires?.toNumber() || 0)
  }, 0)

  // Calcul des heures de retard (basé sur le flag retard stocké)
  const pointagesEnRetard = pointages30j.filter(p => p.retard === true)
  const heuresRetard = pointagesEnRetard.length * 0.25 // Estimation: 15 min par retard = 0.25h
  
  return {
    totalHeures: Math.round(totalHeures * 100) / 100,
    totalHeuresSupplementaires: Math.round(totalHeuresSupplementaires * 100) / 100,
    heuresRetard: Math.round(heuresRetard * 100) / 100,
    joursCongesRestant,
    retards: pointagesEnRetard.length, // Gardé pour compatibilité
    congesEnAttente: congesEnAttente.length,
    pointagesMois: pointages30j.length, // Renommé pour clarté mais garde le même nom
  }
}