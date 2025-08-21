'use client'

import { useState, useEffect } from 'react'
import { STATUTS_CONGE, TYPES_CONGE } from '@/lib/validations/conge'

/**
 * Interface pour les données de congé
 */
interface CongeData {
  id: string
  typeConge: string
  dateDebut: string
  dateFin: string
  nbJours: number
  statut: string
  motif?: string
  createdAt: string
  updatedAt?: string
  commentaireManager?: string
  commentaireRH?: string
  valideParManager?: {
    name: string
  }
  valideParRH?: {
    name: string
  }
}

/**
 * Interface pour les filtres
 */
interface FiltresConges {
  dateDebut: string
  dateFin: string
  statut: 'TOUS' | string
  typeConge: 'TOUS' | string
  page: number
  limit: number
}

/**
 * Tableau complet des congés avec filtres, recherche et pagination
 * Interface avancée pour consulter toutes les demandes de congés de l'utilisateur
 */

interface TableauCongesCompletProps {
  userId: string
}

export default function TableauCongesComplet({ userId }: TableauCongesCompletProps) {
  const [conges, setConges] = useState<CongeData[]>([])
  const [loading, setLoading] = useState(true)
  const [totalPages, setTotalPages] = useState(1)
  const [totalConges, setTotalConges] = useState(0)
  
  // État des filtres
  const [filtres, setFiltres] = useState<FiltresConges>({
    dateDebut: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 1 an avant
    dateFin: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 1 an après
    statut: 'TOUS',
    typeConge: 'TOUS',
    page: 1,
    limit: 10
  })

  // Fonction pour charger les congés avec filtres
  const chargerConges = async () => {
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
      
      if (filtres.typeConge !== 'TOUS') {
        params.append('typeConge', filtres.typeConge)
      }

      const response = await fetch(`/api/conges/historique?${params}`)
      if (response.ok) {
        const data = await response.json()
        setConges(data.conges || [])
        setTotalPages(Math.ceil(data.total / filtres.limit))
        setTotalConges(data.total)
      }
    } catch (error) {
      console.error('Erreur lors du chargement des congés:', error)
    } finally {
      setLoading(false)
    }
  }

  // Charger les congés quand les filtres changent
  useEffect(() => {
    chargerConges()
  }, [filtres])

  // Fonctions pour mettre à jour les filtres
  const updateFiltre = (key: keyof FiltresConges, value: any) => {
    setFiltres(prev => ({
      ...prev,
      [key]: value,
      page: key !== 'page' ? 1 : value // Reset page sauf si on change la page
    }))
  }

  // Fonction pour formater le statut
  const getStatutBadge = (statut: string) => {
    const config = STATUTS_CONGE.find(s => s.value === statut)
    if (!config) return <span className="text-gray-600">{statut}</span>

    const colorClasses = {
      orange: 'bg-orange-100 text-orange-800',
      blue: 'bg-blue-100 text-blue-800',
      green: 'bg-green-100 text-green-800',
      red: 'bg-red-100 text-red-800',
      gray: 'bg-gray-100 text-gray-800'
    }

    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${colorClasses[config.color as keyof typeof colorClasses] || 'bg-gray-100 text-gray-800'}`}>
        {config.label}
      </span>
    )
  }

  // Fonction pour formater le type de congé
  const getTypeLabel = (type: string) => {
    const typeConfig = TYPES_CONGE.find(t => t.value === type)
    return typeConfig?.label || type
  }

  // Fonction pour annuler une demande
  const annulerDemande = async (congeId: string) => {
    const motifAnnulation = prompt('Motif d\'annulation (obligatoire):')
    if (!motifAnnulation || motifAnnulation.trim().length < 5) {
      alert('Le motif d\'annulation doit faire au moins 5 caractères')
      return
    }

    try {
      const response = await fetch('/api/conges/annuler', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          congeId,
          motifAnnulation: motifAnnulation.trim()
        })
      })

      if (response.ok) {
        chargerConges() // Recharger la liste
        alert('Demande annulée avec succès')
      } else {
        const errorData = await response.json()
        alert(`Erreur: ${errorData.error}`)
      }
    } catch (error) {
      console.error('Erreur annulation:', error)
      alert('Erreur de connexion')
    }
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
              {STATUTS_CONGE.map(statut => (
                <option key={statut.value} value={statut.value}>
                  {statut.label}
                </option>
              ))}
            </select>
          </div>
          
          {/* Type de congé */}
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-1">
              Type
            </label>
            <select
              value={filtres.typeConge}
              onChange={(e) => updateFiltre('typeConge', e.target.value)}
              className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 text-gray-900"
            >
              <option value="TOUS">Tous les types</option>
              {TYPES_CONGE.map(type => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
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
            {totalConges} demande{totalConges > 1 ? 's' : ''} trouvée{totalConges > 1 ? 's' : ''}
          </p>
          <button
            onClick={chargerConges}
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
                Type
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Période
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Durée
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Statut
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Demandé le
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Motif
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {loading ? (
              // Skeleton loading
              [...Array(filtres.limit)].map((_, i) => (
                <tr key={i}>
                  {[...Array(7)].map((_, j) => (
                    <td key={j} className="px-6 py-4">
                      <div className="animate-pulse h-4 bg-gray-200 rounded"></div>
                    </td>
                  ))}
                </tr>
              ))
            ) : conges.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                  Aucune demande de congé trouvée pour les critères sélectionnés
                </td>
              </tr>
            ) : (
              conges.map((conge) => {
                // Identifier si la demande a des commentaires récents (dernières 72h)
                const heures_depuis_maj = conge.updatedAt 
                  ? (new Date().getTime() - new Date(conge.updatedAt).getTime()) / (1000 * 60 * 60)
                  : 999
                const nouveaux_commentaires = heures_depuis_maj <= 72 && (conge.commentaireManager || conge.commentaireRH)

                return (
                  <tr key={conge.id} className={`hover:bg-gray-50 ${nouveaux_commentaires ? 'bg-blue-50' : ''}`}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {getTypeLabel(conge.typeConge)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      <div>
                        <div>{new Date(conge.dateDebut).toLocaleDateString('fr-FR')}</div>
                        <div className="text-xs text-gray-500">
                          au {new Date(conge.dateFin).toLocaleDateString('fr-FR')}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {conge.nbJours} jour{conge.nbJours > 1 ? 's' : ''}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center space-x-2">
                        {getStatutBadge(conge.statut)}
                        {nouveaux_commentaires && (
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                            Nouveau
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {new Date(conge.createdAt).toLocaleDateString('fr-FR')}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900 max-w-xs truncate">
                      {conge.motif || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      {conge.statut === 'EN_ATTENTE' && (
                        <button
                          onClick={() => annulerDemande(conge.id)}
                          className="text-red-600 hover:text-red-900"
                        >
                          Annuler
                        </button>
                      )}
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Section des commentaires détaillés */}
      {!loading && conges.some(c => c.commentaireManager || c.commentaireRH) && (
        <div className="border-t border-gray-200 bg-gray-50 p-6">
          <h4 className="text-lg font-medium text-gray-900 mb-4">Commentaires récents</h4>
          <div className="space-y-4">
            {conges
              .filter(c => c.commentaireManager || c.commentaireRH)
              .slice(0, 3)
              .map((conge) => (
                <div key={conge.id} className="bg-white rounded-lg p-4 border border-gray-200">
                  <div className="flex justify-between items-start mb-2">
                    <span className="text-sm font-medium text-gray-900">
                      {getTypeLabel(conge.typeConge)} - {new Date(conge.dateDebut).toLocaleDateString('fr-FR')}
                    </span>
                    {getStatutBadge(conge.statut)}
                  </div>
                  
                  {conge.commentaireManager && (
                    <div className="mb-2 p-2 bg-blue-50 rounded text-sm">
                      <span className="font-medium text-blue-800">Manager:</span>
                      <span className="text-blue-700 ml-1">{conge.commentaireManager}</span>
                    </div>
                  )}
                  
                  {conge.commentaireRH && (
                    <div className="p-2 bg-green-50 rounded text-sm">
                      <span className="font-medium text-green-800">RH:</span>
                      <span className="text-green-700 ml-1">{conge.commentaireRH}</span>
                    </div>
                  )}
                </div>
              ))}
          </div>
        </div>
      )}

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