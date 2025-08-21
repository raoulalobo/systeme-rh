'use client'

import { useState, useEffect } from 'react'
import { PointageClient, LieuTravailClient, TypeJourneeClient, TypeMissionClient, PointageInterfaceProps } from '@/types/pointage-client'
import { calculerPointageClient, formaterHeuresClient } from '@/lib/pointage-calculations-client'
import { LIEUX_TRAVAIL, TYPES_JOURNEE, TYPES_MISSION } from '@/lib/validations/pointage'

/**
 * Interface de pointage en temps réel
 * Gère le badgeage d'arrivée et de départ des employés
 */

export default function PointageInterface({ pointageExistant, userId }: PointageInterfaceProps) {
  const [pointage, setPointage] = useState<PointageClient | null>(pointageExistant)
  const [lieuTravail, setLieuTravail] = useState<LieuTravailClient>('BUREAU')
  const [typeJournee, setTypeJournee] = useState<TypeJourneeClient>('NORMALE')
  const [typeMission, setTypeMission] = useState<TypeMissionClient>('STANDARD')
  const [loading, setLoading] = useState(false)
  const [temps, setTemps] = useState(new Date())

  // Mise à jour de l'heure en temps réel
  useEffect(() => {
    const interval = setInterval(() => {
      setTemps(new Date())
    }, 1000)
    
    return () => clearInterval(interval)
  }, [])

  // Calcul du temps écoulé et des heures avec retards
  const getCalculsTempsReel = () => {
    if (!pointage || !pointage.heureDebut) return null
    
    const debut = new Date(pointage.heureDebut)
    const maintenant = pointage.heureFin ? new Date(pointage.heureFin) : temps
    
    // Utilisation de la fonction de calcul côté client
    const calculs = calculerPointageClient(debut, maintenant)
    
    return {
      ...calculs,
      heuresFormatees: formaterHeuresClient(calculs.totalHeures),
      heuresNormalesFormatees: formaterHeuresClient(calculs.heuresNormales),
      heuresSupFormatees: formaterHeuresClient(calculs.heuresSupplementaires)
    }
  }

  // Détermine le statut actuel de l'employé
  const getStatut = () => {
    if (!pointage) return 'NON_ARRIVE'
    if (!pointage.heureFin) return 'PRESENT'
    return 'PARTI'
  }

  // Pointer l'arrivée
  const pointerArrivee = async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/pointage/arrivee', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          lieuTravail,
          typeJournee,
          typeMission
        })
      })

      if (response.ok) {
        const nouveauPointage = await response.json()
        setPointage(nouveauPointage)
      } else {
        const error = await response.json()
        alert(`Erreur: ${error.message}`)
      }
    } catch (error) {
      alert('Erreur de connexion')
    } finally {
      setLoading(false)
    }
  }

  // Pointer le départ
  const pointerDepart = async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/pointage/depart', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        }
      })

      if (response.ok) {
        const pointageMisAJour = await response.json()
        setPointage(pointageMisAJour)
      } else {
        const error = await response.json()
        
        // Vérifier si c'est l'erreur du délai minimum
        if (error.error === 'Minimum 30 minutes de travail requis') {
          // Calculer le temps déjà écoulé
          const calculsActuels = getCalculsTempsReel()
          const tempsEcoule = calculsActuels ? calculsActuels.heuresFormatees : '0h00'
          
          alert(`⏱️ Délai minimum requis\n\nVous devez travailler au moins 30 minutes avant de pouvoir pointer votre départ.\n\nTemps déjà travaillé : ${tempsEcoule}\n\nVeuillez patienter encore un peu avant de pointer votre départ.`)
        } else {
          alert(`Erreur: ${error.error || error.message}`)
        }
      }
    } catch (error) {
      alert('Erreur de connexion')
    } finally {
      setLoading(false)
    }
  }

  const statut = getStatut()
  const calculsTempsReel = getCalculsTempsReel()
  

  return (
    <div className="space-y-4">
      {/* Horloge et statut */}
      <div className="bg-white shadow rounded-lg p-6">
        <div className="text-center space-y-4">
          {/* Horloge en temps réel */}
          <div className="text-4xl font-mono text-gray-900">
            {temps.toLocaleTimeString('fr-FR')}
          </div>
          
          {/* Statut de présence */}
          <div className="space-y-2">
            {statut === 'NON_ARRIVE' && (
              <div>
                <div className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-gray-100 text-gray-800">
                  Pas encore arrivé
                </div>
                <p className="text-sm text-gray-800 mt-2">
                  Cliquez sur "Pointer l'arrivée" quand vous arrivez sur le site
                </p>
              </div>
            )}
            
            {statut === 'PRESENT' && calculsTempsReel && (
              <div>
                <div className="flex items-center justify-center space-x-2">
                  <div className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800">
                    Présent depuis {pointage?.heureDebut ? new Date(pointage.heureDebut).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : ''}
                  </div>
                  {calculsTempsReel.retard && (
                    <div className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-orange-100 text-orange-800">
                      Retard: {calculsTempsReel.minutesRetard}min
                    </div>
                  )}
                </div>
                
                <div className="mt-3 space-y-1">
                  <p className="text-lg font-medium text-gray-900">
                    Temps travaillé: {calculsTempsReel.heuresFormatees}
                  </p>
                  
                  <div className="flex justify-center space-x-4 text-sm">
                    <span className="text-green-600">
                      Normal: {calculsTempsReel.heuresNormalesFormatees}
                    </span>
                    {calculsTempsReel.heuresSupplementaires > 0 && (
                      <span className="text-orange-600 font-medium">
                        Sup: {calculsTempsReel.heuresSupFormatees}
                      </span>
                    )}
                  </div>
                </div>
                
                <div className="text-sm text-gray-800 mt-2 space-y-1">
                  <p>Lieu: {pointage?.lieuTravail === 'BUREAU' ? 'Bureau' : 'En mer'}</p>
                  <p>Type de journée: {pointage?.typeJournee === 'NORMALE' ? 'Journée normale' : pointage?.typeJournee === 'FORMATION' ? 'Formation' : 'Chantier'}</p>
                  <p>Type de mission: {pointage?.typeMission === 'STANDARD' ? 'Mission standard' : pointage?.typeMission === 'LOCAL' ? 'Mission locale' : 'Mission à l\'étranger'}</p>
                </div>
              </div>
            )}
            
            {statut === 'PARTI' && (
              <div>
                <div className="flex items-center justify-center space-x-2">
                  <div className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800">
                    Parti à {pointage?.heureFin ? new Date(pointage.heureFin).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : ''}
                  </div>
                  {pointage?.retard && (
                    <div className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-orange-100 text-orange-800">
                      Retard enregistré
                    </div>
                  )}
                </div>
                
                <div className="mt-3 space-y-1">
                  <p className="text-lg font-medium text-gray-900">
                    Journée terminée - {calculsTempsReel?.heuresFormatees || formaterHeuresClient(typeof pointage?.heuresNormales === 'number' ? pointage.heuresNormales : 0)}
                  </p>
                  
                  <div className="flex justify-center space-x-4 text-sm">
                    <span className="text-green-600">
                      Normal: {formaterHeuresClient(typeof pointage?.heuresNormales === 'number' ? pointage.heuresNormales : 0)}
                    </span>
                    {pointage?.heuresSupplementaires && typeof pointage.heuresSupplementaires === 'number' && pointage.heuresSupplementaires > 0 && (
                      <span className="text-orange-600 font-medium">
                        Sup: {formaterHeuresClient(pointage.heuresSupplementaires)}
                      </span>
                    )}
                  </div>
                </div>
                
                <div className="text-sm text-gray-800 mt-2 space-y-1">
                  <p>Lieu: {pointage?.lieuTravail === 'BUREAU' ? 'Bureau' : 'En mer'}</p>
                  <p>Type de journée: {pointage?.typeJournee === 'NORMALE' ? 'Journée normale' : pointage?.typeJournee === 'FORMATION' ? 'Formation' : 'Chantier'}</p>
                  <p>Type de mission: {pointage?.typeMission === 'STANDARD' ? 'Mission standard' : pointage?.typeMission === 'LOCAL' ? 'Mission locale' : 'Mission à l\'étranger'}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Actions de pointage */}
      <div className="bg-white shadow rounded-lg p-6">
        <div className="text-center space-y-3">
          {statut === 'NON_ARRIVE' && (
            <div className="space-y-3">
              {/* Sélection du lieu de travail */}
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-1">
                  Lieu de travail
                </label>
                <select
                  value={lieuTravail}
                  onChange={(e) => setLieuTravail(e.target.value as LieuTravailClient)}
                  className="block w-full max-w-xs mx-auto px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 text-gray-900"
                  disabled={loading}
                >
                  {LIEUX_TRAVAIL.map(lieu => (
                    <option key={lieu.value} value={lieu.value}>
                      {lieu.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Sélection du type de journée */}
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-1">
                  Type de journée
                </label>
                <select
                  value={typeJournee}
                  onChange={(e) => setTypeJournee(e.target.value as TypeJourneeClient)}
                  className="block w-full max-w-xs mx-auto px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 text-gray-900"
                  disabled={loading}
                >
                  {TYPES_JOURNEE.map(type => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Sélection du type de mission */}
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-1">
                  Type de mission
                </label>
                <select
                  value={typeMission}
                  onChange={(e) => setTypeMission(e.target.value as TypeMissionClient)}
                  className="block w-full max-w-xs mx-auto px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 text-gray-900"
                  disabled={loading}
                >
                  {TYPES_MISSION.map(type => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </select>
              </div>
              
              {/* Bouton pointer arrivée */}
              <button
                onClick={pointerArrivee}
                disabled={loading}
                className="w-full max-w-md px-8 py-4 bg-green-600 text-white text-lg font-medium rounded-lg hover:bg-green-700 focus:ring-2 focus:ring-green-500 focus:ring-offset-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Pointage en cours...' : 'Pointer l\'arrivée'}
              </button>
            </div>
          )}
          
          {statut === 'PRESENT' && (
            <button
              onClick={pointerDepart}
              disabled={loading}
              className="w-full max-w-md px-8 py-4 bg-red-600 text-white text-lg font-medium rounded-lg hover:bg-red-700 focus:ring-2 focus:ring-red-500 focus:ring-offset-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Pointage en cours...' : 'Pointer le départ'}
            </button>
          )}
          
          {statut === 'PARTI' && (
            <div className="text-gray-700">
              <p>Pointage terminé pour aujourd'hui</p>
              <p className="text-sm">À demain !</p>
            </div>
          )}
        </div>
      </div>

      {/* Informations de la journée */}
      {pointage && (
        <div className="bg-white shadow rounded-lg p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            Détails de la journée
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            <div>
              <p className="text-sm text-gray-700">Arrivée</p>
              <p className="font-medium text-gray-900">
                {pointage.heureDebut ? new Date(pointage.heureDebut).toLocaleTimeString('fr-FR') : '-'}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-700">Départ</p>
              <p className="font-medium text-gray-900">
                {pointage.heureFin ? new Date(pointage.heureFin).toLocaleTimeString('fr-FR') : 'En cours...'}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-700">Lieu</p>
              <p className="font-medium text-gray-900">
                {pointage.lieuTravail === 'BUREAU' ? 'Bureau' : 'En mer'}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-700">Type de journée</p>
              <p className="font-medium text-gray-900">
                {pointage.typeJournee === 'NORMALE' ? 'Journée normale' : 
                 pointage.typeJournee === 'FORMATION' ? 'Formation' : 'Chantier'}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-700">Type de mission</p>
              <p className="font-medium text-gray-900">
                {pointage.typeMission === 'STANDARD' ? 'Mission standard' : 
                 pointage.typeMission === 'LOCAL' ? 'Mission locale' : 'Mission à l\'étranger'}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}