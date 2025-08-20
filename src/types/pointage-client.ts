/**
 * Types TypeScript pour les composants client
 * Version simplifiée sans dépendance Prisma
 */

// Types pour les enums (alignés avec Prisma et Zod)
export type LieuTravailClient = 'BUREAU' | 'MER'
export type StatutPointageClient = 'EN_COURS' | 'EN_ATTENTE' | 'VALIDE' | 'REJETE'
export type TypeJourneeClient = 'NORMALE' | 'FORMATION' | 'CHANTIER'
export type TypeMissionClient = 'STANDARD' | 'LOCAL' | 'ETRANGER'

// Interface pour un pointage côté client
export interface PointageClient {
  id: string
  userId: string
  date: Date | string
  heureDebut: Date | string | null
  heureFin: Date | string | null
  statut: StatutPointageClient
  lieuTravail: LieuTravailClient
  typeJournee: TypeJourneeClient
  typeMission: TypeMissionClient
  description?: string | null
  dureeMinutes?: number | null
  heuresNormales?: number | null
  heuresSupplementaires?: number | null
  heuresRecuperation?: number | null
  retard: boolean
  valideParManagerId?: string | null
  dateValidation?: Date | string | null
  commentaireValidation?: string | null
  createdAt: Date | string
  updatedAt: Date | string
}

// Interface pour les props du composant
export interface PointageInterfaceProps {
  pointageExistant: PointageClient | null
  userId: string
}