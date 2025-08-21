import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'
import bcrypt from 'bcryptjs'

/**
 * API Route pour la gestion des utilisateurs
 * Accessible uniquement aux ADMIN_RH et ADMIN
 */

// Schéma de validation pour la création d'utilisateur
const createUserSchema = z.object({
  email: z.string().email('Email invalide'),
  nom: z.string().min(1, 'Le nom est requis'),
  prenom: z.string().min(1, 'Le prénom est requis'),
  matricule: z.string().min(1, 'Le matricule est requis'),
  role: z.enum(['EMPLOYE', 'MANAGER', 'ADMIN_RH', 'ADMIN']),
  managerId: z.string().optional().nullable(),
  poste: z.string().optional(),
  telephone: z.string().optional(),
  dateEmbauche: z.string(), // Format ISO string
  dateNaissance: z.string().optional().nullable(),
  adresse: z.string().optional(),
  salaire: z.number().optional().nullable(),
  password: z.string().min(6, 'Le mot de passe doit contenir au moins 6 caractères'),
})

/**
 * GET /api/users - Récupérer la liste des utilisateurs
 * Accessible aux ADMIN_RH et ADMIN
 */
export async function GET() {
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
    
    // Récupération de tous les utilisateurs avec leurs relations
    const users = await prisma.user.findMany({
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
        createdAt: true,
        updatedAt: true,
        // Nombre d'employés sous sa responsabilité (pour les managers)
        _count: {
          select: {
            employes: true
          }
        }
      },
      orderBy: [
        { role: 'asc' },
        { nom: 'asc' },
        { prenom: 'asc' }
      ]
    })
    
    // Formatage des données pour l'affichage
    const formattedUsers = users.map(user => ({
      ...user,
      nomComplet: `${user.prenom} ${user.nom}`,
      managerNom: user.manager ? `${user.manager.prenom} ${user.manager.nom}` : null,
      nombreEmployes: user._count.employes,
    }))
    
    return NextResponse.json({ 
      users: formattedUsers,
      total: users.length 
    })
    
  } catch (error) {
    console.error('Erreur lors de la récupération des utilisateurs:', error)
    return NextResponse.json({ 
      error: 'Erreur interne du serveur' 
    }, { status: 500 })
  }
}

/**
 * POST /api/users - Créer un nouvel utilisateur
 * Accessible aux ADMIN_RH et ADMIN
 */
export async function POST(request: NextRequest) {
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
    
    // Récupération et validation des données
    const body = await request.json()
    const validatedData = createUserSchema.parse(body)
    
    // Vérification de l'unicité de l'email et du matricule
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { email: validatedData.email },
          { matricule: validatedData.matricule }
        ]
      }
    })
    
    if (existingUser) {
      if (existingUser.email === validatedData.email) {
        return NextResponse.json({ 
          error: 'Cet email est déjà utilisé par un autre utilisateur' 
        }, { status: 400 })
      }
      if (existingUser.matricule === validatedData.matricule) {
        return NextResponse.json({ 
          error: 'Ce matricule est déjà utilisé par un autre utilisateur' 
        }, { status: 400 })
      }
    }
    
    // Validation du manager si fourni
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
    
    // Hash du mot de passe
    const hashedPassword = await bcrypt.hash(validatedData.password, 10)
    
    // Création de l'utilisateur
    const newUser = await prisma.user.create({
      data: {
        email: validatedData.email,
        nom: validatedData.nom,
        prenom: validatedData.prenom,
        matricule: validatedData.matricule,
        role: validatedData.role,
        managerId: validatedData.managerId,
        name: `${validatedData.prenom} ${validatedData.nom}`,
        poste: validatedData.poste,
        telephone: validatedData.telephone,
        dateEmbauche: new Date(validatedData.dateEmbauche),
        dateNaissance: validatedData.dateNaissance ? new Date(validatedData.dateNaissance) : null,
        adresse: validatedData.adresse,
        salaire: validatedData.salaire,
        password: hashedPassword,
      },
      select: {
        id: true,
        email: true,
        nom: true,
        prenom: true,
        matricule: true,
        role: true,
        managerId: true,
        poste: true,
        telephone: true,
        dateEmbauche: true,
        createdAt: true,
      }
    })
    
    console.log(`✅ Nouvel utilisateur créé: ${newUser.prenom} ${newUser.nom} (${newUser.matricule}) par ${session.user.name}`)
    
    return NextResponse.json({ 
      message: 'Utilisateur créé avec succès',
      user: newUser 
    }, { status: 201 })
    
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
    
    console.error('Erreur lors de la création de l\'utilisateur:', error)
    return NextResponse.json({ 
      error: 'Erreur interne du serveur' 
    }, { status: 500 })
  }
}