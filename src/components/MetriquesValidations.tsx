'use client'

import { useState, useEffect } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts'

/**
 * Composant Métriques Validations - Affichage des analyses de performance des processus
 * Utilise les données réelles de l'API /api/analytics/bi/validations
 */

interface MetriquesValidationsProps {
  periode: number
  equipe?: string
}

interface DonneesValidations {
  statsGlobales: {
    pointages: {
      totalValidations: number
      delaiMoyen: number
      tauxApprobation: number
    }
    conges: {
      totalValidations: number
      delaiMoyenManager: number
      delaiMoyenRH: number
      tauxApprobation: number
    }
    periode: {
      debut: string
      fin: string
    }
  }
  validationsPointages: {
    repartitionStatuts: Array<{
      statut: string
      nombre: number
      pourcentage: number
    }>
    distributionDelais: Array<{
      tranche: string
      nombre: number
      pourcentage: number
    }>
  }
  validationsConges: {
    repartitionStatuts: Array<{
      statut: string
      nombre: number
      pourcentage: number
    }>
    distributionDelaisManager: Array<{
      tranche: string
      nombre: number
      pourcentage: number
    }>
    distributionDelaisRH: Array<{
      tranche: string
      nombre: number
      pourcentage: number
    }>
  }
  performanceManagers: Array<{
    manager: string
    validationsPointages: number
    validationsConges: number
    totalValidations: number
    tauxApprobation: number
    delaiMoyen: number
  }>
  evolutionVolumes: Array<{
    semaine: string
    debut: string
    fin: string
    validationsPointages: number
    validationsConges: number
    totalValidations: number
  }>
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D']

export default function MetriquesValidations({ periode, equipe }: MetriquesValidationsProps) {
  const [donnees, setDonnees] = useState<DonneesValidations | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<'overview' | 'delais' | 'managers' | 'evolution'>('overview')

  useEffect(() => {
    fetchDonneesValidations()
  }, [periode, equipe])

  const fetchDonneesValidations = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams({
        periode: periode.toString()
      })
      
      if (equipe) {
        params.append('equipe', equipe)
      }

      const response = await fetch(`/api/analytics/bi/validations?${params}`)
      
      if (!response.ok) {
        throw new Error('Erreur lors du chargement des données de validations')
      }
      
      const data = await response.json()
      setDonnees(data)
      setError(null)
    } catch (error) {
      console.error('Erreur:', error)
      setError('Impossible de charger les données de validations')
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
              onClick={fetchDonneesValidations}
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
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 print:hidden">
        <div className="bg-blue-50 p-4 rounded-lg">
          <h3 className="text-sm font-medium text-gray-800">Pointages validés</h3>
          <p className="text-2xl font-bold text-blue-600">{donnees.statsGlobales.pointages.totalValidations}</p>
          <p className="text-xs text-gray-700">{donnees.statsGlobales.pointages.tauxApprobation}% approuvés</p>
        </div>
        <div className="bg-green-50 p-4 rounded-lg">
          <h3 className="text-sm font-medium text-gray-800">Congés validés</h3>
          <p className="text-2xl font-bold text-green-600">{donnees.statsGlobales.conges.totalValidations}</p>
          <p className="text-xs text-gray-700">{donnees.statsGlobales.conges.tauxApprobation}% approuvés</p>
        </div>
        <div className="bg-orange-50 p-4 rounded-lg">
          <h3 className="text-sm font-medium text-gray-800">Délai pointages</h3>
          <p className="text-2xl font-bold text-orange-600">{donnees.statsGlobales.pointages.delaiMoyen}j</p>
          <p className="text-xs text-gray-700">délai moyen</p>
        </div>
        <div className="bg-purple-50 p-4 rounded-lg">
          <h3 className="text-sm font-medium text-gray-800">Délai congés</h3>
          <p className="text-2xl font-bold text-purple-600">{donnees.statsGlobales.conges.delaiMoyenManager}j</p>
          <p className="text-xs text-gray-700">manager moyen</p>
        </div>
      </div>

      {/* Navigation par onglets */}
      <div className="bg-white shadow rounded-lg print:shadow-none">
        <div className="border-b border-gray-200 print:hidden">
          <nav className="-mb-px flex">
            {[
              { key: 'overview', label: 'Vue d\'ensemble', icon: '📊' },
              { key: 'delais', label: 'Délais', icon: '⏱️' },
              { key: 'managers', label: 'Managers', icon: '👥' },
              { key: 'evolution', label: 'Évolution', icon: '📈' }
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
          {/* Onglet Vue d'ensemble */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Répartition statuts pointages */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Statuts des pointages</h3>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={donnees.validationsPointages.repartitionStatuts}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ statut, pourcentage }) => `${statut} (${pourcentage}%)`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="nombre"
                      >
                        {donnees.validationsPointages.repartitionStatuts.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={
                            entry.statut === 'VALIDE' ? '#10B981' :
                            entry.statut === 'REJETE' ? '#EF4444' :
                            '#F59E0B'
                          } />
                        ))}
                      </Pie>
                      <Tooltip 
                        formatter={(value: any) => [value, 'Nombre']}
                        contentStyle={{
                          backgroundColor: 'white',
                          border: '1px solid #e5e7eb',
                          borderRadius: '8px'
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                {/* Répartition statuts congés */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Statuts des congés</h3>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={donnees.validationsConges.repartitionStatuts}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ statut, pourcentage }) => `${statut} (${pourcentage}%)`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="nombre"
                      >
                        {donnees.validationsConges.repartitionStatuts.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={
                            entry.statut === 'VALIDE' ? '#10B981' :
                            entry.statut === 'REJETE' ? '#EF4444' :
                            '#F59E0B'
                          } />
                        ))}
                      </Pie>
                      <Tooltip 
                        formatter={(value: any) => [value, 'Nombre']}
                        contentStyle={{
                          backgroundColor: 'white',
                          border: '1px solid #e5e7eb',
                          borderRadius: '8px'
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Comparaison des processus */}
              <div className="bg-gray-50 p-6 rounded-lg">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Comparaison des processus</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-white p-4 rounded-lg">
                    <h4 className="font-medium text-gray-900 mb-2">Pointages</h4>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-700">Volume</span>
                        <span className="font-medium">{donnees.statsGlobales.pointages.totalValidations}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-700">Délai moyen</span>
                        <span className="font-medium">{donnees.statsGlobales.pointages.delaiMoyen}j</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-700">Taux approbation</span>
                        <span className="font-medium text-green-600">{donnees.statsGlobales.pointages.tauxApprobation}%</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="bg-white p-4 rounded-lg">
                    <h4 className="font-medium text-gray-900 mb-2">Congés</h4>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-700">Volume</span>
                        <span className="font-medium">{donnees.statsGlobales.conges.totalValidations}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-700">Délai Manager</span>
                        <span className="font-medium">{donnees.statsGlobales.conges.delaiMoyenManager}j</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-700">Délai RH</span>
                        <span className="font-medium">{donnees.statsGlobales.conges.delaiMoyenRH}j</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-700">Taux approbation</span>
                        <span className="font-medium text-green-600">{donnees.statsGlobales.conges.tauxApprobation}%</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Onglet Délais */}
          {activeTab === 'delais' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Distribution délais pointages */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Délais validation pointages</h3>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={donnees.validationsPointages.distributionDelais}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="tranche" fontSize={12} />
                      <YAxis />
                      <Tooltip 
                        formatter={(value: any) => [value, 'Nombre']}
                        contentStyle={{
                          backgroundColor: 'white',
                          border: '1px solid #e5e7eb',
                          borderRadius: '8px'
                        }}
                      />
                      <Bar dataKey="nombre" fill="#3B82F6" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                {/* Distribution délais congés manager */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Délais validation congés (Manager)</h3>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={donnees.validationsConges.distributionDelaisManager}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="tranche" fontSize={12} />
                      <YAxis />
                      <Tooltip 
                        formatter={(value: any) => [value, 'Nombre']}
                        contentStyle={{
                          backgroundColor: 'white',
                          border: '1px solid #e5e7eb',
                          borderRadius: '8px'
                        }}
                      />
                      <Bar dataKey="nombre" fill="#10B981" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Distribution délais congés RH */}
              <div className="w-full lg:w-1/2">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Délais validation congés (RH)</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={donnees.validationsConges.distributionDelaisRH}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="tranche" fontSize={12} />
                    <YAxis />
                    <Tooltip 
                      formatter={(value: any) => [value, 'Nombre']}
                      contentStyle={{
                        backgroundColor: 'white',
                        border: '1px solid #e5e7eb',
                        borderRadius: '8px'
                      }}
                    />
                    <Bar dataKey="nombre" fill="#8B5CF6" />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Insights délais */}
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <svg className="w-5 h-5 text-yellow-600" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="ml-3">
                    <h3 className="text-sm font-medium text-yellow-800">
                      Analyse des délais
                    </h3>
                    <div className="mt-2 text-sm text-yellow-700">
                      <p>
                        Délai moyen pointages : {donnees.statsGlobales.pointages.delaiMoyen}j | 
                        Congés Manager : {donnees.statsGlobales.conges.delaiMoyenManager}j | 
                        Congés RH : {donnees.statsGlobales.conges.delaiMoyenRH}j
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Onglet Performance Managers */}
          {activeTab === 'managers' && (
            <div className="space-y-6">
              {/* Graphique performance managers */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Performance des managers</h3>
                <ResponsiveContainer width="100%" height={400}>
                  <BarChart data={donnees.performanceManagers.slice(0, 10)}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis 
                      dataKey="manager"
                      angle={-45}
                      textAnchor="end"
                      height={80}
                      fontSize={12}
                    />
                    <YAxis />
                    <Tooltip 
                      formatter={(value: any, name: string) => [
                        value, 
                        name === 'validationsPointages' ? 'Pointages' :
                        name === 'validationsConges' ? 'Congés' :
                        name === 'tauxApprobation' ? 'Taux approbation (%)' :
                        'Délai moyen (j)'
                      ]}
                      contentStyle={{
                        backgroundColor: 'white',
                        border: '1px solid #e5e7eb',
                        borderRadius: '8px'
                      }}
                    />
                    <Legend />
                    <Bar dataKey="validationsPointages" fill="#3B82F6" name="Pointages" />
                    <Bar dataKey="validationsConges" fill="#10B981" name="Congés" />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Tableau détaillé managers */}
              <div className="bg-white shadow rounded-lg overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-200">
                  <h3 className="text-lg font-semibold text-gray-900">Détail par manager</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-800 uppercase tracking-wider">Manager</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-800 uppercase tracking-wider">Pointages</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-800 uppercase tracking-wider">Congés</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-800 uppercase tracking-wider">Total</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-800 uppercase tracking-wider">Taux approbation</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-800 uppercase tracking-wider">Délai moyen</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {donnees.performanceManagers.map((manager) => (
                        <tr key={manager.manager} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{manager.manager}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-800">{manager.validationsPointages}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-800">{manager.validationsConges}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{manager.totalValidations}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm">
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              manager.tauxApprobation >= 90 
                                ? 'bg-green-100 text-green-800' 
                                : manager.tauxApprobation >= 75 
                                ? 'bg-yellow-100 text-yellow-800'
                                : 'bg-red-100 text-red-800'
                            }`}>
                              {manager.tauxApprobation}%
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm">
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              manager.delaiMoyen <= 2 
                                ? 'bg-green-100 text-green-800' 
                                : manager.delaiMoyen <= 5 
                                ? 'bg-yellow-100 text-yellow-800'
                                : 'bg-red-100 text-red-800'
                            }`}>
                              {manager.delaiMoyen}j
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

          {/* Onglet Évolution */}
          {activeTab === 'evolution' && (
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Évolution des volumes de validation</h3>
              <ResponsiveContainer width="100%" height={400}>
                <LineChart data={donnees.evolutionVolumes}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="semaine" />
                  <YAxis />
                  <Tooltip 
                    formatter={(value: any, name: string) => [
                      value, 
                      name === 'validationsPointages' ? 'Pointages' :
                      name === 'validationsConges' ? 'Congés' :
                      'Total validations'
                    ]}
                    labelFormatter={(label: string) => `Semaine: ${label}`}
                    contentStyle={{
                      backgroundColor: 'white',
                      border: '1px solid #e5e7eb',
                      borderRadius: '8px'
                    }}
                  />
                  <Legend />
                  <Line 
                    type="monotone" 
                    dataKey="validationsPointages" 
                    stroke="#3B82F6" 
                    strokeWidth={2}
                    dot={{ fill: '#3B82F6', strokeWidth: 2, r: 4 }}
                    name="Pointages"
                  />
                  <Line 
                    type="monotone" 
                    dataKey="validationsConges" 
                    stroke="#10B981" 
                    strokeWidth={2}
                    dot={{ fill: '#10B981', strokeWidth: 2, r: 4 }}
                    name="Congés"
                  />
                  <Line 
                    type="monotone" 
                    dataKey="totalValidations" 
                    stroke="#8B5CF6" 
                    strokeWidth={3}
                    dot={{ fill: '#8B5CF6', strokeWidth: 2, r: 5 }}
                    name="Total"
                  />
                </LineChart>
              </ResponsiveContainer>

              {/* Insights évolution */}
              <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
                {(() => {
                  if (donnees.evolutionVolumes.length === 0) return null
                  
                  const totalValidations = donnees.evolutionVolumes.reduce((sum, s) => sum + s.totalValidations, 0)
                  const moyenneParSemaine = totalValidations / donnees.evolutionVolumes.length
                  const derniereSemaine = donnees.evolutionVolumes[donnees.evolutionVolumes.length - 1]
                  const premiereSemaine = donnees.evolutionVolumes[0]
                  
                  return (
                    <>
                      <div className="bg-blue-50 p-4 rounded-lg">
                        <h4 className="text-sm font-medium text-gray-800">Moyenne/semaine</h4>
                        <p className="text-xl font-bold text-blue-600">{Math.round(moyenneParSemaine)}</p>
                        <p className="text-xs text-gray-700">validations</p>
                      </div>
                      <div className="bg-green-50 p-4 rounded-lg">
                        <h4 className="text-sm font-medium text-gray-800">Dernière semaine</h4>
                        <p className="text-xl font-bold text-green-600">{derniereSemaine?.totalValidations || 0}</p>
                        <p className="text-xs text-gray-700">validations</p>
                      </div>
                      <div className="bg-orange-50 p-4 rounded-lg">
                        <h4 className="text-sm font-medium text-gray-800">Tendance</h4>
                        <p className={`text-xl font-bold ${
                          (derniereSemaine?.totalValidations || 0) > (premiereSemaine?.totalValidations || 0) 
                            ? 'text-green-600' : 'text-red-600'
                        }`}>
                          {(derniereSemaine?.totalValidations || 0) > (premiereSemaine?.totalValidations || 0) ? '↗️' : '↘️'}
                          {Math.abs(((derniereSemaine?.totalValidations || 0) - (premiereSemaine?.totalValidations || 0)) / Math.max(premiereSemaine?.totalValidations || 1, 1) * 100).toFixed(0)}%
                        </p>
                        <p className="text-xs text-gray-700">vs début période</p>
                      </div>
                    </>
                  )
                })()}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}