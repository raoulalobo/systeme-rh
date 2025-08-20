'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { TYPES_CONGE } from '@/lib/validations/conge'

/**
 * Composant de formulaire de demande de congé employé
 * Inclut calendrier, validation des dates et contrôles métier
 */
export default function DemandeCongeForm() {
  const { data: session } = useSession()
  const [formData, setFormData] = useState({
    typeConge: 'CP',
    dateDebut: '',
    dateFin: '',
    motif: ''
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [solde, setSolde] = useState(null)
  const [joursCalcules, setJoursCalcules] = useState(0)

  // Récupérer le solde de congés au chargement
  useEffect(() => {
    if (session?.user?.id) {
      fetchSoldeConges()
    }
  }, [session])

  // Calculer les jours ouvrables quand les dates changent
  useEffect(() => {
    if (formData.dateDebut && formData.dateFin) {
      calculerJoursConges()
    } else {
      setJoursCalcules(0)
    }
  }, [formData.dateDebut, formData.dateFin])

  /**
   * Récupère le solde de congés de l'employé
   */
  const fetchSoldeConges = async () => {
    try {
      const response = await fetch('/api/conges/solde')
      if (response.ok) {
        const data = await response.json()
        setSolde(data)
      }
    } catch (error) {
      console.error('Erreur récupération solde:', error)
    }
  }

  /**
   * Calcule le nombre de jours ouvrables pour la période sélectionnée
   */
  const calculerJoursConges = () => {
    const debut = new Date(formData.dateDebut)
    const fin = new Date(formData.dateFin)
    
    let count = 0
    const current = new Date(debut)
    
    while (current <= fin) {
      const dayOfWeek = current.getDay()
      // Exclure les weekends (dimanche = 0, samedi = 6)
      if (dayOfWeek !== 0 && dayOfWeek !== 6) {
        count++
      }
      current.setDate(current.getDate() + 1)
    }
    
    setJoursCalcules(count)
  }

  /**
   * Gère le changement des champs du formulaire
   */
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
    
    // Réinitialiser les messages
    if (error) setError('')
    if (success) setSuccess('')
  }

  /**
   * Soumet la demande de congé
   */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setSuccess('')

    try {
      const response = await fetch('/api/conges/demande', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(formData)
      })

      const data = await response.json()

      if (response.ok) {
        setSuccess(`Demande de congé créée avec succès. ${joursCalcules} jour(s) demandé(s).`)
        // Réinitialiser le formulaire
        setFormData({
          typeConge: 'CP',
          dateDebut: '',
          dateFin: '',
          motif: ''
        })
        setJoursCalcules(0)
        // Recharger le solde
        fetchSoldeConges()
      } else {
        setError(data.error || 'Erreur lors de la création de la demande')
      }
    } catch (error) {
      console.error('Erreur soumission demande:', error)
      setError('Erreur de connexion. Veuillez réessayer.')
    } finally {
      setLoading(false)
    }
  }

  // Date minimum (aujourd'hui)
  const today = new Date().toISOString().split('T')[0]

  return (
    <div className="bg-white rounded-lg shadow-md border border-gray-200 p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">
        Nouvelle demande de congé
      </h3>

      {/* Affichage du solde */}
      {solde && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
          <h4 className="font-medium text-gray-900 mb-2">Votre solde de congés {solde.annee}</h4>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-gray-700">Jours disponibles:</span>
              <span className="font-medium text-gray-900 ml-2">{solde.joursDisponibles}</span>
            </div>
            <div>
              <span className="text-gray-700">Jours restants:</span>
              <span className="font-medium text-gray-900 ml-2">{solde.joursRestants}</span>
            </div>
            <div>
              <span className="text-gray-700">Jours pris:</span>
              <span className="font-medium text-gray-900 ml-2">{solde.joursPris}</span>
            </div>
            <div>
              <span className="text-gray-700">En attente:</span>
              <span className="font-medium text-gray-900 ml-2">{solde.joursEnAttente}</span>
            </div>
          </div>
          
          {!solde.peutDemanderConges && (
            <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-md">
              <p className="text-sm text-red-800">
                ⚠️ Impossible de demander des congés : {solde.retardsRecents} retard(s) dans les 30 derniers jours.
                Une assiduité parfaite est requise.
              </p>
            </div>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Type de congé */}
        <div>
          <label htmlFor="typeConge" className="block text-sm font-medium text-gray-900 mb-1">
            Type de congé *
          </label>
          <select
            id="typeConge"
            name="typeConge"
            value={formData.typeConge}
            onChange={handleChange}
            required
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
          >
            {TYPES_CONGE.map(type => (
              <option key={type.value} value={type.value}>
                {type.label} - {type.description}
              </option>
            ))}
          </select>
        </div>

        {/* Dates */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="dateDebut" className="block text-sm font-medium text-gray-900 mb-1">
              Date de début *
            </label>
            <input
              type="date"
              id="dateDebut"
              name="dateDebut"
              value={formData.dateDebut}
              onChange={handleChange}
              min={today}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
            />
          </div>

          <div>
            <label htmlFor="dateFin" className="block text-sm font-medium text-gray-900 mb-1">
              Date de fin *
            </label>
            <input
              type="date"
              id="dateFin"
              name="dateFin"
              value={formData.dateFin}
              onChange={handleChange}
              min={formData.dateDebut || today}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
            />
          </div>
        </div>

        {/* Calcul automatique des jours */}
        {joursCalcules > 0 && (
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
            <p className="text-sm font-medium text-gray-900">
              Nombre de jours ouvrables: <span className="text-blue-600">{joursCalcules} jour(s)</span>
            </p>
            {solde && joursCalcules > solde.joursRestants && (
              <p className="text-sm text-red-600 mt-1">
                ⚠️ Solde insuffisant ({solde.joursRestants} jour(s) disponible(s))
              </p>
            )}
          </div>
        )}

        {/* Motif */}
        <div>
          <label htmlFor="motif" className="block text-sm font-medium text-gray-900 mb-1">
            Motif de la demande *
          </label>
          <textarea
            id="motif"
            name="motif"
            value={formData.motif}
            onChange={handleChange}
            required
            rows={3}
            minLength={10}
            maxLength={500}
            placeholder="Décrivez le motif de votre demande de congé..."
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 resize-none"
          />
          <p className="text-xs text-gray-600 mt-1">
            {formData.motif.length}/500 caractères (minimum 10)
          </p>
        </div>

        {/* Messages */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-md p-3">
            <p className="text-sm text-red-800">{error}</p>
          </div>
        )}

        {success && (
          <div className="bg-green-50 border border-green-200 rounded-md p-3">
            <p className="text-sm text-green-800">{success}</p>
          </div>
        )}

        {/* Bouton de soumission */}
        <div className="flex justify-end pt-4">
          <button
            type="submit"
            disabled={loading || !solde?.peutDemanderConges || (joursCalcules > 0 && solde && joursCalcules > solde.joursRestants)}
            className="px-6 py-2 bg-blue-600 text-white font-medium rounded-md shadow-sm hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? 'Soumission...' : 'Soumettre la demande'}
          </button>
        </div>
      </form>
    </div>
  )
}