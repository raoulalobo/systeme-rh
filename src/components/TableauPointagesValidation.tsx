'use client'

import { useState, useEffect, useMemo } from 'react'
import { formaterHeuresClient, calculerPointageClient } from '@/lib/pointage-calculations-client'
import { exporterPointagesExcel } from '@/lib/export-utils'
import DetailsPointageModal from './DetailsPointageModal'

/**
 * Composant tableau pour la validation des pointages par les managers
 * Affichage structuré avec recherche, filtres, tris et pagination
 */

interface PointageAvecUtilisateur {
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
    id: string
    name: string
    email: string
    matricule: string | null
    poste: string | null
  }
  valideParManager: {
    id: string
    name: string
  } | null
  dateValidation: string | null
  commentaireValidation: string | null
}

interface TableauPointagesValidationProps {
  statut?: 'CLOTURE' | 'VALIDE' | 'REJETE'
}

type SortField = 'name' | 'date' | 'heures' | 'lieu' | 'retard'
type SortDirection = 'asc' | 'desc'

export default function TableauPointagesValidation({ statut = 'CLOTURE' }: TableauPointagesValidationProps) {
  const [pointages, setPointages] = useState<PointageAvecUtilisateur[]>([])
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  
  // États pour la recherche et les filtres
  const [searchTerm, setSearchTerm] = useState('')
  const [filtreEmploye, setFiltreEmploye] = useState('')
  const [filtreDateDebut, setFiltreDateDebut] = useState('')
  const [filtreDateFin, setFiltreDateFin] = useState('')
  const [filtreLieu, setFiltreLieu] = useState('')
  const [filtreTypeJournee, setFiltreTypeJournee] = useState('')
  const [filtreRetard, setFiltreRetard] = useState('')
  
  // États pour le tri
  const [sortField, setSortField] = useState<SortField>('date')
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc')
  
  // États pour la pagination
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage, setItemsPerPage] = useState(25)
  
  // États pour les modals
  const [modalOpen, setModalOpen] = useState(false)
  const [actionType, setActionType] = useState<'VALIDER' | 'REJETER' | null>(null)
  const [selectedPointage, setSelectedPointage] = useState<PointageAvecUtilisateur | null>(null)
  const [commentaire, setCommentaire] = useState('')
  const [detailsModalOpen, setDetailsModalOpen] = useState(false)
  const [pointageDetails, setPointageDetails] = useState<PointageAvecUtilisateur | null>(null)

  // Chargement des pointages
  useEffect(() => {
    loadPointages()
  }, [statut])

  const loadPointages = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ statut })
      const response = await fetch(`/api/validations/pointages/equipe?${params}`)
      
      if (response.ok) {
        const data = await response.json()
        setPointages(data)
      } else {
        console.error('Erreur lors du chargement des pointages')
      }
    } catch (error) {
      console.error('Erreur:', error)
    } finally {
      setLoading(false)
    }
  }

  // Calcul des heures avec fallback côté client
  const calculerHeures = (pointage: PointageAvecUtilisateur) => {
    let heuresNormales = typeof pointage.heuresNormales === 'number' ? pointage.heuresNormales : 0
    let heuresSupplementaires = typeof pointage.heuresSupplementaires === 'number' ? pointage.heuresSupplementaires : 0
    
    // Si les heures sont nulles ou à 0, calculer côté client avec les horaires
    if ((heuresNormales === 0 && heuresSupplementaires === 0) && pointage.heureDebut && pointage.heureFin) {
      try {
        const heureDebut = new Date(pointage.heureDebut)
        const heureFin = new Date(pointage.heureFin)
        const calculClient = calculerPointageClient(heureDebut, heureFin)
        
        heuresNormales = calculClient.heuresNormales
        heuresSupplementaires = calculClient.heuresSupplementaires
      } catch (error) {
        console.warn('Erreur calcul heures côté client:', error)
      }
    }
    
    return { heuresNormales, heuresSupplementaires }
  }

  // Liste des employés pour le filtre
  const employes = useMemo(() => {
    const uniqueEmployes = pointages.reduce((acc, pointage) => {
      if (!acc.find(emp => emp.id === pointage.user.id)) {
        acc.push({
          id: pointage.user.id,
          name: pointage.user.name,
          matricule: pointage.user.matricule
        })
      }
      return acc
    }, [] as Array<{ id: string, name: string, matricule: string | null }>)
    
    return uniqueEmployes.sort((a, b) => a.name.localeCompare(b.name))
  }, [pointages])

  // Filtrage et tri des pointages
  const pointagesFiltres = useMemo(() => {
    let filtered = pointages.filter(pointage => {
      // Recherche par nom ou matricule
      if (searchTerm) {
        const searchLower = searchTerm.toLowerCase()
        const matchName = pointage.user.name.toLowerCase().includes(searchLower)
        const matchMatricule = pointage.user.matricule?.toLowerCase().includes(searchLower)
        if (!matchName && !matchMatricule) return false
      }
      
      // Filtre par employé
      if (filtreEmploye && pointage.user.id !== filtreEmploye) return false
      
      // Filtre par date
      if (filtreDateDebut) {
        const datePointage = new Date(pointage.date)
        const dateFiltre = new Date(filtreDateDebut)
        if (datePointage < dateFiltre) return false
      }
      
      if (filtreDateFin) {
        const datePointage = new Date(pointage.date)
        const dateFiltre = new Date(filtreDateFin)
        if (datePointage > dateFiltre) return false
      }
      
      // Filtre par lieu de travail
      if (filtreLieu && pointage.lieuTravail !== filtreLieu) return false
      
      // Filtre par type de journée
      if (filtreTypeJournee && pointage.typeJournee !== filtreTypeJournee) return false
      
      // Filtre par retard
      if (filtreRetard === 'avec' && !pointage.retard) return false
      if (filtreRetard === 'sans' && pointage.retard) return false
      
      return true
    })
    
    // Tri
    filtered.sort((a, b) => {
      let aVal: any, bVal: any
      
      switch (sortField) {
        case 'name':
          aVal = a.user.name
          bVal = b.user.name
          break
        case 'date':
          aVal = new Date(a.date)
          bVal = new Date(b.date)
          break
        case 'heures':
          const heuresA = calculerHeures(a)
          const heuresB = calculerHeures(b)
          aVal = heuresA.heuresNormales + heuresA.heuresSupplementaires
          bVal = heuresB.heuresNormales + heuresB.heuresSupplementaires
          break
        case 'lieu':
          aVal = a.lieuTravail
          bVal = b.lieuTravail
          break
        case 'retard':
          aVal = a.retard ? 1 : 0
          bVal = b.retard ? 1 : 0
          break
        default:
          return 0
      }
      
      if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1
      if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1
      return 0
    })
    
    return filtered
  }, [pointages, searchTerm, filtreEmploye, filtreDateDebut, filtreDateFin, filtreLieu, filtreTypeJournee, filtreRetard, sortField, sortDirection])

  // Pagination
  const totalPages = Math.ceil(pointagesFiltres.length / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const endIndex = startIndex + itemsPerPage
  const pointagesPagination = pointagesFiltres.slice(startIndex, endIndex)

  // Fonction pour changer le tri
  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortDirection('asc')
    }
  }

  // Reset des filtres
  const resetFiltres = () => {
    setSearchTerm('')
    setFiltreEmploye('')
    setFiltreDateDebut('')
    setFiltreDateFin('')
    setFiltreLieu('')
    setFiltreTypeJournee('')
    setFiltreRetard('')
    setCurrentPage(1)
  }

  // Export Excel des pointages filtrés
  const exporterExcel = () => {
    if (pointagesFiltres.length === 0) {
      alert('Aucune donnée à exporter avec les filtres actuels')
      return
    }

    // Préparer les filtres appliqués pour le résumé
    const filtresAppliques: { [key: string]: string } = {}
    if (searchTerm) filtresAppliques['Recherche'] = searchTerm
    if (filtreEmploye) filtresAppliques['Employé'] = filtreEmploye
    if (filtreDateDebut) filtresAppliques['Date début'] = filtreDateDebut
    if (filtreDateFin) filtresAppliques['Date fin'] = filtreDateFin
    if (filtreLieu) filtresAppliques['Lieu'] = filtreLieu
    if (filtreTypeJournee) filtresAppliques['Type journée'] = filtreTypeJournee
    if (filtreRetard) filtresAppliques['Retard'] = filtreRetard === 'true' ? 'Oui' : 'Non'

    // Exporter les données filtrées
    exporterPointagesExcel(pointagesFiltres, statut, filtresAppliques)
  }

  // Ouverture du modal de validation/rejet
  const openValidationModal = (pointage: PointageAvecUtilisateur, action: 'VALIDER' | 'REJETER') => {
    setSelectedPointage(pointage)
    setActionType(action)
    setCommentaire('')
    setModalOpen(true)
  }

  // Ouverture du modal de détails
  const openDetailsModal = (pointage: PointageAvecUtilisateur) => {
    setPointageDetails(pointage)
    setDetailsModalOpen(true)
  }

  // Fermeture du modal de détails
  const closeDetailsModal = () => {
    setDetailsModalOpen(false)
    setPointageDetails(null)
  }

  // Soumission de la validation/rejet
  const handleSubmitValidation = async () => {
    if (!selectedPointage || !actionType || !commentaire.trim()) return

    setActionLoading(selectedPointage.id)
    try {
      const endpoint = actionType === 'VALIDER' ? '/api/validations/pointages/valider' : '/api/validations/pointages/rejeter'
      
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pointageId: selectedPointage.id,
          commentaire: commentaire.trim()
        })
      })

      if (response.ok) {
        // Recharger les pointages
        await loadPointages()
        setModalOpen(false)
        setSelectedPointage(null)
        setActionType(null)
        setCommentaire('')
      } else {
        const error = await response.json()
        alert(`Erreur: ${error.message || 'Une erreur est survenue'}`)
      }
    } catch (error) {
      alert('Erreur de connexion')
    } finally {
      setActionLoading(null)
    }
  }

  if (loading) {
    return (
      <div className="text-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
        <p className="text-gray-700 mt-2">Chargement des pointages...</p>
      </div>
    )
  }

  return (
    <>
      {/* Barre de recherche et filtres */}
      <div className="bg-white p-6 space-y-4 border-b">
        {/* Barre de recherche */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex-1 max-w-md">
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <input
                type="text"
                placeholder="Rechercher par nom ou matricule..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            <span className="text-sm text-gray-700">
              {pointagesFiltres.length} résultat{pointagesFiltres.length > 1 ? 's' : ''}
            </span>
            <button
              onClick={resetFiltres}
              className="px-3 py-2 text-sm bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-md transition-colors"
            >
              Reset filtres
            </button>
            <button
              onClick={exporterExcel}
              disabled={pointagesFiltres.length === 0}
              className="px-3 py-2 text-sm bg-green-600 hover:bg-green-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white rounded-md transition-colors flex items-center space-x-2"
              title="Exporter les résultats au format Excel"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <span>Export Excel</span>
            </button>
          </div>
        </div>

        {/* Filtres avancés */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {/* Filtre employé */}
          <select
            value={filtreEmploye}
            onChange={(e) => setFiltreEmploye(e.target.value)}
            className="block w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="">Tous les employés</option>
            {employes.map(emp => (
              <option key={emp.id} value={emp.id}>
                {emp.name} ({emp.matricule})
              </option>
            ))}
          </select>

          {/* Filtre date début */}
          <input
            type="date"
            value={filtreDateDebut}
            onChange={(e) => setFiltreDateDebut(e.target.value)}
            className="block w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
          />

          {/* Filtre date fin */}
          <input
            type="date"
            value={filtreDateFin}
            onChange={(e) => setFiltreDateFin(e.target.value)}
            className="block w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
          />

          {/* Filtre lieu */}
          <select
            value={filtreLieu}
            onChange={(e) => setFiltreLieu(e.target.value)}
            className="block w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="">Tous les lieux</option>
            <option value="BUREAU">Bureau</option>
            <option value="EN_MER">En mer</option>
          </select>

          {/* Filtre type journée */}
          <select
            value={filtreTypeJournee}
            onChange={(e) => setFiltreTypeJournee(e.target.value)}
            className="block w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="">Tous types</option>
            <option value="NORMALE">Normale</option>
            <option value="CHANTIER">Chantier</option>
          </select>

          {/* Filtre retard */}
          <select
            value={filtreRetard}
            onChange={(e) => setFiltreRetard(e.target.value)}
            className="block w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="">Avec/Sans retard</option>
            <option value="avec">Avec retard</option>
            <option value="sans">Sans retard</option>
          </select>
        </div>
      </div>

      {pointagesPagination.length === 0 ? (
        <div className="text-center py-8">
          <p className="text-gray-700">Aucun pointage trouvé avec ces critères</p>
          <button
            onClick={resetFiltres}
            className="mt-2 text-blue-600 hover:text-blue-800 text-sm underline"
          >
            Réinitialiser les filtres
          </button>
        </div>
      ) : (
        <>
          {/* Tableau des pointages */}
          <div className="overflow-x-auto">
            <table className="min-w-full bg-white">
              <thead className="bg-gray-50">
                <tr>
                  {/* Employé */}
                  <th 
                    onClick={() => handleSort('name')}
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 select-none"
                  >
                    <div className="flex items-center space-x-1">
                      <span>Employé</span>
                      {sortField === 'name' && (
                        <svg className={`w-4 h-4 ${sortDirection === 'asc' ? 'transform rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      )}
                    </div>
                  </th>

                  {/* Date */}
                  <th 
                    onClick={() => handleSort('date')}
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 select-none"
                  >
                    <div className="flex items-center space-x-1">
                      <span>Date</span>
                      {sortField === 'date' && (
                        <svg className={`w-4 h-4 ${sortDirection === 'asc' ? 'transform rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      )}
                    </div>
                  </th>

                  {/* Horaires */}
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Horaires
                  </th>

                  {/* Temps travaillé */}
                  <th 
                    onClick={() => handleSort('heures')}
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 select-none"
                  >
                    <div className="flex items-center space-x-1">
                      <span>Temps travaillé</span>
                      {sortField === 'heures' && (
                        <svg className={`w-4 h-4 ${sortDirection === 'asc' ? 'transform rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      )}
                    </div>
                  </th>

                  {/* Lieu / Type */}
                  <th 
                    onClick={() => handleSort('lieu')}
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 select-none"
                  >
                    <div className="flex items-center space-x-1">
                      <span>Lieu / Type</span>
                      {sortField === 'lieu' && (
                        <svg className={`w-4 h-4 ${sortDirection === 'asc' ? 'transform rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      )}
                    </div>
                  </th>

                  {/* Statut */}
                  <th 
                    onClick={() => handleSort('retard')}
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 select-none"
                  >
                    <div className="flex items-center space-x-1">
                      <span>Statut</span>
                      {sortField === 'retard' && (
                        <svg className={`w-4 h-4 ${sortDirection === 'asc' ? 'transform rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      )}
                    </div>
                  </th>

                  {/* Actions */}
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {pointagesPagination.map((pointage) => {
                  const date = new Date(pointage.date)
                  const { heuresNormales, heuresSupplementaires } = calculerHeures(pointage)
                  
                  return (
                    <tr key={pointage.id} className="hover:bg-gray-50">
                      {/* Employé */}
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">{pointage.user.name}</div>
                        <div className="text-sm text-gray-500">({pointage.user.matricule})</div>
                      </td>

                      {/* Date */}
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {date.toLocaleDateString('fr-FR', { 
                          weekday: 'short', 
                          day: '2-digit', 
                          month: 'short' 
                        })}
                      </td>

                      {/* Horaires */}
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        <div>
                          {new Date(pointage.heureDebut).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })} - {' '}
                          {pointage.heureFin 
                            ? new Date(pointage.heureFin).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
                            : 'En cours'
                          }
                        </div>
                      </td>

                      {/* Temps travaillé */}
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        <div className="font-medium">
                          {formaterHeuresClient(heuresNormales + heuresSupplementaires)}
                        </div>
                        {heuresSupplementaires > 0 && (
                          <div className="text-orange-600 text-xs">
                            +{formaterHeuresClient(heuresSupplementaires)} sup
                          </div>
                        )}
                      </td>

                      {/* Lieu / Type */}
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        <div className="font-medium">
                          {pointage.lieuTravail === 'BUREAU' ? 'Bureau' : 'En mer'}
                        </div>
                        <div className="text-gray-500 text-xs">
                          {pointage.typeJournee === 'NORMALE' ? 'Normale' : pointage.typeJournee}
                        </div>
                      </td>

                      {/* Statut */}
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex flex-col space-y-1">
                          {pointage.retard && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
                              Retard
                            </span>
                          )}
                          {statut !== 'CLOTURE' && (
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                              pointage.statut === 'VALIDE' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                            }`}>
                              {pointage.statut === 'VALIDE' ? 'Validé' : 'Rejeté'}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <div className="flex items-center justify-end space-x-1">
                          {/* Voir détails - Icône œil */}
                          <button
                            onClick={() => openDetailsModal(pointage)}
                            title="Voir les détails complets du pointage"
                            className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-600 hover:bg-blue-200 hover:text-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                            </svg>
                          </button>
                          
                          {statut === 'CLOTURE' && (
                            <>
                              {/* Valider - Icône check-circle */}
                              <button
                                onClick={() => openValidationModal(pointage, 'VALIDER')}
                                disabled={actionLoading === pointage.id}
                                title="Valider ce pointage"
                                className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-green-600 text-white hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                              >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                              </button>
                              
                              {/* Rejeter - Icône x-circle */}
                              <button
                                onClick={() => openValidationModal(pointage, 'REJETER')}
                                disabled={actionLoading === pointage.id}
                                title="Rejeter ce pointage"
                                className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-red-600 text-white hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                              >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="bg-white px-6 py-3 flex items-center justify-between border-t border-gray-200">
              {/* Info pagination */}
              <div className="flex items-center text-sm text-gray-700">
                <span>
                  Affichage {startIndex + 1} à {Math.min(endIndex, pointagesFiltres.length)} sur {pointagesFiltres.length} éléments
                </span>
                <select
                  value={itemsPerPage}
                  onChange={(e) => {
                    setItemsPerPage(Number(e.target.value))
                    setCurrentPage(1)
                  }}
                  className="ml-4 border border-gray-300 rounded px-2 py-1 text-sm"
                >
                  <option value={10}>10 par page</option>
                  <option value={25}>25 par page</option>
                  <option value={50}>50 par page</option>
                  <option value={100}>100 par page</option>
                </select>
              </div>

              {/* Navigation pagination */}
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setCurrentPage(1)}
                  disabled={currentPage === 1}
                  className="px-3 py-1 text-sm border border-gray-300 rounded bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Première
                </button>
                <button
                  onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                  className="px-3 py-1 text-sm border border-gray-300 rounded bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Précédente
                </button>
                
                <span className="px-3 py-1 text-sm text-gray-700">
                  Page {currentPage} sur {totalPages}
                </span>
                
                <button
                  onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                  disabled={currentPage === totalPages}
                  className="px-3 py-1 text-sm border border-gray-300 rounded bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Suivante
                </button>
                <button
                  onClick={() => setCurrentPage(totalPages)}
                  disabled={currentPage === totalPages}
                  className="px-3 py-1 text-sm border border-gray-300 rounded bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Dernière
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Modal de validation/rejet */}
      {modalOpen && selectedPointage && (
        <div className="fixed inset-0 bg-gray-900/30 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              {actionType === 'VALIDER' ? 'Valider le pointage' : 'Rejeter le pointage'}
            </h3>
            
            <div className="mb-4">
              <p className="text-gray-700">
                <strong>{selectedPointage.user.name}</strong> - {' '}
                {new Date(selectedPointage.date).toLocaleDateString('fr-FR')}
              </p>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-900 mb-2">
                Commentaire {actionType === 'REJETER' ? '(obligatoire)' : ''}
              </label>
              <textarea
                value={commentaire}
                onChange={(e) => setCommentaire(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                rows={3}
                placeholder={actionType === 'VALIDER' ? 'Commentaire optionnel...' : 'Indiquez la raison du rejet...'}
              />
            </div>

            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200"
              >
                Annuler
              </button>
              <button
                onClick={handleSubmitValidation}
                disabled={!commentaire.trim() || actionLoading === selectedPointage.id}
                className={`px-4 py-2 text-white rounded-lg disabled:opacity-50 ${
                  actionType === 'VALIDER' 
                    ? 'bg-green-600 hover:bg-green-700' 
                    : 'bg-red-600 hover:bg-red-700'
                }`}
              >
                {actionLoading === selectedPointage.id ? 'En cours...' : actionType === 'VALIDER' ? 'Valider' : 'Rejeter'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de détails pointage */}
      <DetailsPointageModal
        pointage={pointageDetails}
        isOpen={detailsModalOpen}
        onClose={closeDetailsModal}
      />
    </>
  )
}