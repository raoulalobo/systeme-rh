'use client'

import { useState, useEffect } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, Area, AreaChart } from 'recharts'

/**
 * Composant Statistiques Congés - Affichage des analyses de congés et absences
 * Utilise les données réelles de l'API /api/analytics/bi/conges
 */

interface StatistiquesCongesProps {
  periode: number
  equipe?: string
}

interface DonneesConges {
  global: {
    totalConges: number
    joursCongesTotal: number
    moyenneJoursParConge: number
  }
  utilisationParType: Array<{
    type: string
    nombre: number
    jours: number
    pourcentage: number
  }>
  saisonnalite: Array<{
    mois: string
    conges: number
    jours: number
  }>
  soldesParEquipe: Array<{
    equipe: string
    employes: number
    joursConsommes: number
    moyenneConsommee: number
    estimationSoldeRestant: number
    moyenneSoldeRestant: number
  }>
  congesPlanifies: Array<{
    semaine: string
    debut: string
    conges: Array<{
      employe: string
      equipe: string
      type: string
      debut: string
      fin: string
      jours: number
      statut: string
    }>
    totalJours: number
    nombreEmployes: number
  }>
  repartitionStatuts: Array<{
    statut: string
    nombre: number
    pourcentage: number
  }>
  analyseDurees: {
    moyenne: number
    mediane: number
    distribution: Array<{
      tranche: string
      nombre: number
      pourcentage: number
    }>
  }
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D', '#FFC658', '#8DD1E1']

export default function StatistiquesConges({ periode, equipe }: StatistiquesCongesProps) {
  const [donnees, setDonnees] = useState<DonneesConges | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<'utilisation' | 'saisonnalite' | 'soldes' | 'planifies'>('utilisation')

  useEffect(() => {
    fetchDonneesConges()
  }, [periode, equipe])

  const fetchDonneesConges = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams({
        periode: periode.toString()
      })
      
      if (equipe) {
        params.append('equipe', equipe)
      }

      const response = await fetch(`/api/analytics/bi/conges?${params}`)
      
      if (!response.ok) {
        throw new Error('Erreur lors du chargement des données de congés')
      }
      
      const data = await response.json()
      setDonnees(data)
      setError(null)
    } catch (error) {
      console.error('Erreur StatistiquesConges:', error)
      const errorMessage = error instanceof Error ? error.message : 'Erreur inconnue'
      setError(`Impossible de charger les données de congés: ${errorMessage}`)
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
              onClick={fetchDonneesConges}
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
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 print:hidden">
        <div className="bg-blue-50 p-4 rounded-lg">
          <h3 className="text-sm font-medium text-gray-800">Total congés</h3>
          <p className="text-2xl font-bold text-blue-600">{donnees.global.totalConges}</p>
        </div>
        <div className="bg-green-50 p-4 rounded-lg">
          <h3 className="text-sm font-medium text-gray-800">Jours total</h3>
          <p className="text-2xl font-bold text-green-600">{donnees.global.joursCongesTotal}</p>
        </div>
        <div className="bg-orange-50 p-4 rounded-lg">
          <h3 className="text-sm font-medium text-gray-800">Durée moyenne</h3>
          <p className="text-2xl font-bold text-orange-600">{donnees.global.moyenneJoursParConge} jours</p>
        </div>
        <div className="bg-purple-50 p-4 rounded-lg">
          <h3 className="text-sm font-medium text-gray-800">Types différents</h3>
          <p className="text-2xl font-bold text-purple-600">{donnees.utilisationParType.length}</p>
        </div>
      </div>

      {/* Navigation par onglets */}
      <div className="bg-white shadow rounded-lg print:hidden">
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex">
            {[
              { key: 'utilisation', label: 'Par type', icon: '📊' },
              { key: 'saisonnalite', label: 'Saisonnalité', icon: '📅' },
              { key: 'soldes', label: 'Soldes équipes', icon: '💰' },
              { key: 'planifies', label: 'Planifiés', icon: '🗓️' }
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
          {/* Onglet Utilisation par type */}
          {activeTab === 'utilisation' && (
            <div className="space-y-6 print:space-y-4">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 print:grid-cols-1 print:gap-4">
                {/* Graphique en secteurs */}
                <div className="print:mb-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 print:text-base print:mb-2">Répartition par type de congé</h3>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={donnees.utilisationParType}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ type, pourcentage }) => `${type} (${pourcentage}%)`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="jours"
                      >
                        {donnees.utilisationParType.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip 
                        formatter={(value: any, name: string) => [`${value} jours`, 'Total']}
                        contentStyle={{
                          backgroundColor: 'white',
                          border: '1px solid #e5e7eb',
                          borderRadius: '8px'
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                {/* Distribution des durées */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Distribution des durées</h3>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={donnees.analyseDurees.distribution}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="tranche" />
                      <YAxis />
                      <Tooltip 
                        formatter={(value: any) => [value, 'Nombre de congés']}
                        contentStyle={{
                          backgroundColor: 'white',
                          border: '1px solid #e5e7eb',
                          borderRadius: '8px'
                        }}
                      />
                      <Bar dataKey="nombre" fill="#06B6D4" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Tableau détaillé par type */}
              <div className="bg-white shadow rounded-lg overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-200">
                  <h3 className="text-lg font-semibold text-gray-900">Détail par type de congé</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-800 uppercase tracking-wider">Type</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-800 uppercase tracking-wider">Nombre</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-800 uppercase tracking-wider">Jours total</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-800 uppercase tracking-wider">% du total</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {donnees.utilisationParType.map((type) => (
                        <tr key={type.type} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{type.type}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-800">{type.nombre}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-800">{type.jours}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-800">{type.pourcentage}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Onglet Saisonnalité */}
          {activeTab === 'saisonnalite' && (
            <div className="space-y-6">
              {/* Graphique saisonnalité */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Saisonnalité des congés</h3>
                <ResponsiveContainer width="100%" height={400}>
                  <AreaChart data={donnees.saisonnalite}>
                    <defs>
                      <linearGradient id="colorConges" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.8}/>
                        <stop offset="95%" stopColor="#3B82F6" stopOpacity={0.1}/>
                      </linearGradient>
                      <linearGradient id="colorJours" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10B981" stopOpacity={0.8}/>
                        <stop offset="95%" stopColor="#10B981" stopOpacity={0.1}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="mois" angle={-45} textAnchor="end" height={80} fontSize={12} />
                    <YAxis />
                    <Tooltip 
                      formatter={(value: any, name: string) => [
                        value, 
                        name === 'conges' ? 'Nombre de congés' : 'Jours de congés'
                      ]}
                      contentStyle={{
                        backgroundColor: 'white',
                        border: '1px solid #e5e7eb',
                        borderRadius: '8px'
                      }}
                    />
                    <Legend />
                    <Area
                      type="monotone"
                      dataKey="conges"
                      stroke="#3B82F6"
                      fillOpacity={1}
                      fill="url(#colorConges)"
                      name="Nombre de congés"
                    />
                    <Area
                      type="monotone"
                      dataKey="jours"
                      stroke="#10B981"
                      fillOpacity={1}
                      fill="url(#colorJours)"
                      name="Jours de congés"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              {/* Insights saisonniers */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {(() => {
                  const maxConges = Math.max(...donnees.saisonnalite.map(m => m.conges))
                  const minConges = Math.min(...donnees.saisonnalite.map(m => m.conges))
                  const moisMax = donnees.saisonnalite.find(m => m.conges === maxConges)?.mois || 'N/A'
                  const moisMin = donnees.saisonnalite.find(m => m.conges === minConges)?.mois || 'N/A'
                  
                  return (
                    <>
                      <div className="bg-green-50 p-4 rounded-lg">
                        <h4 className="text-sm font-medium text-gray-800">Pic de congés</h4>
                        <p className="text-xl font-bold text-green-600">{moisMax}</p>
                        <p className="text-xs text-gray-700">{maxConges} congés</p>
                      </div>
                      <div className="bg-blue-50 p-4 rounded-lg">
                        <h4 className="text-sm font-medium text-gray-800">Période calme</h4>
                        <p className="text-xl font-bold text-blue-600">{moisMin}</p>
                        <p className="text-xs text-gray-700">{minConges} congés</p>
                      </div>
                      <div className="bg-orange-50 p-4 rounded-lg">
                        <h4 className="text-sm font-medium text-gray-800">Variation</h4>
                        <p className="text-xl font-bold text-orange-600">×{Math.round((maxConges / Math.max(minConges, 1)) * 10) / 10}</p>
                        <p className="text-xs text-gray-700">ratio max/min</p>
                      </div>
                    </>
                  )
                })()}
              </div>
            </div>
          )}

          {/* Onglet Soldes par équipe */}
          {activeTab === 'soldes' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Graphique consommation */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Consommation moyenne par équipe</h3>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={donnees.soldesParEquipe}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis 
                        dataKey="equipe"
                        angle={-45}
                        textAnchor="end"
                        height={80}
                        fontSize={12}
                      />
                      <YAxis />
                      <Tooltip 
                        formatter={(value: any, name: string) => [
                          `${value} jours`, 
                          name === 'moyenneConsommee' ? 'Moyenne consommée' : 'Moyenne restante estimée'
                        ]}
                        contentStyle={{
                          backgroundColor: 'white',
                          border: '1px solid #e5e7eb',
                          borderRadius: '8px'
                        }}
                      />
                      <Legend />
                      <Bar dataKey="moyenneConsommee" fill="#EF4444" name="Consommée" />
                      <Bar dataKey="moyenneSoldeRestant" fill="#10B981" name="Restante estimée" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                {/* Graphique soldes restants */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Soldes restants estimés</h3>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={donnees.soldesParEquipe} layout="horizontal">
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" />
                      <YAxis 
                        type="category" 
                        dataKey="equipe" 
                        width={100}
                        fontSize={12}
                      />
                      <Tooltip 
                        formatter={(value: any) => [`${value} jours`, 'Solde restant estimé']}
                        contentStyle={{
                          backgroundColor: 'white',
                          border: '1px solid #e5e7eb',
                          borderRadius: '8px'
                        }}
                      />
                      <Bar dataKey="estimationSoldeRestant" fill="#3B82F6" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Tableau détaillé des soldes */}
              <div className="bg-white shadow rounded-lg overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-200">
                  <h3 className="text-lg font-semibold text-gray-900">Détail des soldes par équipe</h3>
                  <p className="text-sm text-gray-700 mt-1">Estimation basée sur 35 jours/an (25 CP + 10 RTT)</p>
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-800 uppercase tracking-wider">Équipe</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-800 uppercase tracking-wider">Employés</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-800 uppercase tracking-wider">Jours consommés</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-800 uppercase tracking-wider">Moyenne/employé</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-800 uppercase tracking-wider">Solde estimé</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {donnees.soldesParEquipe.map((equipe) => (
                        <tr key={equipe.equipe} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{equipe.equipe}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-800">{equipe.employes}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-800">{equipe.joursConsommes}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-800">{equipe.moyenneConsommee}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm">
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              equipe.moyenneSoldeRestant >= 10 
                                ? 'bg-green-100 text-green-800' 
                                : equipe.moyenneSoldeRestant >= 5 
                                ? 'bg-yellow-100 text-yellow-800'
                                : 'bg-red-100 text-red-800'
                            }`}>
                              {equipe.moyenneSoldeRestant} j/pers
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

          {/* Onglet Congés planifiés */}
          {activeTab === 'planifies' && (
            <div className="space-y-6">
              <h3 className="text-lg font-semibold text-gray-900">Congés planifiés (prochains 90 jours)</h3>
              
              {donnees.congesPlanifies.length > 0 ? (
                <div className="space-y-4">
                  {donnees.congesPlanifies.map((semaine) => (
                    <div key={semaine.semaine} className="bg-white border border-gray-200 rounded-lg p-4">
                      <div className="flex justify-between items-center mb-3">
                        <h4 className="font-medium text-gray-900">
                          {semaine.semaine} - Semaine du {new Date(semaine.debut).toLocaleDateString('fr-FR')}
                        </h4>
                        <div className="flex space-x-4 text-sm text-gray-700">
                          <span>{semaine.nombreEmployes} employés</span>
                          <span>{semaine.totalJours} jours</span>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                        {semaine.conges.map((conge, index) => (
                          <div key={index} className="bg-gray-50 p-3 rounded border-l-4 border-l-blue-400">
                            <div className="flex justify-between items-start">
                              <div>
                                <p className="font-medium text-sm text-gray-900">{conge.employe}</p>
                                <p className="text-xs text-gray-700">{conge.equipe}</p>
                              </div>
                              <span className={`text-xs px-2 py-1 rounded ${
                                conge.statut === 'VALIDE' ? 'bg-green-100 text-green-800' :
                                conge.statut === 'EN_ATTENTE_MANAGER' ? 'bg-yellow-100 text-yellow-800' :
                                'bg-orange-100 text-orange-800'
                              }`}>
                                {conge.statut === 'VALIDE' ? 'Validé' : 'En attente'}
                              </span>
                            </div>
                            <div className="mt-1 text-xs text-gray-600">
                              <p>{conge.type} - {conge.jours} jour{conge.jours > 1 ? 's' : ''}</p>
                              <p>{new Date(conge.debut).toLocaleDateString('fr-FR')} → {new Date(conge.fin).toLocaleDateString('fr-FR')}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <h3 className="mt-2 text-sm font-medium text-gray-900">Aucun congé planifié</h3>
                  <p className="mt-1 text-sm text-gray-700">Aucun congé validé ou en attente dans les 90 prochains jours.</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Répartition par statut */}
      <div className="bg-white shadow rounded-lg p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Répartition par statut</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {donnees.repartitionStatuts.map((statut) => (
            <div key={statut.statut} className={`p-4 rounded-lg ${
              statut.statut === 'VALIDE' ? 'bg-green-50' :
              statut.statut === 'REJETE' ? 'bg-red-50' :
              'bg-yellow-50'
            }`}>
              <h4 className="text-sm font-medium text-gray-800">{statut.statut}</h4>
              <p className={`text-xl font-bold ${
                statut.statut === 'VALIDE' ? 'text-green-600' :
                statut.statut === 'REJETE' ? 'text-red-600' :
                'text-yellow-600'
              }`}>
                {statut.nombre}
              </p>
              <p className="text-xs text-gray-700">{statut.pourcentage}%</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}