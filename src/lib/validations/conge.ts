import { z } from 'zod'

/**
 * Schémas de validation Zod pour la gestion des congés
 * Cohérence avec les enums Prisma et règles métier (24j/an, cumul, anti-retard)
 */

// Schémas pour les enums (alignés avec Prisma)
export const TypeCongeSchema = z.enum([
  'CP',           // Congés Payés
  'RTT',          // Récupération Temps de Travail  
  'MALADIE',      // Congé maladie
  'FORMATION',    // Formation professionnelle
  'RECUPERATION', // Récupération heures sup
  'EXCEPTIONNEL'  // Congé exceptionnel (mariage, etc.)
], {
  errorMap: () => ({ message: "Type de congé invalide" })
})

export const StatutCongeSchema = z.enum([
  'EN_ATTENTE', 
  'VALIDE_MANAGER', 
  'VALIDE_RH', 
  'REJETE', 
  'ANNULE'
], {
  errorMap: () => ({ message: "Statut de congé invalide" })
})

// Schéma pour la demande de congé employé
export const DemandeCongeSchema = z.object({
  typeConge: TypeCongeSchema,
  dateDebut: z.string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Format de date invalide (YYYY-MM-DD)'),
  dateFin: z.string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Format de date invalide (YYYY-MM-DD)'),
  motif: z.string()
    .min(10, 'Le motif doit faire au moins 10 caractères')
    .max(500, 'Le motif ne peut pas dépasser 500 caractères')
}).strict()
  .refine((data) => {
    // Vérification que dateFin >= dateDebut
    const debut = new Date(data.dateDebut)
    const fin = new Date(data.dateFin)
    return fin >= debut
  }, {
    message: "La date de fin doit être postérieure ou égale à la date de début",
    path: ["dateFin"]
  })
  .refine((data) => {
    // Vérification que les dates ne sont pas dans le passé
    const aujourd_hui = new Date()
    aujourd_hui.setHours(0, 0, 0, 0)
    const debut = new Date(data.dateDebut)
    return debut >= aujourd_hui
  }, {
    message: "Impossible de demander des congés dans le passé",
    path: ["dateDebut"]
  })

// Schéma pour l'annulation d'une demande de congé
export const AnnulationCongeSchema = z.object({
  congeId: z.string().cuid('ID de congé invalide'),
  motifAnnulation: z.string()
    .min(5, 'Le motif d\'annulation doit faire au moins 5 caractères')
    .max(200, 'Le motif d\'annulation ne peut pas dépasser 200 caractères')
}).strict()

// Schéma pour la validation d'un congé par le manager
export const ValidationCongeSchema = z.object({
  congeId: z.string().cuid('ID de congé invalide'),
  action: z.enum(['VALIDER', 'REJETER'], {
    errorMap: () => ({ message: "L'action doit être 'VALIDER' ou 'REJETER'" })
  }),
  commentaire: z.string()
    .min(1, 'Un commentaire est obligatoire')
    .max(500, 'Le commentaire ne peut pas dépasser 500 caractères')
}).strict()

// Schéma pour les filtres de recherche des congés équipe
export const FiltresCongesEquipeSchema = z.object({
  dateDebut: z.string().optional(),
  dateFin: z.string().optional(),
  employeId: z.string().optional(),
  statut: StatutCongeSchema.optional(),
  typeConge: TypeCongeSchema.optional()
}).strict()

// Schéma pour la recherche de congés employé
export const FiltresCongesEmployeSchema = z.object({
  annee: z.number().int()
    .min(2020, 'Année invalide')
    .max(new Date().getFullYear() + 1, 'Année invalide')
    .optional(),
  statut: StatutCongeSchema.optional(),
  typeConge: TypeCongeSchema.optional()
}).strict()

// Schéma pour le calcul des provisions de congés
export const CalculProvisionSchema = z.object({
  userId: z.string().cuid('ID utilisateur invalide'),
  annee: z.number().int()
    .min(2020, 'Année invalide')
    .max(new Date().getFullYear() + 5, 'Année invalide')
}).strict()

// Types inférés depuis les schémas Zod
export type TypeCongeType = z.infer<typeof TypeCongeSchema>
export type StatutCongeType = z.infer<typeof StatutCongeSchema>
export type DemandeCongeInput = z.infer<typeof DemandeCongeSchema>
export type AnnulationCongeInput = z.infer<typeof AnnulationCongeSchema>
export type ValidationCongeInput = z.infer<typeof ValidationCongeSchema>
export type FiltresCongesEquipeInput = z.infer<typeof FiltresCongesEquipeSchema>
export type FiltresCongesEmployeInput = z.infer<typeof FiltresCongesEmployeSchema>
export type CalculProvisionInput = z.infer<typeof CalculProvisionSchema>

