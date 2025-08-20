# Système de Fil d'Ariane (Breadcrumb)

Le système de fil d'ariane a été intégré dans toutes les pages de l'application pour améliorer la navigation et indiquer clairement la position actuelle de l'utilisateur.

## Fonctionnalités

### ✅ Génération Automatique
- **Automatique** : Le breadcrumb est généré automatiquement à partir de l'URL
- **Intelligent** : Utilise un mapping personnalisé pour des labels plus explicites
- **Responsive** : S'adapte aux écrans mobiles et desktop
- **Accessible** : Markup semantic avec `aria-label` et `aria-current`

### ✅ Breadcrumbs Personnalisés
- **Context API** : Permet aux pages de définir des breadcrumbs spécifiques
- **Priorité** : Props > Context > Génération automatique
- **Wrapper** : BreadcrumbWrapper pour les Server Components

### ✅ Configuration Avancée
- **Pages exclues** : Certaines pages n'affichent pas de breadcrumb (/login, /, etc.)
- **Troncature** : Les labels longs sont tronqués avec tooltips
- **Styling** : Design cohérent avec le système de design

## Mapping des Routes

```typescript
const ROUTE_LABELS = {
  // Pages principales
  'dashboard': 'Tableau de bord',
  'pointage': 'Pointage',
  'conges': 'Gestion des Congés',
  'validations': 'Centre de Validations',
  'employes': 'Gestion Employés',
  
  // Sous-modules
  'pointages': 'Validation Pointages',
  'bi': 'Tableaux de Bord',
  'provisions': 'Calcul Provisions',
  // ...
}
```

## Exemples d'Affichage

### Pages Standard
- `/dashboard` → Pas de breadcrumb (page d'accueil)
- `/pointage` → `Accueil > Pointage`
- `/conges` → `Accueil > Gestion des Congés`
- `/validations` → `Accueil > Centre de Validations`
- `/validations/pointages` → `Accueil > Centre de Validations > Validation Pointages`
- `/validations/conges` → `Accueil > Centre de Validations > Congés`

### Pages avec Breadcrumbs Personnalisés
```tsx
// Exemple d'utilisation dans un Server Component
export default function EmployeDetailPage({ params }: { params: { id: string } }) {
  const employe = await getEmploye(params.id)
  
  return (
    <BreadcrumbWrapper 
      breadcrumbs={CommonBreadcrumbs.employeeDetail(employe.name)}
    >
      <DashboardLayout>
        {/* Contenu de la page */}
      </DashboardLayout>
    </BreadcrumbWrapper>
  )
}
```

## Intégration

### 1. Automatique
Le breadcrumb s'affiche automatiquement sur toutes les pages qui utilisent `DashboardLayout` :

```tsx
<DashboardLayout>
  {/* Le breadcrumb s'affiche automatiquement ici */}
  <YourPageContent />
</DashboardLayout>
```

### 2. Personnalisé avec Props
```tsx
<Breadcrumb items={[
  { label: 'Accueil', href: '/dashboard' },
  { label: 'Employés', href: '/employes' },
  { label: 'Jean Dupont', current: true }
]} />
```

### 3. Personnalisé avec Context
```tsx
'use client'

function MyComponent() {
  const { setBreadcrumbs } = useBreadcrumb()
  
  useEffect(() => {
    setBreadcrumbs([
      { label: 'Accueil', href: '/dashboard' },
      { label: 'Page Spéciale', current: true }
    ])
  }, [setBreadcrumbs])
  
  return <div>Contenu</div>
}
```

### 4. Utilitaires Prêts à l'Emploi
```tsx
import { CommonBreadcrumbs } from '@/components/BreadcrumbWrapper'

// Détail employé
const breadcrumbs = CommonBreadcrumbs.employeeDetail('Jean Dupont')

// Validation avec compteur
const breadcrumbs = CommonBreadcrumbs.validationWithContext('Pointages', 5)

// Export avec période
const breadcrumbs = CommonBreadcrumbs.exportWithPeriod('Sage', 'Janvier 2024')
```

## Architecture

```
src/
├── components/
│   ├── Breadcrumb.tsx           # Composant principal
│   ├── BreadcrumbProvider.tsx   # Context Provider
│   └── BreadcrumbWrapper.tsx    # Wrapper + utilitaires
├── hooks/
│   └── useBreadcrumb.ts         # Hook + Context
└── app/
    └── (toutes les pages utilisent DashboardLayout)
```

## Avantages

1. **Navigation Améliorée** : L'utilisateur sait toujours où il se trouve
2. **Navigation Rapide** : Clics directs vers les pages parentes
3. **UX Cohérente** : Design uniforme sur toute l'application
4. **SEO-Friendly** : Markup sémantique correct
5. **Accessible** : Support complet des lecteurs d'écran
6. **Mobile-Friendly** : Responsive avec troncature intelligente

## Configuration pour Nouvelles Pages

Pour ajouter de nouveaux labels personnalisés, modifier le `ROUTE_LABELS` dans `/src/components/Breadcrumb.tsx` :

```typescript
const ROUTE_LABELS: Record<string, string> = {
  // Ajouter vos nouvelles routes
  'nouvelle-page': 'Ma Nouvelle Page',
  'sous-module': 'Sous Module Spécial'
}
```

Le système est maintenant pleinement opérationnel sur toutes les pages de l'application ! 🚀