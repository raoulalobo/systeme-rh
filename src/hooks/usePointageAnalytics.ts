'use client'

import { useState, useEffect, useCallback } from 'react'

// Types pour les données d'analytics
export interface EvolutionTemporelleData {
  semaine: string
  heuresNormales: number
  heuresSupplementaires: number
  totalHeures: number
}

export interface ComparaisonEmployeData {
  employeId: string
  nom: string
  matricule: string
  heuresNormales: number
  heuresSupplementaires: number
  totalHeures: number
  nbPointages: number
}

export interface RepartitionLieuxData {
  lieu: string
  nombre: number
  pourcentage: number
}

export interface AnalyseRetardsData {
  employeId: string
  nom: string
  matricule: string
  nbRetards: number
  totalPointages: number
  tauxRetard: number
}

export interface TendanceSupplementairesData {
  semaine: string
  heuresSupplementaires: number
  moyenneParEmploye: number
}

export interface AnalyticsData {
  evolutionTemporelle: EvolutionTemporelleData[]
  comparaisonEmployes: ComparaisonEmployeData[]
  repartitionLieux: RepartitionLieuxData[]
  analyseRetards: AnalyseRetardsData[]
  tendanceSupplementaires: TendanceSupplementairesData[]
}

export interface AnalyticsResponse {
  success: boolean
  data: AnalyticsData
  periode: {
    dateDebut: string
    dateFin: string
    nbJours: number
  }
  stats: {
    totalPointages: number
    employesConcernes: number
  }
  message?: string
}

interface UsePointageAnalyticsOptions {
  periode?: number // Nombre de jours à analyser (défaut: 30)
  employeId?: string // Filtrer par employé spécifique
  autoRefresh?: boolean // Actualisation automatique (défaut: false)
  refreshInterval?: number // Intervalle de refresh en ms (défaut: 300000 = 5min)
}

/**
 * Hook personnalisé pour gérer les données d'analytics des pointages
 * Fournit les données formatées pour tous les graphiques de la section analytics
 */
