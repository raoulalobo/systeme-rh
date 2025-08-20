import { z } from 'zod'

/**
 * Schémas de validation Zod pour les pointages
 * Cohérence avec les enums Prisma et validation robuste
 */

// Schémas pour les enums (alignés avec Prisma)
export const LieuTravailSchema = z.enum(['BUREAU', 'MER'], {
  errorMap: () => ({ message: "Le lieu de travail doit être 'Bureau' ou 'En mer'" })
})

export const TypeJourneeSchema = z.enum(['NORMALE', 'FORMATION', 'CHANTIER'], {
  errorMap: () => ({ message: "Le type de journée doit être 'Normale', 'Formation' ou 'Chantier'" })
})

export const TypeMissionSchema = z.enum(['STANDARD', 'LOCAL', 'ETRANGER'], {
  errorMap: () => ({ message: "Le type de mission doit être 'Standard', 'Local' ou 'Étranger'" })
})

// Schéma pour la création d'un pointage d'arrivée
export const PointageArriveeSchema = z.object({
  lieuTravail: LieuTravailSchema,
  typeJournee: TypeJourneeSchema,
  typeMission: TypeMissionSchema,
}).strict()

// Schéma pour la finalisation du pointage (départ)
export const PointageDepartSchema = z.object({
  // Aucune donnée supplémentaire nécessaire pour le départ
  // Tous les calculs sont automatiques
}).strict()

// Schéma pour la validation d'un pointage par le manager
export const ValidationPointageSchema = z.object({
  pointageId: z.string().cuid('ID de pointage invalide'),
  action: z.enum(['VALIDER', 'REJETER'], {
    errorMap: () => ({ message: "L'action doit être 'VALIDER' ou 'REJETER'" })
  }),
  commentaire: z.string().min(1, 'Un commentaire est obligatoire').max(500, 'Le commentaire ne peut pas dépasser 500 caractères')
}).strict()

// Schéma pour les filtres de recherche des pointages équipe
export const FiltresPointagesEquipeSchema = z.object({
  dateDebut: z.string().optional(),
  dateFin: z.string().optional(),
  employeId: z.string().optional(),
  statut: z.enum(['CLOTURE', 'VALIDE', 'REJETE']).optional()
}).strict()

// Types inférés depuis les schémas Zod
export type LieuTravailType = z.infer<typeof LieuTravailSchema>
export type TypeJourneeType = z.infer<typeof TypeJourneeSchema>
export type TypeMissionType = z.infer<typeof TypeMissionSchema>
export type PointageArriveeInput = z.infer<typeof PointageArriveeSchema>
export type PointageDepartInput = z.infer<typeof PointageDepartSchema>
export type ValidationPointageInput = z.infer<typeof ValidationPointageSchema>
export type FiltresPointagesEquipeInput = z.infer<typeof FiltresPointagesEquipeSchema>

// Constantes pour les options d'interface utilisateur
export const LIEUX_TRAVAIL = [
  { value: 'BUREAU' as const, label: 'Bureau' },
  { value: 'MER' as const, label: 'En mer' }
] as const

export const TYPES_JOURNEE = [
  { value: 'NORMALE' as const, label: 'Journée normale' },
  { value: 'FORMATION' as const, label: 'Formation' },
  { value: 'CHANTIER' as const, label: 'Chantier' }
] as const

export const TYPES_MISSION = [
  { value: 'STANDARD' as const, label: 'Mission standard' },
  { value: 'LOCAL' as const, label: 'Mission locale' },
  { value: 'ETRANGER' as const, label: 'Mission à l\'étranger' }
] as const

// Fonctions utilitaires de validation
export function validatePointageArrivee(data: unknown): { success: true; data: PointageArriveeInput } | { success: false; error: string } {
  try {
    const validData = PointageArriveeSchema.parse(data)
    return { success: true, data: validData }
  } catch (error) {
    if (error instanceof z.ZodError) {
      const firstError = error.errors[0]
      return { success: false, error: firstError?.message || 'Données invalides' }
    }
    return { success: false, error: 'Erreur de validation inconnue' }
  }
}

export function validatePointageDepart(data: unknown): { success: true; data: PointageDepartInput } | { success: false; error: string } {
  try {
    const validData = PointageDepartSchema.parse(data)
    return { success: true, data: validData }
  } catch (error) {
    if (error instanceof z.ZodError) {
      const firstError = error.errors[0]
      return { success: false, error: firstError?.message || 'Données invalides' }
    }
    return { success: false, error: 'Erreur de validation inconnue' }
  }
}

// Fonction de validation pour les actions manager
export function validateValidationPointage(data: unknown): { success: true; data: ValidationPointageInput } | { success: false; error: string } {
  try {
    const validData = ValidationPointageSchema.parse(data)
    return { success: true, data: validData }
  } catch (error) {
    if (error instanceof z.ZodError) {
      const firstError = error.errors[0]
      return { success: false, error: firstError?.message || 'Données invalides' }
    }
    return { success: false, error: 'Erreur de validation inconnue' }
  }
}

// Fonction de validation pour les filtres équipe
export function validateFiltresPointagesEquipe(data: unknown): { success: true; data: FiltresPointagesEquipeInput } | { success: false; error: string } {
  try {
    const validData = FiltresPointagesEquipeSchema.parse(data)
    return { success: true, data: validData }
  } catch (error) {
    if (error instanceof z.ZodError) {
      const firstError = error.errors[0]
      return { success: false, error: firstError?.message || 'Données invalides' }
    }
    return { success: false, error: 'Erreur de validation inconnue' }
  }
}