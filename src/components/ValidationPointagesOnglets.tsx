'use client'

import { useState } from 'react'
import TableauPointagesValidation from './TableauPointagesValidation'

/**
 * Composant de navigation par onglets pour les validations de pointages
 * Permet de basculer entre les différents statuts : En attente, Validés, Rejetés
 */

type StatutPointage = 'CLOTURE' | 'VALIDE' | 'REJETE'

interface TabInfo {
  key: StatutPointage
  label: string
  description: string
  color: string
  bgColor: string
  borderColor: string
}

const TABS: TabInfo[] = [
  {
    key: 'CLOTURE',
    label: 'En attente',
    description: 'Pointages clôturés en attente de validation',
    color: 'text-orange-600',
    bgColor: 'bg-orange-50',
    borderColor: 'border-orange-500'
  },
  {
    key: 'VALIDE',
    label: 'Validés',
    description: 'Pointages validés par les managers',
    color: 'text-green-600',
    bgColor: 'bg-green-50',
    borderColor: 'border-green-500'
  },
  {
    key: 'REJETE',
    label: 'Rejetés',
    description: 'Pointages rejetés avec motifs',
    color: 'text-red-600',
    bgColor: 'bg-red-50',
    borderColor: 'border-red-500'
  }
]

interface ValidationPointagesOngletsProps {
  userRole: string
}

export default function ValidationPointagesOnglets({ userRole }: ValidationPointagesOngletsProps) {
  const [activeTab, setActiveTab] = useState<StatutPointage>('CLOTURE')

  const activeTabInfo = TABS.find(tab => tab.key === activeTab) || TABS[0]

  return (
    <div className="space-y-6">
      {/* Header avec description dynamique */}
      <div className="bg-white shadow rounded-lg p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">
              Validation des Pointages
            </h1>
            <p className="mt-1 text-sm text-gray-700">
              {activeTabInfo.description}
            </p>
          </div>
          <div className="text-right">
            <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${activeTabInfo.bgColor} ${activeTabInfo.color}`}>
              {activeTabInfo.label}
            </div>
          </div>
        </div>
      </div>

      {/* Navigation par onglets */}
      <div className="bg-white shadow rounded-lg">
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex">
            {TABS.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`px-6 py-3 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                  activeTab === tab.key
                    ? `border-b-2 ${tab.borderColor} ${tab.color} bg-gray-50`
                    : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center space-x-2">
                  <span>{tab.label}</span>
                  {/* Icône selon le statut */}
                  {tab.key === 'CLOTURE' && (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  )}
                  {tab.key === 'VALIDE' && (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  )}
                  {tab.key === 'REJETE' && (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  )}
                </div>
              </button>
            ))}
          </nav>
        </div>
        
        {/* Contenu de l'onglet actif */}
        <div className="p-0">
          <TableauPointagesValidation statut={activeTab} />
        </div>
      </div>

      {/* Aide contextuelle adaptée au statut */}
      <div className={`border rounded-lg p-4 ${activeTabInfo.bgColor} border-opacity-50`}>
        <div className="flex">
          <div className="flex-shrink-0">
            <svg className={`w-5 h-5 ${activeTabInfo.color}`} fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="ml-3">
            <h3 className={`text-sm font-medium ${activeTabInfo.color} opacity-90`}>
              {activeTab === 'CLOTURE' && 'Comment valider les pointages'}
              {activeTab === 'VALIDE' && 'Pointages validés'}
              {activeTab === 'REJETE' && 'Pointages rejetés'}
            </h3>
            <div className={`mt-2 text-sm ${activeTabInfo.color} opacity-80`}>
              {activeTab === 'CLOTURE' && (
                <ul className="list-disc list-inside space-y-1">
                  {userRole === 'MANAGER' ? (
                    <>
                      <li>Seuls les pointages "CLOTURE" de votre équipe directe peuvent être validés</li>
                      <li>Vérifiez les heures travaillées, heures supplémentaires et retards</li>
                      <li>Un commentaire obligatoire doit expliquer votre décision</li>
                      <li>Les pointages validés passent au statut "VALIDE" et ne peuvent plus être modifiés</li>
                    </>
                  ) : (
                    <>
                      <li>Vous pouvez valider tous les pointages "CLOTURE" de l'organisation</li>
                      <li>Contrôlez les calculs d'heures et la cohérence des données</li>
                      <li>Un commentaire obligatoire doit expliquer votre décision</li>
                      <li>Les pointages validés deviennent définitifs pour la paie</li>
                    </>
                  )}
                  <li>Les rejets sont définitifs et remettent le pointage en statut "REJETE"</li>
                  <li>Utilisez les filtres pour trouver rapidement les pointages à traiter</li>
                  <li>Consultez les détails de chaque pointage avant validation</li>
                </ul>
              )}
              
              {activeTab === 'VALIDE' && (
                <ul className="list-disc list-inside space-y-1">
                  <li>Historique des pointages validés par vous ou d'autres managers</li>
                  <li>Les pointages validés sont définitifs et intégrés à la paie</li>
                  <li>Consultez les commentaires de validation et les détails</li>
                  <li>Utilisez les filtres pour rechercher des validations spécifiques</li>
                  <li>Les données sont en lecture seule - aucune modification possible</li>
                </ul>
              )}
              
              {activeTab === 'REJETE' && (
                <ul className="list-disc list-inside space-y-1">
                  <li>Pointages rejetés avec motifs de rejet détaillés</li>
                  <li>Les employés peuvent consulter les raisons du rejet</li>
                  <li>Pas de modification possible - nouveau pointage requis</li>
                  <li>Utilisez cette vue pour analyser les problèmes récurrents</li>
                  <li>Consultez les commentaires pour comprendre les motifs</li>
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}