export function usePointageAnalytics(options: UsePointageAnalyticsOptions = {}) {
  const {
    periode = 30,
    employeId,
    autoRefresh = false,
    refreshInterval = 300000 // 5 minutes
  } = options

  // État de données
  const [data, setData] = useState<AnalyticsData>({
    evolutionTemporelle: [],
    comparaisonEmployes: [],
    repartitionLieux: [],
    analyseRetards: [],
    tendanceSupplementaires: []
  })

  // Liste complète des employés (pour le filtre)
  const [listeEmployesComplete, setListeEmployesComplete] = useState<ComparaisonEmployeData[]>([])

  // États de chargement et erreur
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null)

  // Informations sur la période et les stats
  const [periodeInfo, setPeriodeInfo] = useState<AnalyticsResponse['periode'] | null>(null)
  const [stats, setStats] = useState<AnalyticsResponse['stats'] | null>(null)

  /**
   * Fonction pour récupérer les données depuis l'API
   */
  const fetchAnalytics = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)

      // Construction de l'URL avec les paramètres
      const params = new URLSearchParams()
      params.append('periode', periode.toString())
      
      if (employeId) {
        params.append('employeId', employeId)
      }

      const response = await fetch(`/api/analytics/pointages/manager?${params}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || `Erreur HTTP ${response.status}`)
      }

      const result: AnalyticsResponse = await response.json()

      if (!result.success) {
        throw new Error(result.message || 'Erreur lors de la récupération des données')
      }

      // Mise à jour des données
      setData(result.data)
      setPeriodeInfo(result.periode)
      setStats(result.stats)
      setLastRefresh(new Date())

      // Si aucun employé spécifique n'est filtré, on stocke la liste complète
      if (!employeId && result.data.comparaisonEmployes.length > 0) {
        setListeEmployesComplete(result.data.comparaisonEmployes)
      }

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Erreur inconnue'
      setError(errorMessage)
      console.error('Erreur lors de la récupération des analytics:', err)
    } finally {
      setLoading(false)
    }
  }, [periode, employeId])

  /**
   * Fonction de rechargement manuel
   */
  const refresh = useCallback(() => {
    fetchAnalytics()
  }, [fetchAnalytics])

  /**
   * Fonction pour changer la période d'analyse
   */
  const changePeriode = useCallback((nouvellePeriode: number) => {
    // Cette fonction sera utilisée pour mettre à jour les options
    // Le composant parent devra gérer le changement d'état
    fetchAnalytics()
  }, [fetchAnalytics])

  // Effet pour le chargement initial
  useEffect(() => {
    fetchAnalytics()
  }, [fetchAnalytics])

  // Effet pour l'actualisation automatique
  useEffect(() => {
    if (!autoRefresh || refreshInterval <= 0) return

    const interval = setInterval(() => {
      fetchAnalytics()
    }, refreshInterval)

    return () => clearInterval(interval)
  }, [autoRefresh, refreshInterval, fetchAnalytics])

  // Calculs de métriques dérivées
  const metrics = {
    // Évolution temporelle
    totalHeuresEvolution: data.evolutionTemporelle.reduce(
      (sum, week) => sum + week.totalHeures, 0
    ),
    moyenneHebdomadaire: data.evolutionTemporelle.length > 0 
      ? data.evolutionTemporelle.reduce((sum, week) => sum + week.totalHeures, 0) / data.evolutionTemporelle.length
      : 0,

    // Comparaison employés
    employeLePlusActif: data.comparaisonEmployes.length > 0 
      ? data.comparaisonEmployes[0] 
      : null,
    moyenneHeuresParEmploye: data.comparaisonEmployes.length > 0
      ? data.comparaisonEmployes.reduce((sum, emp) => sum + emp.totalHeures, 0) / data.comparaisonEmployes.length
      : 0,

    // Lieux de travail
    lieuPrincipal: data.repartitionLieux.length > 0 
      ? data.repartitionLieux[0] 
      : null,
    diversiteLieux: data.repartitionLieux.length,

    // Retards
    tauxRetardMoyen: data.analyseRetards.length > 0
      ? data.analyseRetards.reduce((sum, emp) => sum + emp.tauxRetard, 0) / data.analyseRetards.length
      : 0,
    employesSansRetard: data.analyseRetards.filter(emp => emp.nbRetards === 0).length,

    // Heures supplémentaires
    totalHeuresSupplementaires: data.tendanceSupplementaires.reduce(
      (sum, week) => sum + week.heuresSupplementaires, 0
    ),
    tendanceHeuresSupp: (() => {
      if (data.tendanceSupplementaires.length < 2) return 'stable'
      const debut = data.tendanceSupplementaires.slice(0, Math.ceil(data.tendanceSupplementaires.length / 3))
      const fin = data.tendanceSupplementaires.slice(-Math.ceil(data.tendanceSupplementaires.length / 3))
      const moyenneDebut = debut.reduce((sum, w) => sum + w.heuresSupplementaires, 0) / debut.length
      const moyenneFin = fin.reduce((sum, w) => sum + w.heuresSupplementaires, 0) / fin.length
      const difference = moyenneFin - moyenneDebut
      const pourcentageChange = Math.abs(difference / moyenneDebut) * 100
      if (pourcentageChange < 10) return 'stable'
      return difference > 0 ? 'hausse' : 'baisse'
    })()
  }

  // Indicateurs d'état des données
  const hasData = data.comparaisonEmployes.length > 0 || 
                  data.evolutionTemporelle.length > 0 || 
                  data.repartitionLieux.length > 0

  const isEmpty = !hasData && !loading

  return {
    // Données principales
    data,
    
    // Liste complète des employés pour le filtre
    listeEmployesComplete,
    
    // États
    loading,
    error,
    lastRefresh,
    
    // Informations contextuelles
    periodeInfo,
    stats,
    
    // Métriques calculées
    metrics,
    
    // Indicateurs
    hasData,
    isEmpty,
    
    // Actions
    refresh,
    changePeriode,
    
    // Configuration actuelle
    options: {
      periode,
      employeId,
      autoRefresh,
      refreshInterval
    }
  }
}