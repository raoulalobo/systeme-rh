'use client'

import { useState } from 'react'
import { signIn, getSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError('')

    try {
      const result = await signIn('credentials', {
        email,
        password,
        redirect: false,
      })

      if (result?.error) {
        setError('Email ou mot de passe incorrect')
      } else {
        const session = await getSession()
        if (session?.user) {
          router.push('/dashboard')
        }
      }
    } catch (error) {
      setError('Une erreur est survenue lors de la connexion')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center">
          <div className="w-16 h-16 bg-blue-600 rounded-lg flex items-center justify-center">
            <span className="text-white text-xl font-bold">RH</span>
          </div>
        </div>
        <h2 className="mt-6 text-center text-3xl font-bold text-gray-900">
          Système RH
        </h2>
        <p className="mt-2 text-center text-sm text-gray-800">
          Connectez-vous à votre espace
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
          <form className="space-y-6" onSubmit={handleSubmit}>
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-900">
                Adresse email
              </label>
              <div className="mt-1">
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  className="appearance-none block w-full px-3 py-2 border border-gray-400 rounded-md shadow-sm placeholder-gray-700 text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="votre.email@entreprise.com"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-900">
                Mot de passe
              </label>
              <div className="mt-1">
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  className="appearance-none block w-full px-3 py-2 border border-gray-400 rounded-md shadow-sm placeholder-gray-700 text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                />
              </div>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
                {error}
              </div>
            )}

            <div>
              <button
                type="submit"
                disabled={isLoading}
                className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
              >
                {isLoading ? 'Connexion...' : 'Se connecter'}
              </button>
            </div>
          </form>

          <div className="mt-8 pt-6 border-t border-gray-200">
            <p className="text-sm font-medium text-gray-900 text-center mb-4">
              Comptes de démonstration :
            </p>
            <div className="space-y-3 text-xs">
              <div className="p-3 bg-gray-100 rounded border border-gray-300">
                <div className="font-bold text-gray-900">Admin</div>
                <div className="text-blue-700 font-mono font-medium text-sm">admin@systeme-rh.com</div>
              </div>
              <div className="p-3 bg-gray-100 rounded border border-gray-300">
                <div className="font-bold text-gray-900">RH</div>
                <div className="text-blue-700 font-mono font-medium text-sm">marie.dupont@systeme-rh.com</div>
              </div>
              <div className="p-3 bg-gray-100 rounded border border-gray-300">
                <div className="font-bold text-gray-900">Manager</div>
                <div className="text-blue-700 font-mono font-medium text-sm">pierre.martin@systeme-rh.com</div>
              </div>
              <div className="p-3 bg-yellow-100 rounded border-2 border-yellow-400">
                <div className="font-bold text-gray-900">Employé</div>
                <div className="text-blue-800 font-mono font-bold text-sm">jean.durand@systeme-rh.com</div>
                <div className="text-xs text-yellow-800 font-medium mt-1">⚠️ Attention : "durand" avec un "d"</div>
              </div>
              <div className="text-center mt-4 p-3 bg-green-100 rounded border-2 border-green-400">
                <div className="font-bold text-green-900 text-sm">Mot de passe pour tous : 123456</div>
              </div>
            </div>
            
            <div className="mt-4 p-3 bg-blue-100 border-2 border-blue-300 rounded-lg">
              <p className="text-sm text-blue-900 font-bold mb-2">Services disponibles :</p>
              <div className="space-y-1 text-sm text-blue-800 font-medium">
                <div>• Service Technique (18 employés)</div>
                <div>• Service Commercial (16 employés)</div>
                <div>• Service Administratif (16 employés)</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}