'use client'

import { createContext, useContext } from 'react'

/**
 * Interface pour un élément de breadcrumb
 */
export interface BreadcrumbItem {
  label: string
  href?: string
  current?: boolean
}

/**
 * Context pour gérer les breadcrumbs personnalisés
 */
interface BreadcrumbContextType {
  customBreadcrumbs: BreadcrumbItem[] | null
  setBreadcrumbs: (items: BreadcrumbItem[]) => void
  clearBreadcrumbs: () => void
}

export const BreadcrumbContext = createContext<BreadcrumbContextType>({
  customBreadcrumbs: null,
  setBreadcrumbs: () => {},
  clearBreadcrumbs: () => {}
})

/**
 * Hook pour utiliser le contexte breadcrumb
 * Permet aux pages de définir des breadcrumbs personnalisés
 */
export function useBreadcrumb() {
  const context = useContext(BreadcrumbContext)
  
  if (!context) {
    // Si pas de context, on retourne des fonctions vides (fallback)
    return {
      customBreadcrumbs: null,
      setBreadcrumbs: () => {},
      clearBreadcrumbs: () => {}
    }
  }
  
  return context
}

/**
 * Utilitaire pour créer rapidement des breadcrumbs typiques
 */
export const BreadcrumbUtils = {
  /**
   * Crée un breadcrumb pour une page de détail d'employé
   */
  employeeDetail: (employeeName: string, employeeId: string): BreadcrumbItem[] => [
    { label: 'Accueil', href: '/dashboard' },
    { label: 'Employés', href: '/employes' },
    { label: employeeName, current: true }
  ],

  /**
   * Crée un breadcrumb pour les validations avec sous-module
   */
  validationModule: (moduleName: string, moduleHref?: string): BreadcrumbItem[] => [
    { label: 'Accueil', href: '/dashboard' },
    { label: 'Validations', href: '/validations' },
    { label: moduleName, href: moduleHref, current: !moduleHref }
  ],

  /**
   * Crée un breadcrumb pour les exports avec type
   */
  exportModule: (exportType: string): BreadcrumbItem[] => [
    { label: 'Accueil', href: '/dashboard' },
    { label: 'Exports', href: '/exports' },
    { label: exportType, current: true }
  ],

  /**
   * Crée un breadcrumb générique avec segments personnalisés
   */
  custom: (segments: Array<{ label: string; href?: string }>): BreadcrumbItem[] => {
    const items: BreadcrumbItem[] = [
      { label: 'Accueil', href: '/dashboard' }
    ]

    segments.forEach((segment, index) => {
      const isLast = index === segments.length - 1
      items.push({
        label: segment.label,
        href: isLast ? undefined : segment.href,
        current: isLast
      })
    })

    return items
  }
}