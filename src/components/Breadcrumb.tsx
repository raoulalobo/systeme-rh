'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useBreadcrumb, BreadcrumbItem } from '@/hooks/useBreadcrumb'

// Interface déplacée dans le hook pour éviter la duplication

/**
 * Props du composant Breadcrumb
 */
interface BreadcrumbProps {
  items?: BreadcrumbItem[]
  className?: string
}

/**
 * Configuration de mapping des routes vers des labels personnalisés
 * Permet de définir des noms plus explicites que les noms de dossiers
 */
const ROUTE_LABELS: Record<string, string> = {
  // Pages principales
  'dashboard': 'Tableau de bord',
  'pointage': 'Pointage',
  'conges': 'Gestion des Congés',
  'validations': 'Centre de Validations',
  'employes': 'Gestion Employés',
  'recapitulatifs': 'Récapitulatifs',
  'exports': 'Exports Paie',
  'admin': 'Administration',
  
  // Sous-modules
  'pointages': 'Validation Pointages',
  'bi': 'Tableaux de Bord',
  'historique': 'Historique',
  'provisions': 'Calcul Provisions',
  'sage': 'Export Sage',
  'bulletin': 'Bulletins de Paie',
  
  // Actions
  'nouveau': 'Nouveau',
  'modifier': 'Modifier',
  'details': 'Détails'
}

/**
 * Composant Breadcrumb (Fil d'ariane)
 * Permet la navigation hiérarchique et l'indication de la position actuelle
 */
export default function Breadcrumb({ items, className = '' }: BreadcrumbProps) {
  const pathname = usePathname()
  const { customBreadcrumbs } = useBreadcrumb()

  /**
   * Génère automatiquement les éléments du breadcrumb à partir de l'URL courante
   */
  const generateBreadcrumbItems = (): BreadcrumbItem[] => {
    const segments = pathname.split('/').filter(Boolean)
    const breadcrumbItems: BreadcrumbItem[] = []

    // Ne pas afficher de breadcrumb sur certaines pages
    const excludedPaths = ['/login', '/auth/signin', '/auth/register', '/']
    if (excludedPaths.includes(pathname)) {
      return []
    }

    // Toujours commencer par l'accueil (sauf si on est déjà sur le dashboard)
    if (pathname !== '/dashboard') {
      breadcrumbItems.push({
        label: 'Accueil',
        href: '/dashboard'
      })
    }

    // Construire les éléments du breadcrumb segment par segment
    let currentPath = ''
    
    segments.forEach((segment, index) => {
      currentPath += `/${segment}`
      const isLast = index === segments.length - 1
      
      // Skip le segment 'dashboard' car c'est déjà l'accueil
      if (segment === 'dashboard' && segments.length === 1) {
        return
      }
      
      // Obtenir le label à partir de la configuration ou utiliser le segment
      const label = ROUTE_LABELS[segment] || segment.charAt(0).toUpperCase() + segment.slice(1)
      
      breadcrumbItems.push({
        label,
        href: isLast ? undefined : currentPath,
        current: isLast
      })
    })

    return breadcrumbItems
  }

  // Priorité : items en props > breadcrumbs du contexte > génération automatique
  const breadcrumbItems = items || customBreadcrumbs || generateBreadcrumbItems()

  // Ne pas afficher le breadcrumb s'il n'y a qu'un seul élément (page d'accueil)
  if (breadcrumbItems.length <= 1) {
    return null
  }

  return (
    <nav className={`flex ${className}`} aria-label="Fil d'ariane">
      <ol className="inline-flex items-center space-x-1 md:space-x-2">
        {breadcrumbItems.map((item, index) => (
          <li key={index} className="inline-flex items-center">
            {index > 0 && (
              <svg
                className="w-3 h-3 mx-2 text-gray-400 flex-shrink-0"
                fill="currentColor"
                viewBox="0 0 20 20"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <path
                  fillRule="evenodd"
                  d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z"
                  clipRule="evenodd"
                />
              </svg>
            )}
            
            {item.current || !item.href ? (
              <span
                className={`text-sm font-medium truncate max-w-xs ${
                  item.current 
                    ? 'text-gray-900' 
                    : 'text-gray-700'
                }`}
                aria-current={item.current ? 'page' : undefined}
                title={item.label} // Tooltip pour les textes tronqués
              >
                {item.label}
              </span>
            ) : (
              <Link
                href={item.href}
                className="inline-flex items-center text-sm font-medium text-gray-700 hover:text-blue-600 transition-colors truncate max-w-xs"
                title={item.label} // Tooltip pour les textes tronqués
              >
                {item.label}
              </Link>
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}

// Hook useBreadcrumb déplacé dans /hooks/useBreadcrumb.ts pour éviter la duplication