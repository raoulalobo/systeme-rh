'use client'

import { useState, useEffect } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar } from 'recharts'

/**
 * Composant Analyse des Retards - Affichage des analyses de ponctualité
 * Utilise les données réelles de l'API /api/analytics/bi/retards
 */

interface AnalyseRetardsProps {
  periode: number
  equipe?: string
}

interface DonneesRetards {
  global: {
    totalPointages: number
    totalRetards: number
    tauxRetardGlobal: number
  }
  distributionRetards: Array<{
    tranche: string
    retards: number
    pourcentage: number
  }>
  classementPonctualite: {
    topPonctuels: Array<{
      employe: string
      matricule: string
      equipe: string
      tauxPonctualite: number
      totalPointages: number
    }>
    topRetards: Array<{
      employe: string
      matricule: string
      equipe: string
      tauxRetard: number
      retards: number
      totalPointages: number
    }>
  }
  evolutionRetards: Array<{
    semaine: string
    debut: string
    fin: string
    retards: number
    totalPointages: number
    tauxRetard: number
  }>
  tauxRetardEquipes: Array<{
    equipe: string
    tauxRetard: number
    retards: number
    totalPointages: number
  }>
  patternsRetards: Array<{
    jour: string
    retards: number
    total: number
    tauxRetard: number
  }>
}

