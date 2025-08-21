import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'
import bcrypt from 'bcryptjs'

/**
 * API Route pour la gestion d'un utilisateur spécifique
 * Accessible uniquement aux ADMIN_RH et ADMIN
 */

// Schéma de validation pour la modification d'utilisateur
const updateUserSchema = z.object({
  email: z.string().email('Email invalide').optional(),
  nom: z.string().min(1, 'Le nom est requis').optional(),
  prenom: z.string().min(1, 'Le prénom est requis').optional(),
  matricule: z.string().min(1, 'Le matricule est requis').optional(),
  role: z.enum(['EMPLOYE', 'MANAGER', 'ADMIN_RH', 'ADMIN']).optional(),
  managerId: z.string().nullable().optional(),
  poste: z.string().nullable().optional(),
  telephone: z.string().nullable().optional(),
  dateEmbauche: z.string().optional(), // Format ISO string
  dateNaissance: z.string().nullable().optional(),
  adresse: z.string().nullable().optional(),
  salaire: z.number().nullable().optional(),
  password: z.string().min(6, 'Le mot de passe doit contenir au moins 6 caractères').optional(),
})

/**
 * GET /api/users/[id] - Récupérer un utilisateur spécifique
 * Accessible aux ADMIN_RH et ADMIN
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Vérification de l'authentification
    const session = await getServerSession(authOptions)
    
    if (!session || !session.user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
    }
    
    const userRole = session.user.role
    
    // Vérification des permissions (ADMIN_RH et ADMIN uniquement)
    if (!['ADMIN_RH', 'ADMIN'].includes(userRole)) {
      return NextResponse.json({ 
        error: 'Accès refusé. Réservé aux AdminRH et Admin.' 
      }, { status: 403 })
    }
    
    const userId = params.id
    
    // Récupération de l'utilisateur
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        nom: true,
        prenom: true,
        matricule: true,
        role: true,
        managerId: true,
        manager: {
          select: {
            id: true,
            nom: true,
            prenom: true,
            matricule: true,
          }
        },
        poste: true,
        telephone: true,
        dateEmbauche: true,
        dateNaissance: true,
        adresse: true,
        salaire: true,
        createdAt: true,
        updatedAt: true,
        employes: {
          select: {
            id: true,
            nom: true,
            prenom: true,
            matricule: true,
            role: true,
          }
        },
        // Statistiques de pointages et congés
        pointages: {
          select: { id: true },
          where: {
            date: {
              gte: new Date(new Date().getFullYear(), 0, 1), // Depuis le début de l'année
            }
          }
        },
        conges: {
          select: { id: true },
          where: {
            dateDebut: {
              gte: new Date(new Date().getFullYear(), 0, 1), // Depuis le début de l'année
            }
          }
        }
      }
    })
    
    if (!user) {
      return NextResponse.json({ 
        error: 'Utilisateur non trouvé' 
      }, { status: 404 })
    }
    
    // Formatage des données
    const formattedUser = {
      ...user,
      nomComplet: `${user.prenom} ${user.nom}`,
      managerNom: user.manager ? `${user.manager.prenom} ${user.manager.nom}` : null,
      nombreEmployes: user.employes.length,
      nombrePointages: user.pointages.length,
      nombreConges: user.conges.length,
    }
    
    return NextResponse.json({ user: formattedUser })
    
  } catch (error) {
    console.error('Erreur lors de la récupération de l\'utilisateur:', error)
    return NextResponse.json({ 
      error: 'Erreur interne du serveur' 
    }, { status: 500 })
  }
}

/**
 * PUT /api/users/[id] - Modifier un utilisateur
 * Accessible aux ADMIN_RH et ADMIN
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Vérification de l'authentification
    const session = await getServerSession(authOptions)
    
    if (!session || !session.user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
    }
    
    const userRole = session.user.role
    
    // Vérification des permissions (ADMIN_RH et ADMIN uniquement)
    if (!['ADMIN_RH', 'ADMIN'].includes(userRole)) {
      return NextResponse.json({ 
        error: 'Accès refusé. Réservé aux AdminRH et Admin.' 
      }, { status: 403 })
    }
    
    const userId = params.id
    
    // Vérification que l'utilisateur existe
    const existingUser = await prisma.user.findUnique({
      where: { id: userId }
    })
    
    if (!existingUser) {
      return NextResponse.json({ 
        error: 'Utilisateur non trouvé' 
      }, { status: 404 })
    }
    
    // Récupération et validation des données
    const body = await request.json()
    const validatedData = updateUserSchema.parse(body)
    
    // Vérification de l'unicité de l'email et du matricule si modifiés
    if (validatedData.email || validatedData.matricule) {
      const conflictUser = await prisma.user.findFirst({
        where: {
          AND: [
            { id: { not: userId } }, // Exclure l'utilisateur actuel
            {
              OR: [
                validatedData.email ? { email: validatedData.email } : {},
                validatedData.matricule ? { matricule: validatedData.matricule } : {}
              ].filter(condition => Object.keys(condition).length > 0)
            }
          ]
        }
      })
      
      if (conflictUser) {
        if (conflictUser.email === validatedData.email) {
          return NextResponse.json({ 
            error: 'Cet email est déjà utilisé par un autre utilisateur' 
          }, { status: 400 })
        }
        if (conflictUser.matricule === validatedData.matricule) {
          return NextResponse.json({ 
            error: 'Ce matricule est déjà utilisé par un autre utilisateur' 
          }, { status: 400 })
        }
      }
    }
    
    // Validation du manager si fourni
    if (validatedData.managerId !== undefined) {
      if (validatedData.managerId === userId) {
        return NextResponse.json({ 
          error: 'Un utilisateur ne peut pas être son propre manager' 
        }, { status: 400 })
      }
      
      if (validatedData.managerId) {
        const manager = await prisma.user.findUnique({
          where: { id: validatedData.managerId }
        })
        
        if (!manager) {
          return NextResponse.json({ 
            error: 'Le manager spécifié n\'existe pas' 
          }, { status: 400 })
        }
        
        if (!['MANAGER', 'ADMIN_RH', 'ADMIN'].includes(manager.role)) {
          return NextResponse.json({ 
            error: 'Le manager doit avoir un rôle MANAGER, ADMIN_RH ou ADMIN' 
          }, { status: 400 })
        }
      }
    }
    
    // Préparation des données à mettre à jour
    const updateData: any = {}
    
    if (validatedData.email) updateData.email = validatedData.email
    if (validatedData.nom) updateData.nom = validatedData.nom
    if (validatedData.prenom) updateData.prenom = validatedData.prenom
    if (validatedData.matricule) updateData.matricule = validatedData.matricule
    if (validatedData.role) updateData.role = validatedData.role
    if (validatedData.managerId !== undefined) updateData.managerId = validatedData.managerId
    if (validatedData.poste !== undefined) updateData.poste = validatedData.poste
    if (validatedData.telephone !== undefined) updateData.telephone = validatedData.telephone
    if (validatedData.dateEmbauche) updateData.dateEmbauche = new Date(validatedData.dateEmbauche)
    if (validatedData.dateNaissance !== undefined) {
      updateData.dateNaissance = validatedData.dateNaissance ? new Date(validatedData.dateNaissance) : null
    }
    if (validatedData.adresse !== undefined) updateData.adresse = validatedData.adresse
    if (validatedData.salaire !== undefined) updateData.salaire = validatedData.salaire
    
    // Mise à jour du nom complet si nom ou prénom modifié
    if (validatedData.nom || validatedData.prenom) {
      const nom = validatedData.nom || existingUser.nom
      const prenom = validatedData.prenom || existingUser.prenom
      updateData.name = `${prenom} ${nom}`
    }
    
    // Hash du nouveau mot de passe si fourni
    if (validatedData.password) {
      updateData.password = await bcrypt.hash(validatedData.password, 10)
    }
    
    // Mise à jour de l'utilisateur
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: updateData,
      select: {
        id: true,
        email: true,
        nom: true,
        prenom: true,
        matricule: true,
        role: true,
        managerId: true,
        manager: {
          select: {
            nom: true,
            prenom: true,
            matricule: true,
          }
        },
        poste: true,
        telephone: true,
        dateEmbauche: true,
        dateNaissance: true,
        adresse: true,
        salaire: true,
        updatedAt: true,
      }
    })
    
    console.log(`✅ Utilisateur modifié: ${updatedUser.prenom} ${updatedUser.nom} (${updatedUser.matricule}) par ${session.user.name}`)
    
    return NextResponse.json({ 
      message: 'Utilisateur modifié avec succès',
      user: updatedUser 
    })
    
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({
        error: 'Données de validation invalides',
        details: error.errors.map(err => ({
          field: err.path.join('.'),
          message: err.message
        }))
      }, { status: 400 })
    }
    
    console.error('Erreur lors de la modification de l\'utilisateur:', error)
    return NextResponse.json({ 
      error: 'Erreur interne du serveur' 
    }, { status: 500 })
  }
}

/**
 * DELETE /api/users/[id] - Supprimer un utilisateur
 * Accessible aux ADMIN uniquement (protection supplémentaire)
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Vérification de l'authentification
    const session = await getServerSession(authOptions)
    
    if (!session || !session.user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
    }
    
    const userRole = session.user.role
    
    // Vérification des permissions (ADMIN uniquement pour la suppression)
    if (userRole !== 'ADMIN') {
      return NextResponse.json({ 
        error: 'Accès refusé. Suppression réservée aux Administrateurs.' 
      }, { status: 403 })
    }
    
    const userId = params.id
    
    // Vérification que l'utilisateur existe
    const existingUser = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        employes: true,
        pointages: true,
        conges: true,
      }
    })
    
    if (!existingUser) {
      return NextResponse.json({ 
        error: 'Utilisateur non trouvé' 
      }, { status: 404 })
    }
    
    // Empêcher la suppression si l'utilisateur a des employés sous sa responsabilité
    if (existingUser.employes.length > 0) {
      return NextResponse.json({ 
        error: 'Impossible de supprimer un utilisateur qui a des employés sous sa responsabilité' 
      }, { status: 400 })
    }
    
    // Empêcher l'auto-suppression
    if (userId === session.user.id) {
      return NextResponse.json({ 
        error: 'Vous ne pouvez pas supprimer votre propre compte' 
      }, { status: 400 })
    }
    
    // Suppression de l'utilisateur (cascade défini dans le schéma Prisma)
    await prisma.user.delete({
      where: { id: userId }
    })
    
    console.log(`⚠️ Utilisateur supprimé: ${existingUser.prenom} ${existingUser.nom} (${existingUser.matricule}) par ${session.user.name}`)
    
    return NextResponse.json({ 
      message: 'Utilisateur supprimé avec succès' 
    })
    
  } catch (error) {
    console.error('Erreur lors de la suppression de l\'utilisateur:', error)
    return NextResponse.json({ 
      error: 'Erreur interne du serveur' 
    }, { status: 500 })
  }
}