'use client'

import { useState, useEffect } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts'

/**
 * Composant Tableau de Bord Présence - Affichage des analyses de présence/absence
 * Utilise les données réelles de l'API /api/analytics/bi/presence
 */

interface TableauBordPresenceProps {
  periode: number
  equipe?: string
}

interface DonneesPresence {
  global: {
    tauxPresence: number
    totalPresences: number
    presencesAttendues: number
    totalEmployes: number
  }
  equipesTotalPresences: Array<{
    equipe: string
    tauxPresence: number
    presents: number
    attendu: number
    employes: number
  }>
  evolutionAbsences: Array<{
    semaine: string
    debut: string
    fin: string
    absences: number
    presences: number
    attendu: number
  }>
  heatmapPresences: Array<{
    jour: string
    presences: number
  }>
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D']

export default function TableauBordPresence({ periode, equipe }: TableauBordPresenceProps) {
  const [donnees, setDonnees] = useState<DonneesPresence | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchDonneesPresence()
  }, [periode, equipe])

  const fetchDonneesPresence = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams({
        periode: periode.toString()
      })
      
      if (equipe) {
        params.append('equipe', equipe)
      }

      const response = await fetch(`/api/analytics/bi/presence?${params}`)
      
      if (!response.ok) {
        throw new Error('Erreur lors du chargement des données de présence')
      }
      
      const data = await response.json()
      setDonnees(data)
      setError(null)
    } catch (error) {
      console.error('Erreur:', error)
      setError('Impossible de charger les données de présence')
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
              onClick={fetchDonneesPresence}
              className="text-sm text-red-800 hover:text-red-900 font-medium mt-2"
            >
              Réessayer
            </button>
          </div>
        </div>
      </div>
    )
  }

  // Données pour le graphique en secteurs des équipes
  const donneesEquipesPie = donnees.equipesTotalPresences.map((equipe, index) => ({
    name: equipe.equipe,
    value: equipe.tauxPresence,
    employes: equipe.employes,
    presents: equipe.presents,
    attendu: equipe.attendu
  }))

  // Données pour l'évolution des absences
  const donneesEvolution = donnees.evolutionAbsences.map(semaine => ({
    semaine: semaine.semaine,
    absences: semaine.absences,
    presences: semaine.presences,
    tauxPresence: semaine.attendu > 0 ? Math.round((semaine.presences / semaine.attendu) * 100 * 100) / 100 : 0
  }))

  return (
    <div className="space-y-6 print:space-y-4">
      {/* Métriques globales */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 print:hidden">
        <div className="bg-blue-50 p-4 rounded-lg">
          <h3 className="text-sm font-medium text-gray-800">Taux de présence global</h3>
          <p className="text-2xl font-bold text-blue-600">{donnees.global.tauxPresence}%</p>
          <p className="text-xs text-gray-700">{donnees.global.totalPresences}/{donnees.global.presencesAttendues}</p>
        </div>
        <div className="bg-green-50 p-4 rounded-lg">
          <h3 className="text-sm font-medium text-gray-800">Total employés</h3>
          <p className="text-2xl font-bold text-green-600">{donnees.global.totalEmployes}</p>
        </div>
        <div className="bg-orange-50 p-4 rounded-lg">
          <h3 className="text-sm font-medium text-gray-800">Présences totales</h3>
          <p className="text-2xl font-bold text-orange-600">{donnees.global.totalPresences}</p>
        </div>
        <div className="bg-purple-50 p-4 rounded-lg">
          <h3 className="text-sm font-medium text-gray-800">Absences estimées</h3>
          <p className="text-2xl font-bold text-purple-600">
            {donnees.global.presencesAttendues - donnees.global.totalPresences}
          </p>
        </div>
      </div>

      {/* Graphiques principaux */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 print:grid-cols-1 print:gap-4">
        {/* Taux de présence par équipe */}
        <div className="bg-white p-6 rounded-lg shadow print:shadow-none print:p-2 print:mb-6 print:break-inside-avoid">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 print:text-base print:mb-2">Taux de présence par équipe</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={donnees.equipesTotalPresences}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis 
                dataKey="equipe" 
                angle={-45}
                textAnchor="end"
                height={80}
                fontSize={12}
              />
              <YAxis 
                label={{ value: 'Taux (%)', angle: -90, position: 'insideLeft' }}
              />
              <Tooltip 
                formatter={(value: any, name: string) => [
                  `${value}%`, 
                  'Taux de présence'
                ]}
                labelFormatter={(label: string) => `Équipe: ${label}`}
                contentStyle={{
                  backgroundColor: 'white',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px'
                }}
              />
              <Bar dataKey="tauxPresence" fill="#3B82F6" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Évolution des absences */}
        <div className="bg-white p-6 rounded-lg shadow print:shadow-none print:p-2 print:mb-6 print:break-inside-avoid">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 print:text-base print:mb-2">Évolution du taux de présence</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={donneesEvolution}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="semaine" />
              <YAxis 
                label={{ value: 'Taux (%)', angle: -90, position: 'insideLeft' }}
              />
              <Tooltip 
                formatter={(value: any, name: string) => [
                  `${value}%`, 
                  'Taux de présence'
                ]}
                contentStyle={{
                  backgroundColor: 'white',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px'
                }}
              />
              <Line 
                type="monotone" 
                dataKey="tauxPresence" 
                stroke="#10B981" 
                strokeWidth={2}
                dot={{ fill: '#10B981', strokeWidth: 2, r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Heatmap des présences par jour de la semaine */}
      <div className="bg-white p-6 rounded-lg shadow print:shadow-none print:p-2 print:mb-6 print:break-inside-avoid">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 print:text-base print:mb-2">Répartition des présences par jour</h3>
        {/* Debug temporaire - à supprimer plus tard */}
        <div className="mb-2 text-xs text-gray-600 bg-gray-100 p-2 rounded print:hidden">
          Debug: {JSON.stringify(donnees.heatmapPresences)}
        </div>
        {donnees.heatmapPresences && donnees.heatmapPresences.length > 0 ? (
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={donnees.heatmapPresences} layout="horizontal" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis 
                type="number" 
                domain={[0, 'dataMax + 1']}
                tick={{ fill: '#374151', fontSize: 12 }}
              />
              <YAxis 
                type="category" 
                dataKey="jour" 
                width={80}
                tick={{ fill: '#374151', fontSize: 12 }}
              />
              <Tooltip 
                formatter={(value: any) => [value, 'Présences']}
                contentStyle={{
                  backgroundColor: 'white',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                }}
              />
              <Bar 
                dataKey="presences" 
                fill="#1E40AF" 
                stroke="#1E40AF"
                strokeWidth={1}
                minPointSize={5}
              />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-64 flex items-center justify-center bg-gray-50 rounded-lg">
            <div className="text-center">
              <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 00-2-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
              <h3 className="mt-2 text-sm font-medium text-gray-900">Aucune donnée</h3>
              <p className="mt-1 text-sm text-gray-500">Pas de données de présence pour cette période.</p>
            </div>
          </div>
        )}
      </div>

      {/* Tableau détaillé des équipes */}
      <div className="bg-white shadow rounded-lg overflow-hidden print:hidden">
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
                  Employés
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-800 uppercase tracking-wider">
                  Présences
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-800 uppercase tracking-wider">
                  Attendues
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-800 uppercase tracking-wider">
                  Taux
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {donnees.equipesTotalPresences.map((equipe) => (
                <tr key={equipe.equipe} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {equipe.equipe}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-800">
                    {equipe.employes}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-800">
                    {equipe.presents}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-800">
                    {equipe.attendu}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      equipe.tauxPresence >= 90 
                        ? 'bg-green-100 text-green-800' 
                        : equipe.tauxPresence >= 75 
                        ? 'bg-yellow-100 text-yellow-800'
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {equipe.tauxPresence}%
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}