export default function AnalyseRetards({ periode, equipe }: AnalyseRetardsProps) {
  const [donnees, setDonnees] = useState<DonneesRetards | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<'distribution' | 'classement' | 'evolution' | 'equipes'>('distribution')

  useEffect(() => {
    fetchDonneesRetards()
  }, [periode, equipe])

  const fetchDonneesRetards = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams({
        periode: periode.toString()
      })
      
      if (equipe) {
        params.append('equipe', equipe)
      }

      const response = await fetch(`/api/analytics/bi/retards?${params}`)
      
      if (!response.ok) {
        throw new Error('Erreur lors du chargement des données de retards')
      }
      
      const data = await response.json()
      setDonnees(data)
      setError(null)
    } catch (error) {
      console.error('Erreur:', error)
      setError('Impossible de charger les données de retards')
      setDonnees(null)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="h-64 bg-gray-200 rounded"></div>
            <div className="h-64 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    )
  }

  if (error || !donnees) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <div className="flex">
          <div className="flex-shrink-0">
            <svg className="w-5 h-5 text-red-600" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="ml-3">
            <h3 className="text-sm font-medium text-red-800">Erreur de chargement</h3>
            <p className="text-sm text-red-700 mt-1">{error}</p>
            <button
              onClick={fetchDonneesRetards}
              className="text-sm text-red-800 hover:text-red-900 font-medium mt-2"
            >
              Réessayer
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6 print:space-y-4">
      {/* Métriques globales */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 print:hidden">
        <div className="bg-red-50 p-4 rounded-lg">
          <h3 className="text-sm font-medium text-gray-800">Taux de retard global</h3>
          <p className="text-2xl font-bold text-red-600">{donnees.global.tauxRetardGlobal}%</p>
          <p className="text-xs text-gray-700">{donnees.global.totalRetards}/{donnees.global.totalPointages}</p>
        </div>
        <div className="bg-orange-50 p-4 rounded-lg">
          <h3 className="text-sm font-medium text-gray-800">Total retards</h3>
          <p className="text-2xl font-bold text-orange-600">{donnees.global.totalRetards}</p>
        </div>
        <div className="bg-green-50 p-4 rounded-lg">
          <h3 className="text-sm font-medium text-gray-800">Taux ponctualité</h3>
          <p className="text-2xl font-bold text-green-600">
            {Math.round((100 - donnees.global.tauxRetardGlobal) * 100) / 100}%
          </p>
        </div>
      </div>

      {/* Navigation par onglets */}
      <div className="bg-white shadow rounded-lg print:hidden">
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex">
            {[
              { key: 'distribution', label: 'Distribution', icon: '📊' },
              { key: 'classement', label: 'Classement', icon: '🏆' },
              { key: 'evolution', label: 'Évolution', icon: '📈' },
              { key: 'equipes', label: 'Par équipe', icon: '👥' }
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key as any)}
                className={`px-6 py-3 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                  activeTab === tab.key
                    ? 'border-b-2 border-blue-500 text-blue-600 bg-gray-50'
                    : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center space-x-2">
                  <span>{tab.icon}</span>
                  <span>{tab.label}</span>
                </div>
              </button>
            ))}
          </nav>
        </div>

        <div className="p-6 print:p-0">
          {/* Onglet Distribution */}
          {activeTab === 'distribution' && (
            <div className="space-y-6 print:space-y-4">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 print:grid-cols-1 print:gap-4">
                {/* Distribution par tranche horaire */}
                <div className="print:mb-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 print:text-base print:mb-2">Distribution des retards par tranche</h3>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={donnees.distributionRetards}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis 
                        dataKey="tranche"
                        angle={-45}
                        textAnchor="end"
                        height={80}
                        fontSize={12}
                      />
                      <YAxis />
                      <Tooltip 
                        formatter={(value: any) => [value, 'Retards']}
                        contentStyle={{
                          backgroundColor: 'white',
                          border: '1px solid #e5e7eb',
                          borderRadius: '8px'
                        }}
                      />
                      <Bar dataKey="retards" fill="#EF4444" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                {/* Patterns par jour de la semaine */}
                <div className="print:mb-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 print:text-base print:mb-2">Retards par jour de la semaine</h3>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={donnees.patternsRetards}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="jour" />
                      <YAxis />
                      <Tooltip 
                        formatter={(value: any, name: string) => {
                          if (name === 'tauxRetard') return [`${value}%`, 'Taux de retard']
                          return [value, 'Retards']
                        }}
                        contentStyle={{
                          backgroundColor: 'white',
                          border: '1px solid #e5e7eb',
                          borderRadius: '8px'
                        }}
                      />
                      <Bar dataKey="retards" fill="#F59E0B" />
                      <Bar dataKey="tauxRetard" fill="#DC2626" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {/* Onglet Classement */}
          {activeTab === 'classement' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Top ponctuels */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">🏆 Top employés ponctuels</h3>
                <div className="space-y-2">
                  {donnees.classementPonctualite.topPonctuels.slice(0, 10).map((employe, index) => (
                    <div key={employe.matricule} className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                      <div className="flex items-center space-x-3">
                        <span className="text-lg font-bold text-green-600">#{index + 1}</span>
                        <div>
                          <p className="font-medium text-gray-900">{employe.employe}</p>
                          <p className="text-sm text-gray-700">{employe.equipe}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-bold text-green-600">{employe.tauxPonctualite}%</p>
                        <p className="text-xs text-gray-700">{employe.totalPointages} pointages</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Top retards */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">⚠️ Employés avec le plus de retards</h3>
                <div className="space-y-2">
                  {donnees.classementPonctualite.topRetards.slice(0, 10).map((employe, index) => (
                    <div key={employe.matricule} className="flex items-center justify-between p-3 bg-red-50 rounded-lg">
                      <div className="flex items-center space-x-3">
                        <span className="text-lg font-bold text-red-600">#{index + 1}</span>
                        <div>
                          <p className="font-medium text-gray-900">{employe.employe}</p>
                          <p className="text-sm text-gray-700">{employe.equipe}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-bold text-red-600">{employe.tauxRetard}%</p>
                        <p className="text-xs text-gray-700">{employe.retards}/{employe.totalPointages}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Onglet Évolution */}
          {activeTab === 'evolution' && (
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Évolution du taux de retard</h3>
              <ResponsiveContainer width="100%" height={400}>
                <LineChart data={donnees.evolutionRetards}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="semaine" />
                  <YAxis 
                    label={{ value: 'Taux (%)', angle: -90, position: 'insideLeft' }}
                  />
                  <Tooltip 
                    formatter={(value: any, name: string) => {
                      if (name === 'tauxRetard') return [`${value}%`, 'Taux de retard']
                      return [value, name === 'retards' ? 'Retards' : 'Total pointages']
                    }}
                    labelFormatter={(label: string) => `Semaine: ${label}`}
                    contentStyle={{
                      backgroundColor: 'white',
                      border: '1px solid #e5e7eb',
                      borderRadius: '8px'
                    }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="tauxRetard" 
                    stroke="#DC2626" 
                    strokeWidth={3}
                    dot={{ fill: '#DC2626', strokeWidth: 2, r: 5 }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="retards" 
                    stroke="#F59E0B" 
                    strokeWidth={2}
                    dot={{ fill: '#F59E0B', strokeWidth: 2, r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Onglet Par équipes */}
          {activeTab === 'equipes' && (
            <div className="space-y-6">
              {/* Graphique radar des équipes */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Comparaison taux de retard par équipe</h3>
                <ResponsiveContainer width="100%" height={400}>
                  <RadarChart data={donnees.tauxRetardEquipes.slice(0, 8)}>
                    <PolarGrid />
                    <PolarAngleAxis dataKey="equipe" fontSize={12} />
                    <PolarRadiusAxis 
                      angle={90} 
                      domain={[0, Math.max(...donnees.tauxRetardEquipes.map(e => e.tauxRetard))]}
                      tick={false}
                    />
                    <Radar
                      name="Taux de retard (%)"
                      dataKey="tauxRetard"
                      stroke="#DC2626"
                      fill="#DC2626"
                      fillOpacity={0.3}
                      strokeWidth={2}
                    />
                    <Tooltip 
                      formatter={(value: any) => [`${value}%`, 'Taux de retard']}
                      contentStyle={{
                        backgroundColor: 'white',
                        border: '1px solid #e5e7eb',
                        borderRadius: '8px'
                      }}
                    />
                  </RadarChart>
                </ResponsiveContainer>
              </div>

              {/* Tableau détaillé des équipes */}
              <div className="bg-white shadow rounded-lg overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-200">
                  <h3 className="text-lg font-semibold text-gray-900">Détail par équipe</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-800 uppercase tracking-wider">
                          Équipe
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-800 uppercase tracking-wider">
                          Retards
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-800 uppercase tracking-wider">
                          Total pointages
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-800 uppercase tracking-wider">
                          Taux de retard
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {donnees.tauxRetardEquipes.map((equipe) => (
                        <tr key={equipe.equipe} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                            {equipe.equipe}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-800">
                            {equipe.retards}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-800">
                            {equipe.totalPointages}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm">
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              equipe.tauxRetard <= 5 
                                ? 'bg-green-100 text-green-800' 
                                : equipe.tauxRetard <= 15 
                                ? 'bg-yellow-100 text-yellow-800'
                                : 'bg-red-100 text-red-800'
                            }`}>
                              {equipe.tauxRetard}%
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}