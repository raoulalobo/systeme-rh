/**
 * Fonctions de calcul côté client pour les pointages
 * Version sans dépendance Prisma pour les composants client
 */

// Horaire de référence : 08h00 - 17h00
const HEURE_DEBUT_REFERENCE = 8 // 08h00
const HEURE_FIN_REFERENCE = 17 // 17h00
const HEURES_NORMALES_MAX = 10 // Maximum d'heures normales par jour

/**
 * Interface pour les résultats de calcul côté client
 */
export interface CalculPointageClient {
  heuresNormales: number
  heuresSupplementaires: number
  totalHeures: number
  retard: boolean
  minutesRetard: number
}

/**
 * Calcule les heures de travail et détecte les retards côté client
 */
export function calculerPointageClient(heureDebut: Date, heureFin: Date): CalculPointageClient {
  // Calcul du temps total en heures (avec décimales)
  const diffMs = heureFin.getTime() - heureDebut.getTime()
  const totalHeures = diffMs / (1000 * 60 * 60) // Conversion ms en heures
  
  // Calcul des heures normales et supplémentaires
  const heuresNormales = Math.min(totalHeures, HEURES_NORMALES_MAX)
  const heuresSupplementaires = Math.max(0, totalHeures - HEURES_NORMALES_MAX)
  
  // Détection du retard (arrivée après 08h00)
  const heureArrivee = heureDebut.getHours() + (heureDebut.getMinutes() / 60)
  const retard = heureArrivee > HEURE_DEBUT_REFERENCE
  
  // Calcul des minutes de retard
  let minutesRetard = 0
  if (retard) {
    const minutesArrivee = heureDebut.getHours() * 60 + heureDebut.getMinutes()
    const minutesReference = HEURE_DEBUT_REFERENCE * 60 // 08h00 = 480 minutes
    minutesRetard = minutesArrivee - minutesReference
  }
  
  return {
    heuresNormales: Math.round(heuresNormales * 100) / 100, // Arrondi à 2 décimales
    heuresSupplementaires: Math.round(heuresSupplementaires * 100) / 100,
    totalHeures: Math.round(totalHeures * 100) / 100,
    retard,
    minutesRetard
  }
}

/**
 * Formate les heures pour l'affichage (ex: 1.5 -> "1h30")
 */
export function formaterHeuresClient(heures: number): string {
  const heuresEntieres = Math.floor(heures)
  const minutes = Math.round((heures - heuresEntieres) * 60)
  
  if (minutes === 0) {
    return `${heuresEntieres}h`
  }
  return `${heuresEntieres}h${minutes.toString().padStart(2, '0')}`
}

/**
 * Valide que l'heure de départ est après l'heure d'arrivée
 */
export function validerHeuresClient(heureDebut: Date, heureFin: Date): { valid: boolean; error?: string } {
  if (heureFin <= heureDebut) {
    return {
      valid: false,
      error: "L'heure de départ doit être après l'heure d'arrivée"
    }
  }
  
  const diffMs = heureFin.getTime() - heureDebut.getTime()
  const heures = diffMs / (1000 * 60 * 60)
  
  // Validation : maximum 16h de travail par jour (protection)
  if (heures > 16) {
    return {
      valid: false,
      error: "Impossible de travailler plus de 16h par jour"
    }
  }
  
  // Validation : minimum 30 minutes de travail
  if (heures < 0.5) {
    return {
      valid: false,
      error: "Minimum 30 minutes de travail requis"
    }
  }
  
  return { valid: true }
}