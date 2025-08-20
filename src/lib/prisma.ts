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
 * Calcule les statistiques pour le dashboard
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
  
  const maintenant = new Date()
  const debutMois = new Date(maintenant.getFullYear(), maintenant.getMonth(), 1)
  const finMois = new Date(maintenant.getFullYear(), maintenant.getMonth() + 1, 0)
  
  // Pointages du mois
  const pointagesMois = await prisma.pointage.findMany({
    where: {
      ...where,
      date: {
        gte: debutMois,
        lte: finMois
      }
    },
    include: {
      user: true
    }
  })
  
  // Congés en attente
  const congesEnAttente = await prisma.conge.findMany({
    where: {
      ...where,
      statut: 'EN_ATTENTE'
    }
  })
  
  // Calculs des statistiques
  const totalHeures = pointagesMois.reduce((acc, p) => {
    return acc + (p.heuresNormales?.toNumber() || 0) + (p.heuresSupplementaires?.toNumber() || 0)
  }, 0)
  
  const totalHeuresSupplementaires = pointagesMois.reduce((acc, p) => {
    return acc + (p.heuresSupplementaires?.toNumber() || 0)
  }, 0)
  
  const retards = pointagesMois.filter(p => {
    const heureDebut = new Date(p.heureDebut)
    // Retard si arrivée après 8h15 (tolérance de 15 minutes)
    return heureDebut.getHours() > 8 || (heureDebut.getHours() === 8 && heureDebut.getMinutes() > 15)
  }).length
  
  return {
    totalHeures,
    totalHeuresSupplementaires,
    retards,
    congesEnAttente: congesEnAttente.length,
    pointagesMois: pointagesMois.length,
  }
}