'use client'

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Area, AreaChart } from 'recharts'

interface TendanceSupplementairesData {
  semaine: string
  heuresSupplementaires: number
  moyenneParEmploye: number
}

interface Props {
  data: TendanceSupplementairesData[]
  loading?: boolean
}

/**
 * Composant graphique de tendance des heures supplémentaires
 * Affiche l'évolution des heures supplémentaires par semaine avec moyenne par employé
 */
export default function GraphiqueTendanceSupplementaires({ data, loading = false }: Props) {
  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Tendance des heures supplémentaires</h3>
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
        <div className="mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Tendance des heures supplémentaires</h3>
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

  // Calculs statistiques
  const totalHeuresSupp = data.reduce((sum, item) => sum + item.heuresSupplementaires, 0)
  const moyenneHebdo = totalHeuresSupp / data.length
  const moyenneParEmployeGlobale = data.reduce((sum, item) => sum + item.moyenneParEmploye, 0) / data.length
  
  // Détection de tendance (régression linéaire simple)
  const calculerTendance = () => {
    if (data.length < 2) return 'stable'
    
    const debut = data.slice(0, Math.ceil(data.length / 3))
    const fin = data.slice(-Math.ceil(data.length / 3))
    
    const moyenneDebut = debut.reduce((sum, item) => sum + item.heuresSupplementaires, 0) / debut.length
    const moyenneFin = fin.reduce((sum, item) => sum + item.heuresSupplementaires, 0) / fin.length
    
    const difference = moyenneFin - moyenneDebut
    const pourcentageChange = Math.abs(difference / moyenneDebut) * 100
    
    if (pourcentageChange < 10) return 'stable'
    return difference > 0 ? 'hausse' : 'baisse'
  }

  const tendance = calculerTendance()

  // Tooltip personnalisé
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white border border-gray-200 rounded-lg shadow-lg p-4">
          <p className="font-medium text-gray-900">{`Semaine ${label}`}</p>
          {payload.map((entry: any, index: number) => (
            <p key={index} style={{ color: entry.color }} className="text-sm">
              {entry.name}: {entry.value.toFixed(1)}h
            </p>
          ))}
        </div>
      )
    }
    return null
  }

  // Détection du pic maximum
  const semaineMax = data.reduce((max, current) => 
    current.heuresSupplementaires > max.heuresSupplementaires ? current : max
  )

  return (
    <div className="bg-white rounded-lg shadow p-6">
      {/* En-tête */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Tendance des heures supplémentaires</h3>
          <p className="text-sm text-gray-600">Évolution hebdomadaire des heures supplémentaires</p>
        </div>
        <div className="flex space-x-4">
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-orange-500 rounded"></div>
            <span className="text-sm text-gray-700">Total équipe</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-blue-500 rounded"></div>
            <span className="text-sm text-gray-700">Moyenne par employé</span>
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
            
            {/* Ligne principale - Total équipe */}
            <Line
              type="monotone"
              dataKey="heuresSupplementaires"
              stroke="#f59e0b"
              strokeWidth={3}
              dot={{ fill: '#f59e0b', strokeWidth: 2, r: 5 }}
              activeDot={{ r: 7, stroke: '#f59e0b', strokeWidth: 2, fill: '#fff' }}
              name="Total équipe"
            />
            
            {/* Ligne secondaire - Moyenne par employé */}
            <Line
              type="monotone"
              dataKey="moyenneParEmploye"
              stroke="#3b82f6"
              strokeWidth={2}
              strokeDasharray="5 5"
              dot={{ fill: '#3b82f6', strokeWidth: 2, r: 3 }}
              activeDot={{ r: 5 }}
              name="Moyenne par employé"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Statistiques résumées */}
      <div className="border-t pt-4 mt-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center">
            <div className="text-lg font-semibold text-orange-600">
              {totalHeuresSupp.toFixed(1)}h
            </div>
            <div className="text-sm text-gray-600">Total période</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-semibold text-gray-800">
              {moyenneHebdo.toFixed(1)}h
            </div>
            <div className="text-sm text-gray-600">Moyenne hebdomadaire</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-semibold text-blue-600">
              {moyenneParEmployeGlobale.toFixed(1)}h
            </div>
            <div className="text-sm text-gray-600">Moyenne par employé</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-semibold text-purple-600">
              {semaineMax.heuresSupplementaires.toFixed(1)}h
            </div>
            <div className="text-sm text-gray-600">Pic maximum</div>
          </div>
        </div>
      </div>

      {/* Analyses et insights */}
      <div className="mt-4 space-y-2">
        {/* Indicateur de tendance */}
        <div className={`rounded-lg p-3 ${
          tendance === 'hausse' ? 'bg-red-50' : 
          tendance === 'baisse' ? 'bg-green-50' : 'bg-blue-50'
        }`}>
          <p className={`text-sm font-medium ${
            tendance === 'hausse' ? 'text-red-800' : 
            tendance === 'baisse' ? 'text-green-800' : 'text-blue-800'
          }`}>
            {tendance === 'hausse' && '📈 Tendance à la hausse des heures supplémentaires'}
            {tendance === 'baisse' && '📉 Tendance à la baisse des heures supplémentaires'}
            {tendance === 'stable' && '📊 Heures supplémentaires stables sur la période'}
          </p>
        </div>

        {/* Pic identifié */}
        {semaineMax.heuresSupplementaires > moyenneHebdo * 1.5 && (
          <div className="bg-yellow-50 rounded-lg p-3">
            <p className="text-sm text-yellow-800">
              <span className="font-medium">⚡ Pic détecté:</span> {semaineMax.semaineLabel} avec {semaineMax.heuresSupplementaires.toFixed(1)}h 
              ({Math.round(((semaineMax.heuresSupplementaires / moyenneHebdo) - 1) * 100)}% au-dessus de la moyenne)
            </p>
          </div>
        )}

        {/* Charge élevée */}
        {moyenneParEmployeGlobale > 5 && (
          <div className="bg-orange-50 rounded-lg p-3">
            <p className="text-sm text-orange-800">
              <span className="font-medium">⚠️ Charge élevée:</span> Moyenne de {moyenneParEmployeGlobale.toFixed(1)}h supplémentaires par employé
            </p>
          </div>
        )}

        {/* Performance acceptable */}
        {moyenneParEmployeGlobale <= 3 && totalHeuresSupp > 0 && (
          <div className="bg-green-50 rounded-lg p-3">
            <p className="text-sm text-green-800">
              <span className="font-medium">✅ Charge maîtrisée:</span> Heures supplémentaires dans les normes ({moyenneParEmployeGlobale.toFixed(1)}h par employé)
            </p>
          </div>
        )}

        {/* Équipe sans heures supplémentaires */}
        {totalHeuresSupp === 0 && (
          <div className="bg-blue-50 rounded-lg p-3">
            <p className="text-sm text-blue-800">
              <span className="font-medium">🎯 Parfait:</span> Aucune heure supplémentaire enregistrée sur la période
            </p>
          </div>
        )}
      </div>
    </div>
  )
}