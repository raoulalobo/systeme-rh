'use client'

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts'

interface AnalyseRetardsData {
  employeId: string
  nom: string
  matricule: string
  nbRetards: number
  totalPointages: number
  tauxRetard: number
}

interface Props {
  data: AnalyseRetardsData[]
  loading?: boolean
}

/**
 * Composant graphique d'analyse des retards par employé
 * Affiche un graphique en barres avec le taux de retard par employé
 */
export default function GraphiqueAnalyseRetards({ data, loading = false }: Props) {
  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Analyse des retards</h3>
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
          <h3 className="text-lg font-semibold text-gray-900">Analyse des retards</h3>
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
    nomCourt: item.nom.length > 12 ? item.nom.substring(0, 12) + '...' : item.nom
  }))

  // Fonction pour déterminer la couleur selon le taux de retard
  const getCouleurBarre = (tauxRetard: number) => {
    if (tauxRetard === 0) return '#10b981' // Vert - Aucun retard
    if (tauxRetard <= 10) return '#f59e0b' // Orange - Peu de retards
    if (tauxRetard <= 25) return '#ef4444' // Rouge - Retards modérés
    return '#dc2626' // Rouge foncé - Beaucoup de retards
  }

  // Tooltip personnalisé
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const employe = data.find(emp => emp.nom.startsWith(label.split('...')[0]))
      if (!employe) return null

      const couleurStatut = getCouleurBarre(employe.tauxRetard)
      let statutRetard = ''
      if (employe.tauxRetard === 0) statutRetard = 'Exemplaire'
      else if (employe.tauxRetard <= 10) statutRetard = 'Acceptable'
      else if (employe.tauxRetard <= 25) statutRetard = 'À surveiller'
      else statutRetard = 'Problématique'

      return (
        <div className="bg-white border border-gray-200 rounded-lg shadow-lg p-4 min-w-[250px]">
          <div className="border-b pb-2 mb-2">
            <p className="font-semibold text-gray-900">{employe.nom}</p>
            <p className="text-sm text-gray-600">Matricule: {employe.matricule}</p>
          </div>
          
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-sm text-gray-600">Retards:</span>
              <span className="text-sm font-medium text-red-600">
                {employe.nbRetards}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-gray-600">Total pointages:</span>
              <span className="text-sm font-medium text-gray-800">
                {employe.totalPointages}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-gray-600">Taux de retard:</span>
              <span 
                className="text-sm font-bold"
                style={{ color: couleurStatut }}
              >
                {employe.tauxRetard}%
              </span>
            </div>
          </div>
          
          <div 
            className="mt-3 p-2 rounded text-center text-sm font-medium text-white"
            style={{ backgroundColor: couleurStatut }}
          >
            {statutRetard}
          </div>
        </div>
      )
    }
    return null
  }

  // Calculs statistiques
  const totalRetards = data.reduce((sum, emp) => sum + emp.nbRetards, 0)
  const totalPointages = data.reduce((sum, emp) => sum + emp.totalPointages, 0)
  const tauxMoyenRetard = totalPointages > 0 ? Math.round((totalRetards / totalPointages) * 100) : 0
  const employesSansRetard = data.filter(emp => emp.nbRetards === 0).length

  return (
    <div className="bg-white rounded-lg shadow p-6">
      {/* En-tête */}
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-gray-900">Analyse des retards</h3>
        <p className="text-sm text-gray-600">Taux de retard par membre de l'équipe</p>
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
                value: 'Taux (%)', 
                angle: -90, 
                position: 'insideLeft',
                style: { textAnchor: 'middle' }
              }}
              domain={[0, 'dataMax + 5']}
            />
            <Tooltip content={<CustomTooltip />} />
            <Bar
              dataKey="tauxRetard"
              radius={[4, 4, 0, 0]}
            >
              {donneesFormatees.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={getCouleurBarre(entry.tauxRetard)} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Légende des couleurs */}
      <div className="mt-4 flex flex-wrap gap-4 justify-center">
        <div className="flex items-center space-x-2">
          <div className="w-4 h-4 bg-green-500 rounded"></div>
          <span className="text-xs text-gray-600">Exemplaire (0%)</span>
        </div>
        <div className="flex items-center space-x-2">
          <div className="w-4 h-4 bg-yellow-500 rounded"></div>
          <span className="text-xs text-gray-600">Acceptable (1-10%)</span>
        </div>
        <div className="flex items-center space-x-2">
          <div className="w-4 h-4 bg-red-500 rounded"></div>
          <span className="text-xs text-gray-600">À surveiller (11-25%)</span>
        </div>
        <div className="flex items-center space-x-2">
          <div className="w-4 h-4 bg-red-700 rounded"></div>
          <span className="text-xs text-gray-600">Problématique (&gt;25%)</span>
        </div>
      </div>

      {/* Statistiques résumées */}
      <div className="border-t pt-4 mt-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center">
            <div className="text-lg font-semibold text-red-600">
              {totalRetards}
            </div>
            <div className="text-sm text-gray-600">Total retards</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-semibold text-gray-800">
              {tauxMoyenRetard}%
            </div>
            <div className="text-sm text-gray-600">Taux moyen équipe</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-semibold text-green-600">
              {employesSansRetard}
            </div>
            <div className="text-sm text-gray-600">Sans retard</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-semibold text-gray-800">
              {data.length - employesSansRetard}
            </div>
            <div className="text-sm text-gray-600">Avec retards</div>
          </div>
        </div>
      </div>

      {/* Insights et alertes */}
      <div className="mt-4 space-y-2">
        {/* Employés sans retard */}
        {employesSansRetard > 0 && (
          <div className="bg-green-50 rounded-lg p-3">
            <p className="text-sm text-green-800">
              <span className="font-medium">🏆 Exemplaires:</span> {employesSansRetard} employé{employesSansRetard > 1 ? 's' : ''} sans aucun retard
            </p>
          </div>
        )}

        {/* Alertes retards élevés */}
        {(() => {
          const employesProblematiques = data.filter(emp => emp.tauxRetard > 25)
          if (employesProblematiques.length > 0) {
            return (
              <div className="bg-red-50 rounded-lg p-3">
                <p className="text-sm text-red-800">
                  <span className="font-medium">⚠️ Attention:</span> {employesProblematiques.length} employé{employesProblematiques.length > 1 ? 's' : ''} avec un taux de retard élevé (&gt;25%)
                </p>
              </div>
            )
          }
        })()}

        {/* Performance globale */}
        {tauxMoyenRetard <= 5 && (
          <div className="bg-blue-50 rounded-lg p-3">
            <p className="text-sm text-blue-800">
              <span className="font-medium">👍 Excellente ponctualité:</span> Taux moyen de retard de l'équipe: {tauxMoyenRetard}%
            </p>
          </div>
        )}

        {/* Employé le plus ponctuel avec pointages */}
        {(() => {
          const employesAvecPointages = data.filter(emp => emp.totalPointages >= 5) // Au moins 5 pointages
          const plusPonctuel = employesAvecPointages.find(emp => emp.tauxRetard === 0)
          
          if (plusPonctuel && employesAvecPointages.length > 1) {
            return (
              <div className="bg-yellow-50 rounded-lg p-3">
                <p className="text-sm text-yellow-800">
                  <span className="font-medium">⭐ Plus ponctuel:</span> {plusPonctuel.nom} - 0% de retard sur {plusPonctuel.totalPointages} pointages
                </p>
              </div>
            )
          }
        })()}
      </div>
    </div>
  )
}