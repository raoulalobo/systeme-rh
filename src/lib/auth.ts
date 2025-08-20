import { NextAuthOptions, getServerSession } from "next-auth"
import { PrismaAdapter } from "@next-auth/prisma-adapter"
import CredentialsProvider from "next-auth/providers/credentials"
import { prisma } from "@/lib/prisma"
import { Role } from "@prisma/client"
import bcrypt from "bcryptjs"

/**
 * Configuration NextAuth.js pour le système RH
 * Gestion de l'authentification et du RBAC avec 4 rôles
 */
export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma),
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Mot de passe", type: "password" }
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null
        }

        // Recherche de l'utilisateur dans la base de données
        const user = await prisma.user.findUnique({
          where: {
            email: credentials.email
          },
          include: {
            manager: true,
            employes: true,
          }
        })

        if (!user || !user.password) {
          return null
        }

        // Vérification du mot de passe
        const isPasswordValid = await bcrypt.compare(
          credentials.password,
          user.password
        )

        if (!isPasswordValid) {
          return null
        }

        // Retour des informations utilisateur pour la session
        return {
          id: user.id,
          email: user.email,
          name: `${user.prenom} ${user.nom}`,
          image: user.image,
          role: user.role,
          matricule: user.matricule,
          managerId: user.managerId,
        }
      }
    })
  ],
  callbacks: {
    async jwt({ token, user }) {
      // Ajout des informations personnalisées au token JWT
      if (user) {
        token.role = user.role
        token.matricule = user.matricule
        token.managerId = user.managerId
      }
      return token
    },
    async session({ session, token }) {
      // Ajout des informations personnalisées à la session
      if (session.user) {
        session.user.id = token.sub!
        session.user.role = token.role as Role
        session.user.matricule = token.matricule as string
        session.user.managerId = token.managerId as string | null
      }
      return session
    }
  },
}

/**
 * Fonctions utilitaires pour la gestion des rôles (RBAC)
 */

// Vérification des permissions par rôle
export const permissions = {
  // Permissions pour les employés
  EMPLOYE: [
    'pointage:create',
    'pointage:read:own',
    'pointage:update:own',
    'conge:create',
    'conge:read:own',
    'documents:read:own',
  ],
  
  // Permissions pour les managers
  MANAGER: [
    'pointage:create',
    'pointage:read:own',
    'pointage:read:team',
    'pointage:update:own',
    'pointage:validate:team',
    'conge:create',
    'conge:read:own',
    'conge:read:team',
    'conge:validate:team',
    'documents:read:own',
    'reports:read:team',
  ],
  
  // Permissions pour les AdminRH
  ADMIN_RH: [
    'pointage:create',
    'pointage:read:all',
    'pointage:update:own',
    'pointage:validate:all',
    'conge:create',
    'conge:read:all',
    'conge:validate:all',
    'conge:final_validate',
    'users:create',
    'users:read:all',
    'users:update:all',
    'documents:read:all',
    'documents:create',
    'reports:read:all',
    'dashboard:access',
  ],
  
  // Permissions pour les administrateurs
  ADMIN: [
    '*', // Accès complet à toutes les fonctionnalités
  ],
}

/**
 * Vérifie si un utilisateur a une permission spécifique
 */
export function hasPermission(userRole: Role, permission: string): boolean {
  const userPermissions = permissions[userRole] || []
  
  // Les admins ont accès à tout
  if (userPermissions.includes('*')) {
    return true
  }
  
  return userPermissions.includes(permission)
}

/**
 * Vérifie si un utilisateur peut accéder aux données d'un autre utilisateur
 */
export function canAccessUserData(
  currentUserRole: Role,
  currentUserId: string,
  targetUserId: string,
  managerId?: string | null
): boolean {
  // L'utilisateur peut toujours accéder à ses propres données
  if (currentUserId === targetUserId) {
    return true
  }
  
  // Les AdminRH et Admin peuvent accéder à toutes les données
  if (currentUserRole === 'ADMIN_RH' || currentUserRole === 'ADMIN') {
    return true
  }
  
  // Les managers peuvent accéder aux données de leurs employés
  if (currentUserRole === 'MANAGER' && managerId === currentUserId) {
    return true
  }
  
  return false
}

/**
 * Middleware pour vérifier les permissions dans les API routes
 */
export function withAuth(handler: any, requiredPermission: string) {
  return async (req: any, res: any) => {
    const session = await getServerSession(req, res, authOptions)
    
    if (!session || !session.user) {
      return res.status(401).json({ error: 'Non authentifié' })
    }
    
    if (!hasPermission(session.user.role, requiredPermission)) {
      return res.status(403).json({ error: 'Permission insuffisante' })
    }
    
    return handler(req, res)
  }
}