import { Role } from "@prisma/client"
import { DefaultSession, DefaultUser } from "next-auth"
import { DefaultJWT } from "next-auth/jwt"

/**
 * Extension des types NextAuth pour le système RH
 * Ajout des champs personnalisés pour la gestion des rôles
 */

declare module "next-auth" {
  interface Session {
    user: {
      id: string
      role: Role
      matricule: string
      managerId?: string | null
    } & DefaultSession["user"]
  }

  interface User extends DefaultUser {
    role: Role
    matricule: string
    managerId?: string | null
  }
}

declare module "next-auth/jwt" {
  interface JWT extends DefaultJWT {
    role: Role
    matricule: string
    managerId?: string | null
  }
}