import { useState, useEffect } from 'react'

/**
 * Hook personnalisé pour calculer les durées en temps réel
 * pour les pointages EN_COURS
 */

interface CalculTempsReel {
  dureeMinutes: number
  heuresNormales: number
  heuresSupplementaires: number
  heuresRecuperation: number
  totalHeures: number
}

export function useTempsReel(
  heureDebut: Date | string | null,
  lieuTravail: 'BUREAU' | 'MER',
  enCours: boolean = false
): CalculTempsReel | null {
  const [calculs, setCalculs] = useState<CalculTempsReel | null>(null)

  useEffect(() => {
    if (!enCours || !heureDebut) {
      setCalculs(null)
      return
    }

    const calculerDuree = () => {
      const maintenant = new Date()
      const debut = new Date(heureDebut)
      const dureeMs = maintenant.getTime() - debut.getTime()
      const dureeMinutes = Math.max(0, Math.round(dureeMs / (1000 * 60)))
      const totalHeures = dureeMinutes / 60
      
      const heuresNormales = Math.min(10, totalHeures)
      const heuresSupplementaires = Math.max(0, totalHeures - 10)
      
      // Heures de récupération pour travail en mer (40% du temps travaillé)
      const heuresRecuperation = lieuTravail === 'MER' 
        ? Math.round(totalHeures * 0.4 * 100) / 100 
        : 0

      setCalculs({
        dureeMinutes,
        heuresNormales: Math.round(heuresNormales * 100) / 100,
        heuresSupplementaires: Math.round(heuresSupplementaires * 100) / 100,
        heuresRecuperation,
        totalHeures: Math.round(totalHeures * 100) / 100
      })
    }

    // Calcul initial
    calculerDuree()

    // Mise à jour toutes les minutes
    const interval = setInterval(calculerDuree, 60000)

    return () => clearInterval(interval)
  }, [heureDebut, lieuTravail, enCours])

  return calculs
}