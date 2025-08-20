import * as XLSX from 'xlsx'

/**
 * Interface pour les données de pointage à exporter
 */
interface PointageExport {
  id: string
  date: string
  heureDebut: string
  heureFin: string | null
  statut: string
  lieuTravail: string
  typeJournee: string
  typeMission: string
  description?: string | null
  retard: boolean
  heuresNormales: number | null
  heuresSupplementaires: number | null
  dureeMinutes: number | null
  user: {
    name: string
    matricule: string | null
    poste: string | null
  }
  valideParManager?: {
    name: string
  } | null
  dateValidation?: string | null
  commentaireValidation?: string | null
}

/**
 * Formate une durée en minutes vers le format heures:minutes
 */
function formaterDureeExport(minutes: number | null): string {
  if (!minutes) return '0h00'
  const heures = Math.floor(minutes / 60)
  const mins = minutes % 60
  return `${heures}h${mins.toString().padStart(2, '0')}`
}

/**
 * Formate une date pour l'affichage dans l'export
 */
function formaterDateExport(dateString: string): string {
  return new Date(dateString).toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  })
}

/**
 * Formate une heure pour l'affichage
 */
function formaterHeureExport(heureString: string): string {
  return heureString.substring(0, 5) // Format HH:MM
}

/**
 * Génère un nom de fichier pour l'export
 */
function genererNomFichier(statut: string, prefix: string = 'pointages'): string {
  const now = new Date()
  const dateStr = now.toISOString().split('T')[0] // YYYY-MM-DD
  const heureStr = now.toTimeString().split(' ')[0].replace(/:/g, '') // HHMMSS
  
  const statutLabel = {
    'CLOTURE': 'en_attente',
    'VALIDE': 'valides', 
    'REJETE': 'rejetes'
  }[statut] || statut.toLowerCase()
  
  return `${prefix}_${statutLabel}_${dateStr}_${heureStr}.xlsx`
}

/**
 * Exporte les pointages au format Excel
 */
export function exporterPointagesExcel(
  pointages: PointageExport[], 
  statut: string,
  filtresAppliques?: { [key: string]: string }
): void {
  // Préparer les données pour l'export
  const donneesExport = pointages.map(pointage => ({
    'Employé': pointage.user.name,
    'Matricule': pointage.user.matricule || 'N/A',
    'Poste': pointage.user.poste || 'N/A',
    'Date': formaterDateExport(pointage.date),
    'Heure début': formaterHeureExport(pointage.heureDebut),
    'Heure fin': pointage.heureFin ? formaterHeureExport(pointage.heureFin) : 'En cours',
    'Temps travaillé': formaterDureeExport(pointage.dureeMinutes),
    'Heures normales': formaterDureeExport(pointage.heuresNormales),
    'Heures supplémentaires': formaterDureeExport(pointage.heuresSupplementaires),
    'Lieu de travail': pointage.lieuTravail,
    'Type journée': pointage.typeJournee,
    'Type mission': pointage.typeMission,
    'Retard': pointage.retard ? 'Oui' : 'Non',
    'Statut': pointage.statut,
    'Validé par': pointage.valideParManager?.name || 'N/A',
    'Date validation': pointage.dateValidation ? formaterDateExport(pointage.dateValidation) : 'N/A',
    'Commentaire': pointage.commentaireValidation || 'N/A',
    'Description': pointage.description || 'N/A'
  }))

  // Créer le workbook Excel
  const workbook = XLSX.utils.book_new()
  
  // Créer la feuille principale avec les données
  const worksheet = XLSX.utils.json_to_sheet(donneesExport)
  
  // Ajuster la largeur des colonnes
  const columnWidths = [
    { wch: 20 }, // Employé
    { wch: 12 }, // Matricule
    { wch: 15 }, // Poste
    { wch: 12 }, // Date
    { wch: 12 }, // Heure début
    { wch: 12 }, // Heure fin
    { wch: 15 }, // Temps travaillé
    { wch: 15 }, // Heures normales
    { wch: 18 }, // Heures supplémentaires
    { wch: 15 }, // Lieu de travail
    { wch: 15 }, // Type journée
    { wch: 15 }, // Type mission
    { wch: 8 },  // Retard
    { wch: 12 }, // Statut
    { wch: 20 }, // Validé par
    { wch: 15 }, // Date validation
    { wch: 30 }, // Commentaire
    { wch: 30 }  // Description
  ]
  worksheet['!cols'] = columnWidths

  // Ajouter la feuille au workbook
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Pointages')

  // Créer une feuille de résumé si il y a des filtres
  if (filtresAppliques && Object.keys(filtresAppliques).length > 0) {
    const resumeData = [
      ['Rapport d\'export des pointages'],
      [''],
      ['Date d\'export', new Date().toLocaleDateString('fr-FR') + ' ' + new Date().toLocaleTimeString('fr-FR')],
      ['Statut exporté', statut],
      ['Nombre d\'enregistrements', pointages.length.toString()],
      [''],
      ['Filtres appliqués'],
      ...Object.entries(filtresAppliques).map(([key, value]) => [key, value])
    ]
    
    const resumeWorksheet = XLSX.utils.aoa_to_sheet(resumeData)
    resumeWorksheet['!cols'] = [{ wch: 25 }, { wch: 30 }]
    XLSX.utils.book_append_sheet(workbook, resumeWorksheet, 'Résumé')
  }

  // Générer et télécharger le fichier
  const nomFichier = genererNomFichier(statut, 'validation_pointages')
  XLSX.writeFile(workbook, nomFichier)
}

/**
 * Exporte les congés au format Excel (pour usage futur)
 */
export function exporterCongesExcel(
  conges: any[], 
  statut: string,
  filtresAppliques?: { [key: string]: string }
): void {
  // Préparer les données pour l'export
  const donneesExport = conges.map(conge => ({
    'Employé': conge.user?.name || 'N/A',
    'Matricule': conge.user?.matricule || 'N/A',
    'Type de congé': conge.typeConge,
    'Date début': formaterDateExport(conge.dateDebut),
    'Date fin': formaterDateExport(conge.dateFin),
    'Nombre de jours': conge.nbJours,
    'Motif': conge.motif || 'N/A',
    'Statut': conge.statut,
    'Date demande': formaterDateExport(conge.createdAt),
    'Validé par Manager': conge.valideParManager?.name || 'N/A',
    'Date validation Manager': conge.dateValidationManager ? formaterDateExport(conge.dateValidationManager) : 'N/A',
    'Commentaire Manager': conge.commentaireManager || 'N/A',
    'Validé par RH': conge.valideParRH?.name || 'N/A',
    'Date validation RH': conge.dateValidationRH ? formaterDateExport(conge.dateValidationRH) : 'N/A',
    'Commentaire RH': conge.commentaireRH || 'N/A'
  }))

  // Créer le workbook
  const workbook = XLSX.utils.book_new()
  const worksheet = XLSX.utils.json_to_sheet(donneesExport)
  
  // Ajuster largeurs colonnes
  worksheet['!cols'] = [
    { wch: 20 }, { wch: 12 }, { wch: 15 }, { wch: 12 }, { wch: 12 },
    { wch: 12 }, { wch: 30 }, { wch: 15 }, { wch: 15 }, { wch: 20 },
    { wch: 15 }, { wch: 30 }, { wch: 20 }, { wch: 15 }, { wch: 30 }
  ]

  XLSX.utils.book_append_sheet(workbook, worksheet, 'Congés')

  // Télécharger
  const nomFichier = genererNomFichier(statut, 'validation_conges')
  XLSX.writeFile(workbook, nomFichier)
}