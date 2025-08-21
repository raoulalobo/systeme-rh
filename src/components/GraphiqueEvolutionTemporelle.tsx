'use client'

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'

interface EvolutionTemporelleData {
  semaine: string
  heuresNormales: number
  heuresSupplementaires: number
  totalHeures: number
}

interface Props {
  data: EvolutionTemporelleData[]
  loading?: boolean
}

/**
 * Composant graphique d'évolution temporelle des heures de travail de l'équipe
 * Affiche un graphique linéaire avec les heures normales et supplémentaires par semaine
 */
export default function GraphiqueEvolutionTemporelle({ data, loading = false }: Props) {
  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Évolution des heures de travail</h3>
          <div className="flex space-x-2">
            <div className="w-3 h-3 bg-blue-500 rounded"></div>
            <span className="text-sm text-gray-600">Heures normales</span>
            <div className="w-3 h-3 bg-orange-500 rounded"></div>
            <span className="text-sm text-gray-600">Heures supplémentaires</span>
          </div>
        </div>
        <div className="h-80 flex items-center justify-center">
          <div className="text-gray-500">Chargement des données...</div>
        </div>
      </div>
    )
  }

  if (!data || data.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Évolution des heures de travail</h3>
          <div className="flex space-x-2">
            <div className="w-3 h-3 bg-blue-500 rounded"></div>
            <span className="text-sm text-gray-600">Heures normales</span>
            <div className="w-3 h-3 bg-orange-500 rounded"></div>
            <span className="text-sm text-gray-600">Heures supplémentaires</span>
          </div>
        </div>
        <div className="h-80 flex items-center justify-center">
          <div className="text-gray-500">Aucune donnée disponible</div>
        </div>
      </div>
    )
  }

  // Formatage des données pour l'affichage
  const donneesFormatees = data.map(item => ({
    ...item,
    semaineLabel: item.semaine.replace(/(\d{4})-W(\d+)/, 'S$2 $1')
  }))

  // Tooltip personnalisé
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white border border-gray-200 rounded-lg shadow-lg p-3">
          <p className="font-medium text-gray-900">{`Semaine ${label}`}</p>
          {payload.map((entry: any, index: number) => (
            <p key={index} style={{ color: entry.color }} className="text-sm">
              {entry.name}: {entry.value.toFixed(1)}h
            </p>
          ))}
          <p className="text-sm font-medium text-gray-800 border-t pt-1 mt-1">
            Total: {payload.reduce((sum: number, entry: any) => sum + entry.value, 0).toFixed(1)}h
          </p>
        </div>
      )
    }
    return null
  }

  return (
    <div className="bg-white rounded-lg shadow p-6">
      {/* En-tête */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Évolution des heures de travail</h3>
          <p className="text-sm text-gray-600">Heures travaillées par semaine de l'équipe</p>
        </div>
        <div className="flex space-x-4">
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-blue-500 rounded"></div>
            <span className="text-sm text-gray-700">Heures normales</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-orange-500 rounded"></div>
            <span className="text-sm text-gray-700">Heures supplémentaires</span>
          </div>
        </div>
      </div>

      {/* Graphique */}
      <div className="h-80">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={donneesFormatees}
            margin={{
              top: 20,
              right: 30,
              left: 20,
              bottom: 20,
            }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis 
              dataKey="semaineLabel" 
              stroke="#6b7280"
              fontSize={12}
              angle={-45}
              textAnchor="end"
              height={60}
            />
            <YAxis 
              stroke="#6b7280"
              fontSize={12}
              label={{ 
                value: 'Heures', 
                angle: -90, 
                position: 'insideLeft',
                style: { textAnchor: 'middle' }
              }}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend 
              wrapperStyle={{ paddingTop: '20px' }}
              iconType="circle"
            />
            <Line
              type="monotone"
              dataKey="heuresNormales"
              stroke="#3b82f6"
              strokeWidth={3}
              dot={{ fill: '#3b82f6', strokeWidth: 2, r: 4 }}
              activeDot={{ r: 6 }}
              name="Heures normales"
            />
            <Line
              type="monotone"
              dataKey="heuresSupplementaires"
              stroke="#f59e0b"
              strokeWidth={3}
              dot={{ fill: '#f59e0b', strokeWidth: 2, r: 4 }}
              activeDot={{ r: 6 }}
              name="Heures supplémentaires"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Résumé statistique */}
      <div className="border-t pt-4 mt-4">
        <div className="grid grid-cols-3 gap-4">
          <div className="text-center">
            <div className="text-lg font-semibold text-blue-600">
              {donneesFormatees.reduce((sum, item) => sum + item.heuresNormales, 0).toFixed(1)}h
            </div>
            <div className="text-sm text-gray-600">Total heures normales</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-semibold text-orange-600">
              {donneesFormatees.reduce((sum, item) => sum + item.heuresSupplementaires, 0).toFixed(1)}h
            </div>
            <div className="text-sm text-gray-600">Total heures supplémentaires</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-semibold text-gray-800">
              {donneesFormatees.reduce((sum, item) => sum + item.totalHeures, 0).toFixed(1)}h
            </div>
            <div className="text-sm text-gray-600">Total général</div>
          </div>
        </div>
      </div>
    </div>
  )
}