// Constantes pour les options d'interface utilisateur
export const TYPES_CONGE = [
  { value: 'CP' as const, label: 'Congés Payés', description: 'Congés annuels payés' },
  { value: 'RTT' as const, label: 'RTT', description: 'Récupération du Temps de Travail' },
  { value: 'MALADIE' as const, label: 'Maladie', description: 'Congé maladie' },
  { value: 'FORMATION' as const, label: 'Formation', description: 'Formation professionnelle' },
  { value: 'RECUPERATION' as const, label: 'Récupération', description: 'Récupération d\'heures supplémentaires' },
  { value: 'EXCEPTIONNEL' as const, label: 'Exceptionnel', description: 'Événement familial, mariage, etc.' }
] as const

export const STATUTS_CONGE = [
  { value: 'EN_ATTENTE' as const, label: 'En attente', color: 'orange' },
  { value: 'VALIDE_MANAGER' as const, label: 'Validé Manager', color: 'blue' },
  { value: 'VALIDE_RH' as const, label: 'Validé RH', color: 'green' },
  { value: 'REJETE' as const, label: 'Rejeté', color: 'red' },
  { value: 'ANNULE' as const, label: 'Annulé', color: 'gray' }
] as const

// Constantes métier
export const CONGES_ANNUELS = 24 // Nombre de jours de congés par an
export const JOURS_ACQUIS_MENSUEL = CONGES_ANNUELS / 12 // 2 jours par mois

// Fonctions utilitaires de validation
export function validateDemandeConge(data: unknown): { success: true; data: DemandeCongeInput } | { success: false; error: string } {
  try {
    const validData = DemandeCongeSchema.parse(data)
    return { success: true, data: validData }
  } catch (error) {
    if (error instanceof z.ZodError) {
      const firstError = error.errors[0]
      return { success: false, error: firstError?.message || 'Données invalides' }
    }
    return { success: false, error: 'Erreur de validation inconnue' }
  }
}

export function validateAnnulationConge(data: unknown): { success: true; data: AnnulationCongeInput } | { success: false; error: string } {
  try {
    const validData = AnnulationCongeSchema.parse(data)
    return { success: true, data: validData }
  } catch (error) {
    if (error instanceof z.ZodError) {
      const firstError = error.errors[0]
      return { success: false, error: firstError?.message || 'Données invalides' }
    }
    return { success: false, error: 'Erreur de validation inconnue' }
  }
}

export function validateValidationConge(data: unknown): { success: true; data: ValidationCongeInput } | { success: false; error: string } {
  try {
    const validData = ValidationCongeSchema.parse(data)
    return { success: true, data: validData }
  } catch (error) {
    if (error instanceof z.ZodError) {
      const firstError = error.errors[0]
      return { success: false, error: firstError?.message || 'Données invalides' }
    }
    return { success: false, error: 'Erreur de validation inconnue' }
  }
}

export function validateFiltresCongesEquipe(data: unknown): { success: true; data: FiltresCongesEquipeInput } | { success: false; error: string } {
  try {
    const validData = FiltresCongesEquipeSchema.parse(data)
    return { success: true, data: validData }
  } catch (error) {
    if (error instanceof z.ZodError) {
      const firstError = error.errors[0]
      return { success: false, error: firstError?.message || 'Données invalides' }
    }
    return { success: false, error: 'Erreur de validation inconnue' }
  }
}

export function validateFiltresCongesEmploye(data: unknown): { success: true; data: FiltresCongesEmployeInput } | { success: false; error: string } {
  try {
    const validData = FiltresCongesEmployeSchema.parse(data)
    return { success: true, data: validData }
  } catch (error) {
    if (error instanceof z.ZodError) {
      const firstError = error.errors[0]
      return { success: false, error: firstError?.message || 'Données invalides' }
    }
    return { success: false, error: 'Erreur de validation inconnue' }
  }
}

/**
 * Calcule le nombre de jours ouvrables entre deux dates (exclut weekends)
 */
export function calculerJoursOuvrables(dateDebut: Date, dateFin: Date): number {
  let count = 0
  const current = new Date(dateDebut)
  
  while (current <= dateFin) {
    const dayOfWeek = current.getDay()
    if (dayOfWeek !== 0 && dayOfWeek !== 6) { // Lundi = 1, Vendredi = 5
      count++
    }
    current.setDate(current.getDate() + 1)
  }
  
  return count
}

/**
 * Vérifie si une date est un weekend
 */
export function estWeekend(date: Date): boolean {
  const dayOfWeek = date.getDay()
  return dayOfWeek === 0 || dayOfWeek === 6 // Dimanche = 0, Samedi = 6
}

/**
 * Calcule les jours de congés acquis jusqu'à une date donnée
 */
export function calculerJoursAcquis(dateEmbauche: Date, dateCalcul: Date = new Date()): number {
  const moisTravailles = calculerMoisTravailles(dateEmbauche, dateCalcul)
  return Math.floor(moisTravailles * JOURS_ACQUIS_MENSUEL * 100) / 100 // Arrondi à 2 décimales
}

/**
 * Calcule le nombre de mois travaillés entre deux dates
 */
export function calculerMoisTravailles(dateEmbauche: Date, dateCalcul: Date): number {
  const diffMs = dateCalcul.getTime() - dateEmbauche.getTime()
  const diffMois = diffMs / (1000 * 60 * 60 * 24 * 30.44) // Approximation : 30.44 jours/mois
  return Math.max(0, diffMois)
}