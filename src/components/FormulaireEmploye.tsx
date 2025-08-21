'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'

/**
 * Composant formulaire pour créer/modifier un employé
 * Accessible aux ADMIN_RH et ADMIN
 */

interface User {
  id: string
  email: string
  nom: string
  prenom: string
  matricule: string
  role: 'EMPLOYE' | 'MANAGER' | 'ADMIN_RH' | 'ADMIN'
  managerId: string | null
  poste: string | null
  telephone: string | null
  dateEmbauche: string
  dateNaissance: string | null
  adresse: string | null
  salaire: number | null
}

interface Manager {
  id: string
  nom: string
  prenom: string
  matricule: string
}

interface FormulaireEmployeProps {
  user?: User | null // Si fourni, mode modification
  onClose: () => void
  onSuccess: () => void
}

interface FormData {
  email: string
  nom: string
  prenom: string
  matricule: string
  role: 'EMPLOYE' | 'MANAGER' | 'ADMIN_RH' | 'ADMIN'
  managerId: string
  poste: string
  telephone: string
  dateEmbauche: string
  dateNaissance: string
  adresse: string
  salaire: string
  password: string
  confirmPassword: string
}

export default function FormulaireEmploye({ user, onClose, onSuccess }: FormulaireEmployeProps) {
  const { data: session } = useSession()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [managers, setManagers] = useState<Manager[]>([])
  const [loadingManagers, setLoadingManagers] = useState(false)

  const isEditMode = !!user
  const isAdmin = session?.user?.role === 'ADMIN'

  // Initialisation du formulaire
  const [formData, setFormData] = useState<FormData>({
    email: user?.email || '',
    nom: user?.nom || '',
    prenom: user?.prenom || '',
    matricule: user?.matricule || '',
    role: user?.role || 'EMPLOYE',
    managerId: user?.managerId || '',
    poste: user?.poste || '',
    telephone: user?.telephone || '',
    dateEmbauche: user?.dateEmbauche ? user.dateEmbauche.split('T')[0] : '',
    dateNaissance: user?.dateNaissance ? user.dateNaissance.split('T')[0] : '',
    adresse: user?.adresse || '',
    salaire: user?.salaire?.toString() || '',
    password: '',
    confirmPassword: '',
  })

  // Chargement de la liste des managers
  useEffect(() => {
    fetchManagers()
  }, [])

  const fetchManagers = async () => {
    try {
      setLoadingManagers(true)
      const response = await fetch('/api/users')
      
      if (response.ok) {
        const data = await response.json()
        const managersList = data.users.filter((u: User) => 
          ['MANAGER', 'ADMIN_RH', 'ADMIN'].includes(u.role) &&
          u.id !== user?.id // Éviter qu'un utilisateur soit son propre manager
        )
        setManagers(managersList)
      }
    } catch (error) {
      console.error('Erreur lors du chargement des managers:', error)
    } finally {
      setLoadingManagers(false)
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      // Validation basique
      if (!isEditMode && (!formData.password || formData.password !== formData.confirmPassword)) {
        throw new Error('Les mots de passe ne correspondent pas')
      }

      if (formData.password && formData.password.length < 6) {
        throw new Error('Le mot de passe doit contenir au moins 6 caractères')
      }

      // Préparation des données
      const submitData = {
        email: formData.email,
        nom: formData.nom,
        prenom: formData.prenom,
        matricule: formData.matricule,
        role: formData.role,
        managerId: formData.managerId || null,
        poste: formData.poste || null,
        telephone: formData.telephone || null,
        dateEmbauche: formData.dateEmbauche,
        dateNaissance: formData.dateNaissance || null,
        adresse: formData.adresse || null,
        salaire: formData.salaire ? parseFloat(formData.salaire) : null,
        ...(formData.password && { password: formData.password })
      }

      // Appel API
      const url = isEditMode ? `/api/users/${user.id}` : '/api/users'
      const method = isEditMode ? 'PUT' : 'POST'
      
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(submitData),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Erreur lors de la sauvegarde')
      }

      // Succès
      onSuccess()
      
    } catch (error) {
      console.error('Erreur:', error)
      setError(error instanceof Error ? error.message : 'Une erreur est survenue')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-gray-900/30 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <form onSubmit={handleSubmit} className="p-6">
          {/* En-tête */}
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-900">
              {isEditMode ? 'Modifier l\'employé' : 'Nouvel employé'}
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {error && (
            <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-red-600 text-sm">{error}</p>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Informations personnelles */}
            <div>
              <label className="block text-sm font-medium text-gray-800 mb-1">
                Prénom *
              </label>
              <input
                type="text"
                name="prenom"
                value={formData.prenom}
                onChange={handleInputChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-800 mb-1">
                Nom *
              </label>
              <input
                type="text"
                name="nom"
                value={formData.nom}
                onChange={handleInputChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-800 mb-1">
                Email *
              </label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-800 mb-1">
                Matricule *
              </label>
              <input
                type="text"
                name="matricule"
                value={formData.matricule}
                onChange={handleInputChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-800 mb-1">
                Rôle *
              </label>
              <select
                name="role"
                value={formData.role}
                onChange={handleInputChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
              >
                <option value="EMPLOYE">Employé</option>
                <option value="MANAGER">Manager</option>
                {isAdmin && (
                  <>
                    <option value="ADMIN_RH">AdminRH</option>
                    <option value="ADMIN">Administrateur</option>
                  </>
                )}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-800 mb-1">
                Manager
              </label>
              <select
                name="managerId"
                value={formData.managerId}
                onChange={handleInputChange}
                disabled={loadingManagers}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-100 text-gray-900"
              >
                <option value="">Aucun manager</option>
                {managers.map(manager => (
                  <option key={manager.id} value={manager.id}>
                    {manager.prenom} {manager.nom} ({manager.matricule})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-800 mb-1">
                Poste
              </label>
              <input
                type="text"
                name="poste"
                value={formData.poste}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-800 mb-1">
                Téléphone
              </label>
              <input
                type="tel"
                name="telephone"
                value={formData.telephone}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-800 mb-1">
                Date d'embauche *
              </label>
              <input
                type="date"
                name="dateEmbauche"
                value={formData.dateEmbauche}
                onChange={handleInputChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-800 mb-1">
                Date de naissance
              </label>
              <input
                type="date"
                name="dateNaissance"
                value={formData.dateNaissance}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-800 mb-1">
                Salaire (€)
              </label>
              <input
                type="number"
                name="salaire"
                value={formData.salaire}
                onChange={handleInputChange}
                step="0.01"
                min="0"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
              />
            </div>

            {/* Mot de passe - seulement pour création ou si on veut changer */}
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-800 mb-1">
                {isEditMode ? 'Nouveau mot de passe (laisser vide pour conserver)' : 'Mot de passe *'}
              </label>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleInputChange}
                required={!isEditMode}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
              />
            </div>

            {(formData.password || !isEditMode) && (
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-800 mb-1">
                  Confirmer le mot de passe *
                </label>
                <input
                  type="password"
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleInputChange}
                  required={!isEditMode || !!formData.password}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
                />
              </div>
            )}

            {/* Adresse */}
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-800 mb-1">
                Adresse
              </label>
              <textarea
                name="adresse"
                value={formData.adresse}
                onChange={handleInputChange}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end space-x-4 mt-6">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {loading ? (
                <div className="flex items-center">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  {isEditMode ? 'Modification...' : 'Création...'}
                </div>
              ) : (
                isEditMode ? 'Modifier' : 'Créer'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}