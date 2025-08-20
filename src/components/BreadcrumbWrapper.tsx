'use client'

import { useEffect } from 'react'
import { useBreadcrumb, BreadcrumbItem } from '@/hooks/useBreadcrumb'

/**
 * Props du wrapper breadcrumb
 */
interface BreadcrumbWrapperProps {
  breadcrumbs?: BreadcrumbItem[]
  children: React.ReactNode
}

/**
 * Composant wrapper pour définir des breadcrumbs personnalisés
 * Utile pour les pages server components qui ont besoin de breadcrumbs spécifiques
 */
export default function BreadcrumbWrapper({ breadcrumbs, children }: BreadcrumbWrapperProps) {
  const { setBreadcrumbs, clearBreadcrumbs } = useBreadcrumb()

  useEffect(() => {
    if (breadcrumbs) {
      setBreadcrumbs(breadcrumbs)
    }

    // Cleanup au démontage
    return () => {
      clearBreadcrumbs()
    }
  }, [breadcrumbs, setBreadcrumbs, clearBreadcrumbs])

  return <>{children}</>
}

/**
 * Utilitaires pour créer des breadcrumbs courants
 */
export const CommonBreadcrumbs = {
  /**
   * Breadcrumb pour les pages de détail d'employé
   */
  employeeDetail: (employeeName: string): BreadcrumbItem[] => [
    { label: 'Accueil', href: '/dashboard' },
    { label: 'Gestion Employés', href: '/employes' },
    { label: `Détails - ${employeeName}`, current: true }
  ],

  /**
   * Breadcrumb pour les validations avec contexte
   */
  validationWithContext: (module: string, count: number): BreadcrumbItem[] => [
    { label: 'Accueil', href: '/dashboard' },
    { label: 'Centre de Validations', href: '/validations' },
    { label: `${module} (${count} en attente)`, current: true }
  ],

  /**
   * Breadcrumb pour les exports avec période
   */
  exportWithPeriod: (type: string, periode: string): BreadcrumbItem[] => [
    { label: 'Accueil', href: '/dashboard' },
    { label: 'Exports Paie', href: '/exports' },
    { label: `${type} - ${periode}`, current: true }
  ],

  /**
   * Breadcrumb pour les récapitulatifs avec employé
   */
  recapWithEmployee: (employeeName: string, periode: string): BreadcrumbItem[] => [
    { label: 'Accueil', href: '/dashboard' },
    { label: 'Récapitulatifs', href: '/recapitulatifs' },
    { label: `${employeeName} - ${periode}`, current: true }
  ]
}