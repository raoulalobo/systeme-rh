'use client'

import { SessionProvider } from 'next-auth/react'

/**
 * Provider global pour NextAuth
 * Gestion des sessions utilisateur dans toute l'application
 */
interface ProvidersProps {
  children: React.ReactNode
}

export function Providers({ children }: ProvidersProps) {
  return (
    <SessionProvider>
      {children}
    </SessionProvider>
  )
}