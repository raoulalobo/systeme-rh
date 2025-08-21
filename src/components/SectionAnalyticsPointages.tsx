'use client'

import { useState } from 'react'
import { usePointageAnalytics } from '@/hooks/usePointageAnalytics'
import GraphiqueEvolutionTemporelle from './GraphiqueEvolutionTemporelle'
import GraphiqueComparaisonEmployes from './GraphiqueComparaisonEmployes'
import GraphiqueRepartitionLieux from './GraphiqueRepartitionLieux'
import GraphiqueAnalyseRetards from './GraphiqueAnalyseRetards'
import GraphiqueTendanceSupplementaires from './GraphiqueTendanceSupplementaires'

interface Props {
  userRole: string
}

/**
 * Section principale des analytics de pointages pour les managers
 * Contient tous les graphiques et contrôles de filtrage
 */
export default function SectionAnalyticsPointages({ userRole }: Props) {
  // État pour les filtres
  const [periode, setPeriode] = useState(30)
  const [employeSelectionne, setEmployeSelectionne] = useState<string>('')
  const [autoRefresh, setAutoRefresh] = useState(false)

  // Hook pour récupérer les données analytics
  const {
    data,
    listeEmployesComplete,
    loading,
    error,
    lastRefresh,
    periodeInfo,
    stats,
    metrics,
    hasData,
    isEmpty,
    refresh
  } = usePointageAnalytics({
    periode,
    employeId: employeSelectionne || undefined,
    autoRefresh,
    refreshInterval: 300000 // 5 minutes
  })

  // Options de période
  const optionsPeriode = [
    { value: 7, label: '7 jours' },
    { value: 14, label: '14 jours' },
    { value: 30, label: '30 jours' },
    { value: 60, label: '2 mois' },
    { value: 90, label: '3 mois' }
  ]

  // Gestion du changement de période
  const handleChangePeriode = (nouvellePeriode: number) => {
    setPeriode(nouvellePeriode)
  }

  // Liste des employés pour le filtre (utilise la liste complète stockée)
  const employesDisponibles = listeEmployesComplete.length > 0 
    ? listeEmployesComplete.map(emp => ({
        id: emp.employeId,
        nom: emp.nom,
        matricule: emp.matricule
      }))
    : data.comparaisonEmployes.map(emp => ({
        id: emp.employeId,
        nom: emp.nom,
        matricule: emp.matricule
      }))

  if (error) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="text-center">
          <div className="text-red-600 text-lg font-semibold mb-2">
            ❌ Erreur de chargement
          </div>
          <p className="text-gray-700 mb-4">{error}</p>
          <button
            onClick={refresh}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md transition-colors"
          >
            Réessayer
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* En-tête avec contrôles */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0">
          <div>
            <h2 className="text-xl font-bold text-gray-900">
              📊 Analytics des Pointages
            </h2>
            <p className="text-sm text-gray-700">
              Analyse détaillée des données de pointage de l'équipe
            </p>
          </div>

          {/* Contrôles */}
          <div className="flex flex-col sm:flex-row space-y-3 sm:space-y-0 sm:space-x-4">
            {/* Sélecteur de période */}
            <div>
              <label className="block text-xs font-medium text-gray-800 mb-1">
                Période d'analyse
              </label>
              <select
                value={periode}
                onChange={(e) => handleChangePeriode(Number(e.target.value))}
                className="border border-gray-300 rounded-md px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {optionsPeriode.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Filtre par employé (seulement si plusieurs employés) */}
            {employesDisponibles.length > 1 && (
              <div>
                <label className="block text-xs font-medium text-gray-800 mb-1">
                  Employé spécifique
                </label>
                <select
                  value={employeSelectionne}
                  onChange={(e) => setEmployeSelectionne(e.target.value)}
                  className="border border-gray-300 rounded-md px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 min-w-[150px]"
                >
                  <option value="">Toute l'équipe</option>
                  {employesDisponibles.map(emp => (
                    <option key={emp.id} value={emp.id}>
                      {emp.nom}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Bouton de rafraîchissement */}
            <div className="flex items-end">
              <button
                onClick={refresh}
                disabled={loading}
                className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white px-4 py-2 rounded-md text-sm transition-colors flex items-center space-x-2"
              >
                <svg 
                  className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} 
                  fill="none" 
                  stroke="currentColor" 
                  viewBox="0 0 24 24"
                >
                  <path 
                    strokeLinecap="round" 
                    strokeLinejoin="round" 
                    strokeWidth={2} 
                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" 
                  />
                </svg>
                <span>{loading ? 'Chargement...' : 'Actualiser'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Informations sur la période et statistiques rapides */}
        {periodeInfo && stats && (
          <div className="mt-4 pt-4 border-t border-gray-200">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center">
                <div className="text-lg font-semibold text-blue-600">
                  {stats.totalPointages}
                </div>
                <div className="text-xs text-gray-700">Pointages analysés</div>
              </div>
              <div className="text-center">
                <div className="text-lg font-semibold text-green-600">
                  {stats.employesConcernes}
                </div>
                <div className="text-xs text-gray-700">Employés concernés</div>
              </div>
              <div className="text-center">
                <div className="text-lg font-semibold text-purple-600">
                  {periodeInfo.nbJours}j
                </div>
                <div className="text-xs text-gray-700">Période analysée</div>
              </div>
              <div className="text-center">
                <div className="text-lg font-semibold text-gray-800">
                  {metrics.moyenneHebdomadaire.toFixed(1)}h
                </div>
                <div className="text-xs text-gray-700">Moyenne hebdo</div>
              </div>
            </div>
          </div>
        )}

        {/* Dernière mise à jour */}
        {lastRefresh && (
          <div className="mt-2 text-xs text-gray-600 text-center">
            Dernière mise à jour: {lastRefresh.toLocaleString('fr-FR')}
          </div>
        )}
      </div>

      {/* Affichage des graphiques */}
      {isEmpty && !loading && (
        <div className="bg-white rounded-lg shadow p-8">
          <div className="text-center">
            <div className="text-gray-400 text-6xl mb-4">📊</div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Aucune donnée disponible
            </h3>
            <p className="text-gray-700">
              {employeSelectionne 
                ? 'Aucun pointage trouvé pour cet employé sur la période sélectionnée.'
                : 'Aucun pointage trouvé pour cette période.'}
            </p>
            <p className="text-sm text-gray-600 mt-2">
              Essayez de modifier la période ou de sélectionner un autre employé.
            </p>
          </div>
        </div>
      )}

      {/* Grille des graphiques */}
      {(hasData || loading) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Graphique 1: Évolution temporelle */}
          <div className="lg:col-span-2">
            <GraphiqueEvolutionTemporelle 
              data={data.evolutionTemporelle}
              loading={loading}
            />
          </div>

          {/* Graphique 2: Comparaison employés */}
          <div className="lg:col-span-2">
            <GraphiqueComparaisonEmployes 
              data={data.comparaisonEmployes}
              loading={loading}
            />
          </div>

          {/* Graphique 3: Répartition lieux */}
          <GraphiqueRepartitionLieux 
            data={data.repartitionLieux}
            loading={loading}
          />

          {/* Graphique 4: Analyse retards */}
          <GraphiqueAnalyseRetards 
            data={data.analyseRetards}
            loading={loading}
          />

          {/* Graphique 5: Tendance heures supplémentaires */}
          <div className="lg:col-span-2">
            <GraphiqueTendanceSupplementaires 
              data={data.tendanceSupplementaires}
              loading={loading}
            />
          </div>
        </div>
      )}

      {/* Résumé analytique */}
      {hasData && metrics && (
        <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            📈 Résumé Analytique
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Performance globale */}
            <div className="bg-white rounded-lg p-4 border border-gray-200">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">
                  {metrics.totalHeuresEvolution.toFixed(0)}h
                </div>
                <div className="text-sm text-gray-700">Heures totales période</div>
                <div className="text-xs text-gray-500 mt-1">
                  Moy: {metrics.moyenneHeuresParEmploye.toFixed(1)}h/employé
                </div>
              </div>
            </div>

            {/* Ponctualité */}
            <div className="bg-white rounded-lg p-4 border border-gray-200">
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">
                  {metrics.employesSansRetard}
                </div>
                <div className="text-sm text-gray-700">Sans retard</div>
                <div className="text-xs text-gray-500 mt-1">
                  Taux moy: {metrics.tauxRetardMoyen.toFixed(1)}%
                </div>
              </div>
            </div>

            {/* Heures supplémentaires */}
            <div className="bg-white rounded-lg p-4 border border-gray-200">
              <div className="text-center">
                <div className="text-2xl font-bold text-orange-600">
                  {metrics.totalHeuresSupplementaires.toFixed(0)}h
                </div>
                <div className="text-sm text-gray-700">Heures supplémentaires</div>
                <div className="text-xs text-gray-500 mt-1">
                  Tendance: {
                    metrics.tendanceHeuresSupp === 'hausse' ? '📈 Hausse' :
                    metrics.tendanceHeuresSupp === 'baisse' ? '📉 Baisse' : '📊 Stable'
                  }
                </div>
              </div>
            </div>

            {/* Diversité des lieux */}
            <div className="bg-white rounded-lg p-4 border border-gray-200">
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600">
                  {metrics.diversiteLieux}
                </div>
                <div className="text-sm text-gray-700">Lieux de travail</div>
                <div className="text-xs text-gray-500 mt-1">
                  Principal: {metrics.lieuPrincipal?.lieu.substring(0, 10) || 'N/A'}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}