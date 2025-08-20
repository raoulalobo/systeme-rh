import NextAuth from "next-auth"
import { authOptions } from "@/lib/auth"

/**
 * Configuration des routes API NextAuth pour le système RH
 * Gestion de l'authentification et des sessions
 */

const handler = NextAuth(authOptions)

export { handler as GET, handler as POST }