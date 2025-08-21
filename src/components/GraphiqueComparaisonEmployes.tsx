'use client'

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'

interface ComparaisonEmployeData {
  employeId: string
  nom: string
  matricule: string
  heuresNormales: number
  heuresSupplementaires: number
  totalHeures: number
  nbPointages: number
}

interface Props {
  data: ComparaisonEmployeData[]
  loading?: boolean
}

/**
 * Composant graphique de comparaison des employés
 * Affiche un graphique en barres groupées avec heures normales vs supplémentaires par employé
 */
export default function GraphiqueComparaisonEmployes({ data, loading = false }: Props) {
  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Comparaison par employé</h3>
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
          <h3 className="text-lg font-semibold text-gray-900">Comparaison par employé</h3>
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
    nomCourt: item.nom.length > 15 ? item.nom.substring(0, 15) + '...' : item.nom,
    moyenneParPointage: item.nbPointages > 0 ? (item.totalHeures / item.nbPointages) : 0
  }))

  // Tooltip personnalisé
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const employe = data.find(emp => emp.nom.startsWith(label.split('...')[0]))
      if (!employe) return null

      return (
        <div className="bg-white border border-gray-200 rounded-lg shadow-lg p-4 min-w-[250px]">
          <div className="border-b pb-2 mb-2">
            <p className="font-semibold text-gray-900">{employe.nom}</p>
            <p className="text-sm text-gray-600">Matricule: {employe.matricule}</p>
          </div>
          {payload.map((entry: any, index: number) => (
            <p key={index} style={{ color: entry.color }} className="text-sm mb-1">
              {entry.name}: {entry.value.toFixed(1)}h
            </p>
          ))}
          <div className="border-t pt-2 mt-2">
            <p className="text-sm font-medium text-gray-800">
              Total: {employe.totalHeures.toFixed(1)}h
            </p>
            <p className="text-sm text-gray-600">
              Pointages: {employe.nbPointages}
            </p>
            <p className="text-sm text-gray-600">
              Moyenne/pointage: {employe.nbPointages > 0 ? (employe.totalHeures / employe.nbPointages).toFixed(1) : 0}h
            </p>
          </div>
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
          <h3 className="text-lg font-semibold text-gray-900">Comparaison par employé</h3>
          <p className="text-sm text-gray-600">Heures travaillées par membre de l'équipe</p>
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
          <BarChart
            data={donneesFormatees}
            margin={{
              top: 20,
              right: 30,
              left: 20,
              bottom: 60,
            }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis 
              dataKey="nomCourt" 
              stroke="#6b7280"
              fontSize={11}
              angle={-45}
              textAnchor="end"
              height={80}
              interval={0}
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
              iconType="rect"
            />
            <Bar
              dataKey="heuresNormales"
              fill="#3b82f6"
              name="Heures normales"
              radius={[0, 0, 4, 4]}
            />
            <Bar
              dataKey="heuresSupplementaires"
              fill="#f59e0b"
              name="Heures supplémentaires"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Statistiques résumées */}
      <div className="border-t pt-4 mt-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center">
            <div className="text-lg font-semibold text-gray-800">
              {data.length}
            </div>
            <div className="text-sm text-gray-600">Employés</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-semibold text-blue-600">
              {(data.reduce((sum, emp) => sum + emp.heuresNormales, 0) / data.length).toFixed(1)}h
            </div>
            <div className="text-sm text-gray-600">Moyenne heures normales</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-semibold text-orange-600">
              {(data.reduce((sum, emp) => sum + emp.heuresSupplementaires, 0) / data.length).toFixed(1)}h
            </div>
            <div className="text-sm text-gray-600">Moyenne heures supplémentaires</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-semibold text-gray-800">
              {Math.round(data.reduce((sum, emp) => sum + emp.nbPointages, 0) / data.length)}
            </div>
            <div className="text-sm text-gray-600">Moyenne pointages</div>
          </div>
        </div>
      </div>

      {/* Employé le plus performant */}
      {data.length > 0 && (
        <div className="bg-green-50 rounded-lg p-3 mt-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-green-800">
                💪 Employé le plus actif
              </p>
              <p className="text-sm text-green-700">
                {data[0].nom} - {data[0].totalHeures.toFixed(1)}h totales
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-green-600">
                {data[0].nbPointages} pointages
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}