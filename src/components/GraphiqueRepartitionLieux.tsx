'use client'

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts'

interface RepartitionLieuxData {
  lieu: string
  nombre: number
  pourcentage: number
}

interface Props {
  data: RepartitionLieuxData[]
  loading?: boolean
}

// Couleurs pour le graphique camembert
const COULEURS = [
  '#3b82f6', // Bleu
  '#f59e0b', // Orange  
  '#10b981', // Vert
  '#8b5cf6', // Violet
  '#ef4444', // Rouge
  '#6b7280', // Gris
  '#14b8a6', // Teal
  '#f97316'  // Orange foncé
]

/**
 * Composant graphique de répartition des lieux de travail
 * Affiche un graphique camembert avec la distribution des lieux
 */
export default function GraphiqueRepartitionLieux({ data, loading = false }: Props) {
  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Répartition des lieux de travail</h3>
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
          <h3 className="text-lg font-semibold text-gray-900">Répartition des lieux de travail</h3>
        </div>
        <div className="h-80 flex items-center justify-center">
          <div className="text-gray-500">Aucune donnée disponible</div>
        </div>
      </div>
    )
  }

  // Préparation des données avec couleurs
  const donneesAvecCouleurs = data.map((item, index) => ({
    ...item,
    couleur: COULEURS[index % COULEURS.length]
  }))

  // Tooltip personnalisé
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload
      return (
        <div className="bg-white border border-gray-200 rounded-lg shadow-lg p-3">
          <p className="font-medium text-gray-900">{data.lieu}</p>
          <p className="text-sm text-gray-600">
            {data.nombre} pointages ({data.pourcentage}%)
          </p>
        </div>
      )
    }
    return null
  }

  // Fonction pour le rendu des labels
  const renderLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent }: any) => {
    if (percent < 0.05) return null // Masquer les labels pour les petites portions (<5%)
    
    const RADIAN = Math.PI / 180
    const radius = innerRadius + (outerRadius - innerRadius) * 0.5
    const x = cx + radius * Math.cos(-midAngle * RADIAN)
    const y = cy + radius * Math.sin(-midAngle * RADIAN)

    return (
      <text 
        x={x} 
        y={y} 
        fill="white" 
        textAnchor={x > cx ? 'start' : 'end'} 
        dominantBaseline="central"
        fontSize={12}
        fontWeight="bold"
      >
        {`${(percent * 100).toFixed(0)}%`}
      </text>
    )
  }

  const totalPointages = data.reduce((sum, item) => sum + item.nombre, 0)

  return (
    <div className="bg-white rounded-lg shadow p-6">
      {/* En-tête */}
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-gray-900">Répartition des lieux de travail</h3>
        <p className="text-sm text-gray-600">Distribution des pointages par lieu</p>
      </div>

      {/* Graphique */}
      <div className="h-80">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={donneesAvecCouleurs}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={renderLabel}
              outerRadius={100}
              fill="#8884d8"
              dataKey="nombre"
            >
              {donneesAvecCouleurs.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.couleur} />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
          </PieChart>
        </ResponsiveContainer>
      </div>

      {/* Légende personnalisée */}
      <div className="mt-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {donneesAvecCouleurs.map((item, index) => (
            <div key={index} className="flex items-center space-x-3">
              <div 
                className="w-4 h-4 rounded-full"
                style={{ backgroundColor: item.couleur }}
              ></div>
              <div className="flex-1">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-gray-800">
                    {item.lieu}
                  </span>
                  <span className="text-sm text-gray-600">
                    {item.nombre} ({item.pourcentage}%)
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Statistiques résumées */}
      <div className="border-t pt-4 mt-6">
        <div className="grid grid-cols-3 gap-4">
          <div className="text-center">
            <div className="text-lg font-semibold text-gray-800">
              {totalPointages}
            </div>
            <div className="text-sm text-gray-600">Total pointages</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-semibold text-gray-800">
              {data.length}
            </div>
            <div className="text-sm text-gray-600">Lieux différents</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-semibold text-gray-800">
              {data.length > 0 ? data[0].lieu : '-'}
            </div>
            <div className="text-sm text-gray-600">Lieu principal</div>
          </div>
        </div>
      </div>

      {/* Insights */}
      {data.length > 0 && (
        <div className="mt-4 space-y-2">
          {/* Lieu dominant */}
          {data[0].pourcentage > 50 && (
            <div className="bg-blue-50 rounded-lg p-3">
              <p className="text-sm text-blue-800">
                <span className="font-medium">🏢 Lieu dominant:</span> {data[0].lieu} représente {data[0].pourcentage}% des pointages
              </p>
            </div>
          )}
          
          {/* Diversité des lieux */}
          {data.length >= 3 && (
            <div className="bg-green-50 rounded-lg p-3">
              <p className="text-sm text-green-800">
                <span className="font-medium">📍 Diversité:</span> L'équipe travaille dans {data.length} lieux différents
              </p>
            </div>
          )}

          {/* Équilibre télétravail/bureau */}
          {(() => {
            const teletravail = data.find(item => 
              item.lieu.toLowerCase().includes('télétravail') || 
              item.lieu.toLowerCase().includes('domicile') ||
              item.lieu.toLowerCase().includes('remote')
            )
            const bureau = data.find(item => 
              item.lieu.toLowerCase().includes('bureau') || 
              item.lieu.toLowerCase().includes('siège') ||
              item.lieu.toLowerCase().includes('office')
            )
            
            if (teletravail && bureau && Math.abs(teletravail.pourcentage - bureau.pourcentage) <= 15) {
              return (
                <div className="bg-purple-50 rounded-lg p-3">
                  <p className="text-sm text-purple-800">
                    <span className="font-medium">⚖️ Équilibre:</span> Bonne répartition entre télétravail ({teletravail.pourcentage}%) et bureau ({bureau.pourcentage}%)
                  </p>
                </div>
              )
            }
          })()}
        </div>
      )}
    </div>
  )
}