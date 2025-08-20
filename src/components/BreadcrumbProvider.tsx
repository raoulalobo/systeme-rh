'use client'

import { useState, ReactNode } from 'react'
import { BreadcrumbContext, BreadcrumbItem } from '@/hooks/useBreadcrumb'

/**
 * Props du provider breadcrumb
 */
interface BreadcrumbProviderProps {
  children: ReactNode
}

/**
 * Provider pour gérer l'état global des breadcrumbs personnalisés
 * Permet aux pages de définir des breadcrumbs spécifiques qui remplacent
 * la génération automatique
 */
export default function BreadcrumbProvider({ children }: BreadcrumbProviderProps) {
  const [customBreadcrumbs, setCustomBreadcrumbs] = useState<BreadcrumbItem[] | null>(null)

  const setBreadcrumbs = (items: BreadcrumbItem[]) => {
    setCustomBreadcrumbs(items)
  }

  const clearBreadcrumbs = () => {
    setCustomBreadcrumbs(null)
  }

  return (
    <BreadcrumbContext.Provider 
      value={{
        customBreadcrumbs,
        setBreadcrumbs,
        clearBreadcrumbs
      }}
    >
      {children}
    </BreadcrumbContext.Provider>
  )
}