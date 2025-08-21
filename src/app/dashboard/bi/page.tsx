'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import DashboardLayout from '@/components/DashboardLayout'
import TableauBordPresence from '@/components/TableauBordPresence'
import AnalyseRetards from '@/components/AnalyseRetards'
import StatistiquesConges from '@/components/StatistiquesConges'
import MetriquesValidations from '@/components/MetriquesValidations'

/**
 * Page Business Intelligence - Analyses et tableaux de bord
 * Accessible aux ADMIN_RH, ADMIN et MANAGER avec vues adaptées selon le rôle
 */
export default function BusinessIntelligencePage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [periode, setPeriode] = useState(30)
  const [equipe, setEquipe] = useState('')
  const [activeSection, setActiveSection] = useState<'presence' | 'retards' | 'conges' | 'validations'>('presence')

  // Protection de la route
  useEffect(() => {
    if (status === 'loading') return

    if (!session || !session.user) {
      router.push('/login')
      return
    }

    const userRole = session.user.role
    if (!['MANAGER', 'ADMIN_RH', 'ADMIN'].includes(userRole)) {
      router.push('/dashboard')
      return
    }
  }, [session, status, router])

  if (status === 'loading') {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (!session || !session.user) {
    return null
  }

  const userRole = session.user.role
  if (!['MANAGER', 'ADMIN_RH', 'ADMIN'].includes(userRole)) {
    return null
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* En-tête avec filtres globaux */}
        <div className="bg-white shadow rounded-lg p-6 print:hidden">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-semibold text-gray-900">
                Business Intelligence
              </h1>
              <p className="mt-1 text-sm text-gray-700">
                Analyses avancées des données de présence, retards, congés et validations
              </p>
            </div>
            
            {/* Filtres globaux */}
            <div className="flex flex-col sm:flex-row gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-800 mb-1">
                  Période d'analyse
                </label>
                <select 
                  value={periode} 
                  onChange={(e) => setPeriode(parseInt(e.target.value))}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
                >
                  <option value={30}>30 derniers jours</option>
                  <option value={90}>3 derniers mois</option>
                  <option value={180}>6 derniers mois</option>
                  <option value={365}>12 derniers mois</option>
                </select>
              </div>
              
              {userRole !== 'MANAGER' && (
                <div>
                  <label className="block text-sm font-medium text-gray-800 mb-1">
                    Équipe/Manager
                  </label>
                  <select 
                    value={equipe} 
                    onChange={(e) => setEquipe(e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
                  >
                    <option value="">Toutes les équipes</option>
                    {/* Les options seront chargées dynamiquement */}
                  </select>
                </div>
              )}
              
              <div>
                <label className="block text-sm font-medium text-gray-800 mb-1">
                  Actions
                </label>
                <div className="flex gap-2">
                  <button 
                    onClick={() => window.location.reload()}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    Actualiser
                  </button>
                  <button 
                    onClick={() => window.print()}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                  >
                    Export PDF
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Navigation par sections */}
        <div className="bg-white shadow rounded-lg print:hidden">
          <div className="border-b border-gray-200">
            <nav className="-mb-px flex overflow-x-auto">
              {[
                { key: 'presence', label: 'Présence/Absence', icon: '📊', description: 'Taux de présence et analyses des absences' },
                { key: 'retards', label: 'Retards', icon: '⏰', description: 'Analyses de ponctualité et retards' },
                { key: 'conges', label: 'Congés', icon: '🏖️', description: 'Statistiques et planning des congés' },
                { key: 'validations', label: 'Validations', icon: '⚡', description: 'Performance des processus de validation' }
              ].map((section) => (
                <button
                  key={section.key}
                  onClick={() => setActiveSection(section.key as any)}
                  className={`px-6 py-4 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 whitespace-nowrap ${
                    activeSection === section.key
                      ? 'border-b-2 border-blue-500 text-blue-600 bg-gray-50'
                      : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                  }`}
                  title={section.description}
                >
                  <div className="flex items-center space-x-2">
                    <span className="text-lg">{section.icon}</span>
                    <span>{section.label}</span>
                  </div>
                </button>
              ))}
            </nav>
          </div>
        </div>

        {/* Contenu dynamique selon la section active */}
        <div className="min-h-[600px]">
          {activeSection === 'presence' && (
            <div>
              <div className="mb-4 print:mb-2">
                <h2 className="text-xl font-semibold text-gray-900 print:text-lg print:mb-4">📊 Analyses Présence/Absence</h2>
                <p className="text-sm text-gray-700 print:hidden">
                  Taux de présence par équipe, évolution des absences et patterns hebdomadaires
                </p>
              </div>
              <TableauBordPresence periode={periode} equipe={equipe} />
            </div>
          )}

          {activeSection === 'retards' && (
            <div>
              <div className="mb-4 print:mb-2">
                <h2 className="text-xl font-semibold text-gray-900 print:text-lg print:mb-4">⏰ Analyses des Retards</h2>
                <p className="text-sm text-gray-700 print:hidden">
                  Distribution des retards, classement de ponctualité et évolution temporelle
                </p>
              </div>
              <AnalyseRetards periode={periode} equipe={equipe} />
            </div>
          )}

          {activeSection === 'conges' && (
            <div>
              <div className="mb-4 print:mb-2">
                <h2 className="text-xl font-semibold text-gray-900 print:text-lg print:mb-4">🏖️ Statistiques des Congés</h2>
                <p className="text-sm text-gray-700 print:hidden">
                  Utilisation par type, saisonnalité, soldes par équipe et planning prévisionnel
                </p>
              </div>
              <StatistiquesConges periode={periode} equipe={equipe} />
            </div>
          )}

          {activeSection === 'validations' && (
            <div>
              <div className="mb-4 print:mb-2">
                <h2 className="text-xl font-semibold text-gray-900 print:text-lg print:mb-4">⚡ Métriques des Validations</h2>
                <p className="text-sm text-gray-700 print:hidden">
                  Performance des processus, délais de traitement et efficacité des managers
                </p>
              </div>
              <MetriquesValidations periode={periode} equipe={equipe} />
            </div>
          )}
        </div>

        {/* Footer avec informations */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 print:hidden">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="w-5 h-5 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-blue-800">
                🚀 Tableau de bord Business Intelligence
              </h3>
              <div className="mt-2 text-sm text-blue-700">
                <p>
                  <strong>Données en temps réel</strong> • Période analysée : {periode} jours • 
                  {userRole === 'MANAGER' ? ' Vue limitée à votre équipe' : ' Vue globale organisation'} • 
                  Dernière actualisation : {new Date().toLocaleString('fr-FR')}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}