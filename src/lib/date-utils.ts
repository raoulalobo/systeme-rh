/**
 * Utilitaires pour la gestion des dates avec prise en compte du timezone local
 */

/**
 * Obtient la date du jour en format Date locale (00:00:00 dans le timezone local)
 * Corrige le problème de décalage timezone qui causait l'enregistrement 
 * des pointages avec la date du jour précédent
 */
export function getDateDuJourLocale(): Date {
  const maintenant = new Date()
  
  // Créer une date locale à 00:00:00 dans le timezone de l'utilisateur
  // En utilisant toDateString() puis new Date(), on évite les problèmes UTC
  const dateString = maintenant.toDateString() // "Wed Aug 20 2025"
  const dateLocale = new Date(dateString) // Crée à 00:00:00 local
  
  return dateLocale
}

/**
 * Vérifie si deux dates correspondent au même jour local
 */
export function isSameLocalDay(date1: Date | string, date2: Date | string): boolean {
  const d1 = new Date(date1)
  const d2 = new Date(date2)
  
  return (
    d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getDate() === d2.getDate()
  )
}

/**
 * Vérifie si une date correspond à aujourd'hui (jour local)
 */
export function isToday(date: Date | string): boolean {
  return isSameLocalDay(date, new Date())
}

/**
 * Formate une date pour l'affichage (format français)
 */
export function formatDateFr(date: Date | string, options?: Intl.DateTimeFormatOptions): string {
  const d = new Date(date)
  const defaultOptions: Intl.DateTimeFormatOptions = {
    weekday: 'short',
    day: 'numeric', 
    month: 'short',
    year: 'numeric'
  }
  
  return d.toLocaleDateString('fr-FR', { ...defaultOptions, ...options })
}

/**
 * Debug: affiche des informations sur les dates et timezone
 */
export function debugDateInfo() {
  const now = new Date()
  const locale = getDateDuJourLocale()
  
  console.log('=== DEBUG DATE INFO ===')
  console.log('Date système (UTC):', now.toISOString())
  console.log('Date système (local):', now.toString())
  console.log('Date du jour locale:', locale.toISOString())
  console.log('Timezone:', Intl.DateTimeFormat().resolvedOptions().timeZone)
  console.log('======================')
}