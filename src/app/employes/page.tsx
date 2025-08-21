'use client'

import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import DashboardLayout from '@/components/DashboardLayout'
import BreadcrumbProvider from '@/components/BreadcrumbProvider'
import FormulaireEmploye from '@/components/FormulaireEmploye'

/**
 * Page de gestion des employés
 * Accessible uniquement aux ADMIN_RH et ADMIN
 */

interface User {
  id: string
  email: string
  nom: string
  prenom: string
  nomComplet: string
  matricule: string
  role: 'EMPLOYE' | 'MANAGER' | 'ADMIN_RH' | 'ADMIN'
  managerId: string | null
  managerNom: string | null
  poste: string | null
  telephone: string | null
  dateEmbauche: string
  nombreEmployes: number
  createdAt: string
  updatedAt: string
}

interface UsersResponse {
  users: User[]
  total: number
}

export default function EmployesPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [roleFilter, setRoleFilter] = useState<string>('ALL')
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showDetailsModal, setShowDetailsModal] = useState(false)
  const [selectedUser, setSelectedUser] = useState<User | null>(null)

  // Protection de la route - Redirection si non autorisé
  useEffect(() => {
    if (status === 'loading') return

    if (!session || !session.user) {
      router.push('/login')
      return
    }

    const userRole = session.user.role
    if (!['ADMIN_RH', 'ADMIN'].includes(userRole)) {
      router.push('/dashboard')
      return
    }
  }, [session, status, router])

  // Chargement des utilisateurs
  useEffect(() => {
    if (status === 'loading' || !session) return
    
    fetchUsers()
  }, [session, status])

  const fetchUsers = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/users')
      
      if (!response.ok) {
        throw new Error('Erreur lors du chargement des utilisateurs')
      }
      
      const data: UsersResponse = await response.json()
      setUsers(data.users)
      setError(null)
    } catch (error) {
      console.error('Erreur:', error)
      setError('Impossible de charger les utilisateurs')
    } finally {
      setLoading(false)
    }
  }

  // Filtrage des utilisateurs
  const filteredUsers = users.filter(user => {
    const matchesSearch = 
      user.nomComplet.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.matricule.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (user.poste && user.poste.toLowerCase().includes(searchTerm.toLowerCase()))
    
    const matchesRole = roleFilter === 'ALL' || user.role === roleFilter
    
    return matchesSearch && matchesRole
  })

  const getRoleBadge = (role: string) => {
    const styles = {
      ADMIN: 'bg-red-100 text-red-800',
      ADMIN_RH: 'bg-purple-100 text-purple-800',
      MANAGER: 'bg-blue-100 text-blue-800',
      EMPLOYE: 'bg-green-100 text-green-800'
    }
    
    const labels = {
      ADMIN: 'Admin',
      ADMIN_RH: 'AdminRH',
      MANAGER: 'Manager',
      EMPLOYE: 'Employé'
    }
    
    return (
      <span className={`px-2 py-1 text-xs font-medium rounded-full ${styles[role as keyof typeof styles]}`}>
        {labels[role as keyof typeof labels]}
      </span>
    )
  }

  const handleCreateSuccess = () => {
    setShowCreateModal(false)
    fetchUsers() // Recharger la liste
  }

  const handleEditSuccess = () => {
    setShowEditModal(false)
    setSelectedUser(null)
    fetchUsers() // Recharger la liste
  }

  const handleEdit = (user: User) => {
    setSelectedUser(user)
    setShowEditModal(true)
  }

  const handleViewDetails = (user: User) => {
    setSelectedUser(user)
    setShowDetailsModal(true)
  }

  const handleDelete = async (user: User) => {
    if (!window.confirm(`Êtes-vous sûr de vouloir supprimer ${user.nomComplet} ?`)) {
      return
    }

    try {
      const response = await fetch(`/api/users/${user.id}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Erreur lors de la suppression')
      }

      fetchUsers() // Recharger la liste
    } catch (error) {
      console.error('Erreur:', error)
      alert('Erreur lors de la suppression: ' + (error instanceof Error ? error.message : 'Erreur inconnue'))
    }
  }

  if (status === 'loading' || !session) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  const userRole = session.user?.role
  if (!['ADMIN_RH', 'ADMIN'].includes(userRole)) {
    return null
  }

  return (
    <BreadcrumbProvider>
      <DashboardLayout>
        <div className="space-y-6">
          {/* En-tête */}
          <div className="bg-white shadow rounded-lg p-6">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Gestion des Employés</h1>
                <p className="mt-2 text-gray-600">
                  Gérer les profils des employés de l'organisation
                </p>
              </div>
              
              <button
                onClick={() => setShowCreateModal(true)}
                className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-lg transition-colors"
              >
                + Nouvel Employé
              </button>
            </div>
            
            {/* Filtres */}
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1">
                <input
                  type="text"
                  placeholder="Rechercher par nom, email, matricule, poste..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
                />
              </div>
              
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
              >
                <option value="ALL">Tous les rôles</option>
                <option value="EMPLOYE">Employés</option>
                <option value="MANAGER">Managers</option>
                <option value="ADMIN_RH">AdminRH</option>
                <option value="ADMIN">Admins</option>
              </select>
            </div>
          </div>

          {/* Statistiques */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white p-6 rounded-lg shadow">
              <h3 className="text-sm font-medium text-gray-800">Total Employés</h3>
              <p className="text-2xl font-bold text-gray-900">{users.length}</p>
            </div>
            <div className="bg-white p-6 rounded-lg shadow">
              <h3 className="text-sm font-medium text-gray-800">Employés</h3>
              <p className="text-2xl font-bold text-green-600">
                {users.filter(u => u.role === 'EMPLOYE').length}
              </p>
            </div>
            <div className="bg-white p-6 rounded-lg shadow">
              <h3 className="text-sm font-medium text-gray-800">Managers</h3>
              <p className="text-2xl font-bold text-blue-600">
                {users.filter(u => u.role === 'MANAGER').length}
              </p>
            </div>
            <div className="bg-white p-6 rounded-lg shadow">
              <h3 className="text-sm font-medium text-gray-800">AdminRH</h3>
              <p className="text-2xl font-bold text-purple-600">
                {users.filter(u => u.role === 'ADMIN_RH').length}
              </p>
            </div>
          </div>

          {/* Liste des utilisateurs */}
          <div className="bg-white shadow rounded-lg overflow-hidden">
            {loading ? (
              <div className="p-8 text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                <p className="mt-2 text-gray-500">Chargement...</p>
              </div>
            ) : error ? (
              <div className="p-8 text-center">
                <p className="text-red-600">{error}</p>
                <button
                  onClick={fetchUsers}
                  className="mt-2 text-blue-600 hover:underline"
                >
                  Réessayer
                </button>
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-gray-500">
                  {searchTerm || roleFilter !== 'ALL' 
                    ? 'Aucun employé trouvé avec ces critères'
                    : 'Aucun employé enregistré'
                  }
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Employé
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Rôle
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Manager
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Poste
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Embauche
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredUsers.map((user) => (
                      <tr key={user.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div>
                            <div className="text-sm font-medium text-gray-900">
                              {user.nomComplet}
                            </div>
                            <div className="text-sm text-gray-800">{user.email}</div>
                            <div className="text-xs text-gray-700">#{user.matricule}</div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {getRoleBadge(user.role)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-800">
                          {user.managerNom || '-'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-800">
                          {user.poste || '-'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-800">
                          {new Date(user.dateEmbauche).toLocaleDateString('fr-FR')}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                          <div className="flex justify-end space-x-2">
                            <button
                              onClick={() => handleViewDetails(user)}
                              className="text-blue-600 hover:text-blue-900"
                              title="Voir les détails"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                              </svg>
                            </button>
                            <button
                              onClick={() => handleEdit(user)}
                              className="text-indigo-600 hover:text-indigo-900"
                              title="Modifier"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                              </svg>
                            </button>
                            {userRole === 'ADMIN' && (
                              <button
                                onClick={() => handleDelete(user)}
                                className="text-red-600 hover:text-red-900"
                                title="Supprimer"
                              >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Modales */}
        {showCreateModal && (
          <FormulaireEmploye
            onClose={() => setShowCreateModal(false)}
            onSuccess={handleCreateSuccess}
          />
        )}

        {showEditModal && selectedUser && (
          <FormulaireEmploye
            user={selectedUser}
            onClose={() => {
              setShowEditModal(false)
              setSelectedUser(null)
            }}
            onSuccess={handleEditSuccess}
          />
        )}

        {showDetailsModal && selectedUser && (
          <div className="fixed inset-0 bg-gray-900/30 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-2xl font-bold text-gray-900">
                    Détails de l'employé
                  </h2>
                  <button
                    onClick={() => {
                      setShowDetailsModal(false)
                      setSelectedUser(null)
                    }}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-800">Nom complet</label>
                    <p className="text-gray-900">{selectedUser.nomComplet}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-800">Email</label>
                    <p className="text-gray-900">{selectedUser.email}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-800">Matricule</label>
                    <p className="text-gray-900">{selectedUser.matricule}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-800">Rôle</label>
                    <p className="text-gray-900">{getRoleBadge(selectedUser.role)}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-800">Manager</label>
                    <p className="text-gray-900">{selectedUser.managerNom || '-'}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-800">Poste</label>
                    <p className="text-gray-900">{selectedUser.poste || '-'}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-800">Téléphone</label>
                    <p className="text-gray-900">{selectedUser.telephone || '-'}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-800">Date d'embauche</label>
                    <p className="text-gray-900">
                      {new Date(selectedUser.dateEmbauche).toLocaleDateString('fr-FR')}
                    </p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-800">Employés sous responsabilité</label>
                    <p className="text-gray-900">{selectedUser.nombreEmployes}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-800">Créé le</label>
                    <p className="text-gray-900">
                      {new Date(selectedUser.createdAt).toLocaleDateString('fr-FR')}
                    </p>
                  </div>
                </div>

                <div className="flex justify-end mt-6">
                  <button
                    onClick={() => {
                      setShowDetailsModal(false)
                      setSelectedUser(null)
                    }}
                    className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
                  >
                    Fermer
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </DashboardLayout>
    </BreadcrumbProvider>
  )
}