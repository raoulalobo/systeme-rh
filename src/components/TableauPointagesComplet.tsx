'use client'

import { useState, useEffect } from 'react'
import { PointageClient } from '@/types/pointage-client'
import { formaterHeuresClient } from '@/lib/pointage-calculations-client'

/**
 * Tableau complet des pointages avec filtres, recherche et pagination
 * Interface avancée pour consulter tous les pointages de l'utilisateur
 */

interface TableauPointagesCompletProps {
  userId: string
}

interface FiltresPointages {
  dateDebut: string
  dateFin: string
  statut: 'TOUS' | 'EN_COURS' | 'CLOTURE' | 'VALIDE'
  lieuTravail: 'TOUS' | 'BUREAU' | 'MER'
  page: number
  limit: number
}

export default function TableauPointagesComplet({ userId }: TableauPointagesCompletProps) {
  const [pointages, setPointages] = useState<PointageClient[]>([])
  const [loading, setLoading] = useState(true)
  const [totalPages, setTotalPages] = useState(1)
  const [totalPointages, setTotalPointages] = useState(0)
  
  // État des filtres
  const [filtres, setFiltres] = useState<FiltresPointages>({
    dateDebut: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 30 jours avant
    dateFin: new Date().toISOString().split('T')[0], // Aujourd'hui
    statut: 'TOUS',
    lieuTravail: 'TOUS',
    page: 1,
    limit: 10
  })

  // Fonction pour charger les pointages avec filtres
  const chargerPointages = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        dateDebut: filtres.dateDebut,
        dateFin: filtres.dateFin,
        page: filtres.page.toString(),
        limit: filtres.limit.toString()
      })
      
      if (filtres.statut !== 'TOUS') {
        params.append('statut', filtres.statut)
      }
      
      if (filtres.lieuTravail !== 'TOUS') {
        params.append('lieuTravail', filtres.lieuTravail)
      }

      const response = await fetch(`/api/pointage/historique?${params}`)
      if (response.ok) {
        const data = await response.json()
        setPointages(data.pointages || [])
        setTotalPages(Math.ceil(data.total / filtres.limit))
        setTotalPointages(data.total)
      }
    } catch (error) {
      console.error('Erreur lors du chargement des pointages:', error)
    } finally {
      setLoading(false)
    }
  }

  // Charger les pointages quand les filtres changent
  useEffect(() => {
    chargerPointages()
  }, [filtres])

  // Fonctions pour mettre à jour les filtres
  const updateFiltre = (key: keyof FiltresPointages, value: any) => {
    setFiltres(prev => ({
      ...prev,
      [key]: value,
      page: key !== 'page' ? 1 : value // Reset page sauf si on change la page
    }))
  }

  // Fonction pour formater le statut
  const getStatutBadge = (statut: string) => {
    const styles = {
      'EN_COURS': 'bg-green-100 text-green-800',
      'CLOTURE': 'bg-blue-100 text-blue-800', 
      'VALIDE': 'bg-emerald-100 text-emerald-800'
    }
    
    const labels = {
      'EN_COURS': 'En cours',
      'CLOTURE': 'Clôturé',
      'VALIDE': 'Validé'
    }
    
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${styles[statut as keyof typeof styles] || 'bg-gray-100 text-gray-800'}`}>
        {labels[statut as keyof typeof labels] || statut}
      </span>
    )
  }

  return (
    <div className="bg-white shadow rounded-lg">
      {/* Filtres */}
      <div className="p-6 border-b border-gray-200">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {/* Date de début */}
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-1">
              Date de début
            </label>
            <input
              type="date"
              value={filtres.dateDebut}
              onChange={(e) => updateFiltre('dateDebut', e.target.value)}
              className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 text-gray-900"
            />
          </div>
          
          {/* Date de fin */}
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-1">
              Date de fin
            </label>
            <input
              type="date"
              value={filtres.dateFin}
              onChange={(e) => updateFiltre('dateFin', e.target.value)}
              className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 text-gray-900"
            />
          </div>
          
          {/* Statut */}
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-1">
              Statut
            </label>
            <select
              value={filtres.statut}
              onChange={(e) => updateFiltre('statut', e.target.value)}
              className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 text-gray-900"
            >
              <option value="TOUS">Tous les statuts</option>
              <option value="EN_COURS">En cours</option>
              <option value="CLOTURE">Clôturé</option>
              <option value="VALIDE">Validé</option>
            </select>
          </div>
          
          {/* Lieu de travail */}
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-1">
              Lieu
            </label>
            <select
              value={filtres.lieuTravail}
              onChange={(e) => updateFiltre('lieuTravail', e.target.value)}
              className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 text-gray-900"
            >
              <option value="TOUS">Tous les lieux</option>
              <option value="BUREAU">Bureau</option>
              <option value="MER">En mer</option>
            </select>
          </div>
          
          {/* Éléments par page */}
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-1">
              Par page
            </label>
            <select
              value={filtres.limit}
              onChange={(e) => updateFiltre('limit', parseInt(e.target.value))}
              className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 text-gray-900"
            >
              <option value="10">10</option>
              <option value="25">25</option>
              <option value="50">50</option>
              <option value="100">100</option>
            </select>
          </div>
        </div>
        
        {/* Résumé des résultats */}
        <div className="mt-4 flex items-center justify-between">
          <p className="text-sm text-gray-700">
            {totalPointages} pointage{totalPointages > 1 ? 's' : ''} trouvé{totalPointages > 1 ? 's' : ''}
          </p>
          <button
            onClick={chargerPointages}
            disabled={loading}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? 'Chargement...' : 'Actualiser'}
          </button>
        </div>
      </div>

      {/* Tableau */}
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Date
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Arrivée
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Départ
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Durée
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Lieu
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Statut
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Heures normales
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Heures sup.
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {loading ? (
              // Skeleton loading
              [...Array(filtres.limit)].map((_, i) => (
                <tr key={i}>
                  {[...Array(8)].map((_, j) => (
                    <td key={j} className="px-6 py-4">
                      <div className="animate-pulse h-4 bg-gray-200 rounded"></div>
                    </td>
                  ))}
                </tr>
              ))
            ) : pointages.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-6 py-12 text-center text-gray-500">
                  Aucun pointage trouvé pour les critères sélectionnés
                </td>
              </tr>
            ) : (
              pointages.map((pointage) => (
                <tr key={pointage.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {new Date(pointage.date).toLocaleDateString('fr-FR')}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {pointage.heureDebut ? new Date(pointage.heureDebut).toLocaleTimeString('fr-FR', {
                      hour: '2-digit',
                      minute: '2-digit'
                    }) : '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {pointage.heureFin ? new Date(pointage.heureFin).toLocaleTimeString('fr-FR', {
                      hour: '2-digit',
                      minute: '2-digit'
                    }) : pointage.statut === 'EN_COURS' ? 'En cours...' : '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {pointage.heuresNormales && pointage.heuresSupplementaires ? 
                      formaterHeuresClient((pointage.heuresNormales + pointage.heuresSupplementaires)) : 
                      pointage.statut === 'EN_COURS' ? 'En cours...' : '-'
                    }
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {pointage.lieuTravail === 'BUREAU' ? 'Bureau' : 'En mer'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {getStatutBadge(pointage.statut)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {pointage.heuresNormales ? formaterHeuresClient(pointage.heuresNormales) : '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {pointage.heuresSupplementaires && pointage.heuresSupplementaires > 0 ? 
                      <span className="text-orange-600 font-medium">
                        {formaterHeuresClient(pointage.heuresSupplementaires)}
                      </span> : 
                      '-'
                    }
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="bg-white px-4 py-3 border-t border-gray-200 sm:px-6">
          <div className="flex items-center justify-between">
            <div className="flex-1 flex justify-between sm:hidden">
              <button
                onClick={() => updateFiltre('page', Math.max(1, filtres.page - 1))}
                disabled={filtres.page === 1}
                className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
              >
                Précédent
              </button>
              <button
                onClick={() => updateFiltre('page', Math.min(totalPages, filtres.page + 1))}
                disabled={filtres.page === totalPages}
                className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
              >
                Suivant
              </button>
            </div>
            <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
              <div>
                <p className="text-sm text-gray-700">
                  Page <span className="font-medium">{filtres.page}</span> sur <span className="font-medium">{totalPages}</span>
                </p>
              </div>
              <div>
                <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px">
                  <button
                    onClick={() => updateFiltre('page', Math.max(1, filtres.page - 1))}
                    disabled={filtres.page === 1}
                    className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50"
                  >
                    ←
                  </button>
                  
                  {/* Pages */}
                  {[...Array(Math.min(5, totalPages))].map((_, i) => {
                    const page = Math.max(1, Math.min(totalPages - 4, filtres.page - 2)) + i
                    if (page > totalPages) return null
                    
                    return (
                      <button
                        key={page}
                        onClick={() => updateFiltre('page', page)}
                        className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
                          page === filtres.page
                            ? 'z-10 bg-blue-50 border-blue-500 text-blue-600'
                            : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
                        }`}
                      >
                        {page}
                      </button>
                    )
                  })}
                  
                  <button
                    onClick={() => updateFiltre('page', Math.min(totalPages, filtres.page + 1))}
                    disabled={filtres.page === totalPages}
                    className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50"
                  >
                    →
                  </button>
                </nav>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}